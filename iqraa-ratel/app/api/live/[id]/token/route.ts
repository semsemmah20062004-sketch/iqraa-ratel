import { createSign } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "معرّف الحصة غير صحيح." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "سجّلي الدخول أولاً." }, { status: 401 });

  const [{ data: profile }, { data: session }] = await Promise.all([
    supabase.from("profiles").select("full_name, role").eq("id", user.id).single(),
    supabase.from("live_sessions").select("id,starts_at,duration_minutes,published").eq("id", id).maybeSingle(),
  ]);
  if (!session) {
    return NextResponse.json({ error: "هذه الحصة غير متاحة لحسابك." }, { status: 404 });
  }

  const isAdmin = profile?.role === "admin";
  if (!isAdmin) {
    if (profile?.role !== "student") {
      return NextResponse.json({ error: "هذا الحساب غير مسموح له بدخول الحصة." }, { status: 403 });
    }

    const [{ data: individual }, { data: sessionPackages }, { data: activeSubscriptions }] = await Promise.all([
      supabase.from("live_session_students").select("session_id").eq("session_id", id).eq("student_id", user.id).maybeSingle(),
      supabase.from("live_session_packages").select("package_id").eq("session_id", id),
      supabase.from("subscriptions").select("package_id").eq("student_id", user.id).eq("active", true),
    ]);
    const subscribedPackageIds = new Set((activeSubscriptions ?? []).map((item) => item.package_id));
    const hasPackageAccess = (sessionPackages ?? []).some((item) => subscribedPackageIds.has(item.package_id));
    if (!individual && !hasPackageAccess) {
      return NextResponse.json({ error: "هذه الحصة غير مشمولة في اشتراكك." }, { status: 403 });
    }
  }

  const start = new Date(session.starts_at).getTime();
  const now = Date.now();
  const opensAt = start - 10 * 60 * 1000;
  const closesAt = start + (Number(session.duration_minutes) + 30) * 60 * 1000;
  if (!isAdmin && (!session.published || now < opensAt || now > closesAt)) {
    return NextResponse.json({ error: "الدخول متاح قبل موعد الحصة بعشر دقائق وحتى نصف ساعة بعد انتهائها." }, { status: 403 });
  }

  const appId = process.env.JAAS_APP_ID?.trim();
  const apiKeyId = process.env.JAAS_API_KEY_ID?.trim();
  const privateKey = process.env.JAAS_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!appId || !apiKeyId || !privateKey) {
    return NextResponse.json({ error: "خدمة الحصص الآمنة لم تُربط بعد. يرجى التواصل مع إدارة المنصة." }, { status: 503 });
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
  const kid = apiKeyId.startsWith(`${appId}/`) ? apiKeyId : `${appId}/${apiKeyId}`;
  const header = { alg: "RS256", typ: "JWT", kid };
  const payload = {
    aud: "jitsi",
    iss: "chat",
    sub: appId,
    room: roomName,
    nbf: nowSeconds - 10,
    exp: nowSeconds + 5 * 60,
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
    const signature = signer.sign(privateKey).toString("base64url");
    return NextResponse.json(
      { jwt: `${unsigned}.${signature}`, roomName, appId },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch {
    return NextResponse.json({ error: "تعذّر إنشاء تصريح دخول آمن للحصة." }, { status: 500 });
  }
}
