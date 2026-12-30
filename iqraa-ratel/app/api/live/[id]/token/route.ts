import { createSign } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { loadJaasPrivateKey } from "@/lib/jaas-key";
import { isUuid } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function base64url(value: unknown) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "معرّف الحصة غير صحيح." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "يلزم تسجيل الدخول أولًا." }, { status: 401 });

  const [{ data: profile }, { data: session }] = await Promise.all([
    supabase.from("profiles").select("full_name, role").eq("id", user.id).single(),
    supabase.from("live_sessions").select("id,starts_at,duration_minutes,published,status").eq("id", id).maybeSingle(),
  ]);
  if (!session) {
    return NextResponse.json({ error: "هذه الحصة غير متاحة لحسابك." }, { status: 404 });
  }
  // The room page hides cancelled sessions, but Route Handlers can be called
  // directly. Never issue a JaaS token unless the session is still scheduled.
  if (session.status !== "scheduled") {
    return NextResponse.json({ error: "هذه الحصة غير مجدولة حاليًا ولا يمكن دخول غرفتها." }, { status: 403 });
  }

  // The live_sessions SELECT policy calls private.can_join_live(id), so a student
  // can only read a published session when an active package or individual assignment allows it.
  // If RLS returns no session above, no room token can be issued.
  const isAdmin = profile?.role === "admin";
  const start = new Date(session.starts_at).getTime();
  const now = Date.now();
  const opensAt = start - 10 * 60 * 1000;
  const closesAt = start + (Number(session.duration_minutes) + 30) * 60 * 1000;
  if (!isAdmin && (!session.published || now < opensAt || now > closesAt)) {
    return NextResponse.json({ error: "الدخول متاح قبل موعد الحصة بعشر دقائق وحتى نصف ساعة بعد انتهائها." }, { status: 403 });
  }

  const appId = process.env.JAAS_APP_ID?.trim();
  const apiKeyId = process.env.JAAS_API_KEY_ID?.trim();
  const privateKey = loadJaasPrivateKey(process.env.JAAS_PRIVATE_KEY);
  if (!appId || !apiKeyId || (!privateKey.ok && privateKey.problem === "missing")) {
    return NextResponse.json({ error: "خدمة الحصص الآمنة لم تُربط بعد. يرجى التواصل مع إدارة المنصة." }, { status: 503 });
  }
  if (!privateKey.ok) {
    // القيمة موجودة لكنها ليست مفتاحًا صالحًا. السبب آمن للتسجيل: لا يحتوي أي
    // جزء من المفتاح، فقط نوع الخلل (ناقص، مقتبس، مقطوع، ليس مفتاحًا خاصًا…).
    console.error("JaaS private key rejected:", privateKey.problem, "-", privateKey.detail);
    return NextResponse.json(
      { error: "تعذّر إنشاء تصريح دخول آمن للحصة. إعداد مفتاح JaaS في Vercel يحتاج مراجعة.", code: privateKey.problem },
      { status: 500 }
    );
  }

  const { data: meeting } = await supabase
    .from("live_session_links")
    .select("url")
    .eq("session_id", id)
    .maybeSingle();
  if (!meeting?.url) return NextResponse.json({ error: "لم يتم إعداد غرفة لهذه الحصة." }, { status: 404 });

  let roomName = "";
  try {
    const url = new URL(meeting.url);
    const parts = url.pathname.split("/").filter(Boolean);
    if (url.protocol !== "https:" || url.hostname !== "8x8.vc" || parts.length !== 2 || parts[0] !== appId) {
      throw new Error("Invalid meeting room");
    }
    roomName = parts.join("/");
  } catch {
    return NextResponse.json({ error: "إعداد غرفة الحصة غير صحيح." }, { status: 500 });
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  // مدة التصريح يجب أن تغطي الحصة كاملة: كان 5 دقائق فقط، وهو أقل من مدة أي حصة
  // (30 دقيقة على الأقل)، ما قد يقطع الاتصال في منتصف الحصة. نمنح الحصة + ساعة
  // هامشاً، بحد أقصى 6 ساعات، وبحد أدنى 10 دقائق.
  const lessonMinutes = Math.max(1, Number(session.duration_minutes) || 30);
  const tokenLifetimeSeconds = Math.min(6 * 60, Math.max(10, lessonMinutes + 60)) * 60;
  const kid = apiKeyId.startsWith(`${appId}/`) ? apiKeyId : `${appId}/${apiKeyId}`;
  const header = { alg: "RS256", typ: "JWT", kid };
  const payload = {
    aud: "jitsi",
    iss: "chat",
    sub: appId,
    room: roomName,
    nbf: nowSeconds - 10,
    exp: nowSeconds + tokenLifetimeSeconds,
    context: {
      user: {
        id: user.id,
        name: profile?.full_name || user.email || "طالب اقرأ ورتّل",
        email: user.email || "",
        moderator: isAdmin ? "true" : "false",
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

  const unsigned = `${base64url(header)}.${base64url(payload)}`;
  try {
    const signer = createSign("RSA-SHA256");
    signer.update(unsigned);
    signer.end();
    const signature = signer.sign(privateKey.pem).toString("base64url");
    return NextResponse.json(
      { jwt: `${unsigned}.${signature}`, roomName, appId },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    console.error("JaaS JWT signing failed:", error instanceof Error ? error.message : "Unknown signing error");
    return NextResponse.json({ error: "تعذّر إنشاء تصريح دخول آمن للحصة. إعداد مفتاح JaaS في Vercel يحتاج مراجعة." }, { status: 500 });
  }
}
