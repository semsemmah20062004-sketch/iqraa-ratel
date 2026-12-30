export interface JaasRoom {
  /** الاسم الذي يُمرَّر إلى واجهة 8x8، بصيغة `<AppID>/<room>` كما تشترط وثائق الـ iFrame. */
  roomName: string;
  /** الاسم الذي يوضع في الـ claim `room` داخل التصريح: اسم الغرفة وحده بلا بادئة. */
  roomClaim: string;
}

export interface JaasClaimsInput {
  appId: string;
  apiKeyId: string;
  roomClaim: string;
  user: { id: string; name: string; email: string; moderator: boolean };
  nowSeconds: number;
  lifetimeSeconds: number;
}

export interface JaasClaims {
  header: { alg: string; typ: string; kid: string };
  payload: Record<string, unknown>;
}

function stripQuotes(value: string): string {
  let out = value.replace(/^\uFEFF/, "").trim();
  const quoted = /^(['"`])([\s\S]*)\1$/;
  while (quoted.test(out)) {
    out = out.replace(quoted, "$2").trim();
  }
  return out;
}

/** يزيل الاقتباس والمسافات والشرطة المائلة الأخيرة من معرّف التطبيق. */
export function normalizeJaasAppId(raw: string | undefined | null): string {
  return stripQuotes(raw ?? "").replace(/\/+$/, "");
}

/**
 * يوحّد معرّف المفتاح إلى الجزء الأخير وحده، أيًّا كان الشكل المخزَّن:
 * `0d885c` أو `<AppID>/0d885c` أو `<AppID>/<AppID>/0d885c` أو قيمة بين علامتي اقتباس
 * أو معرّف مقتبس من تطبيق آخر. هكذا لا يعتمد شكل الترويسة على طريقة اللصق.
 */
export function normalizeJaasKeyId(appId: string, raw: string | undefined | null): string {
  let value = stripQuotes(raw ?? "");
  const prefix = `${normalizeJaasAppId(appId)}/`;
  if (prefix !== "/") {
    while (value.startsWith(prefix)) value = value.slice(prefix.length);
  }
  const slash = value.lastIndexOf("/");
  if (slash !== -1) value = value.slice(slash + 1);
  return value.trim();
}

/** قيمة `kid` بالصيغة التي تشترطها 8x8: `<AppID>/<keyId>` مرة واحدة فقط. */
export function jaasKeyIdHeader(appId: string, rawKeyId: string | undefined | null): string {
  const app = normalizeJaasAppId(appId);
  return `${app}/${normalizeJaasKeyId(app, rawKeyId)}`;
}

/**
 * يستخرج اسم الغرفة من رابط الحصة المخزَّن.
 *
 * الـ claim في التصريح يجب أن يكون اسم الغرفة وحده، لأن JaaS يبني العنوان المتوقّع
 * من `jid.join(roomClaim, "conference." .. sub)` ويقارنه بعنوان الغرفة الفعلي.
 * لذلك claim يحمل بادئة الـ AppID لا يطابق أبدًا، ويُرفض كل دخول.
 */
export function parseJaasRoom(meetingUrl: string, appId: string): JaasRoom {
  const app = normalizeJaasAppId(appId);
  const url = new URL(meetingUrl);
  const parts = url.pathname.split("/").filter(Boolean);
  if (url.protocol !== "https:" || url.hostname !== "8x8.vc" || parts.length !== 2 || parts[0] !== app) {
    throw new Error("Invalid meeting room");
  }
  return { roomName: `${app}/${parts[1]}`, roomClaim: parts[1] };
}

/** يبني ترويسة التصريح ومحتواه كما تتوقّعهما 8x8 JaaS. */
export function buildJaasClaims(input: JaasClaimsInput): JaasClaims {
  const appId = normalizeJaasAppId(input.appId);
  const header = { alg: "RS256", typ: "JWT", kid: jaasKeyIdHeader(appId, input.apiKeyId) };
  const payload = {
    aud: "jitsi",
    iss: "chat",
    sub: appId,
    room: input.roomClaim,
    nbf: input.nowSeconds - 10,
    exp: input.nowSeconds + input.lifetimeSeconds,
    context: {
      user: {
        id: input.user.id,
        name: input.user.name,
        email: input.user.email,
        // وثائق JaaS تطلب النص "true"/"false"؛ القيمة المنطقية تُفقد صلاحية المشرف.
        moderator: input.user.moderator ? "true" : "false",
      },
      features: {
        livestreaming: false,
        recording: false,
        transcription: false,
        "outbound-call": false,
      },
      room: { regex: false },
    },
  };
  return { header, payload };
}
