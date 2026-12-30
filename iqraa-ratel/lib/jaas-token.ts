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

/**
 * يستخرج اسم الغرفة من رابط الحصة المخزَّن.
 *
 * الـ claim في التصريح يجب أن يكون اسم الغرفة وحده، لأن JaaS يبني العنوان المتوقّع
 * من `jid.join(roomClaim, "conference." .. sub)` ويقارنه بعنوان الغرفة الفعلي.
 * لذلك claim يحمل بادئة الـ AppID لا يطابق أبدًا، ويُرفض كل دخول.
 */
export function parseJaasRoom(meetingUrl: string, appId: string): JaasRoom {
  const url = new URL(meetingUrl);
  const parts = url.pathname.split("/").filter(Boolean);
  if (url.protocol !== "https:" || url.hostname !== "8x8.vc" || parts.length !== 2 || parts[0] !== appId) {
    throw new Error("Invalid meeting room");
  }
  return { roomName: parts.join("/"), roomClaim: parts[1] };
}

/** يبني ترويسة التصريح ومحتواه كما تتوقّعهما 8x8 JaaS. */
export function buildJaasClaims(input: JaasClaimsInput): JaasClaims {
  const kid = input.apiKeyId.startsWith(`${input.appId}/`)
    ? input.apiKeyId
    : `${input.appId}/${input.apiKeyId}`;
  const header = { alg: "RS256", typ: "JWT", kid };
  const payload = {
    aud: "jitsi",
    iss: "chat",
    sub: input.appId,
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
