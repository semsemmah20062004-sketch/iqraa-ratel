import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PageHero from "@/components/PageHero";
import JitsiRoom from "@/components/JitsiRoom";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "غرفة الحصة المباشرة", robots: { index: false } };

export default async function LiveSessionRoom({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/live/${id}`)}`);

  const [{ data: profile }, { data: session }] = await Promise.all([
    supabase.from("profiles").select("full_name, role").eq("id", user.id).single(),
    supabase.from("live_sessions").select("id,title,description,starts_at,duration_minutes,published,status,cancel_reason").eq("id", id).maybeSingle(),
  ]);
  if (!session) notFound();

  const { data: meeting } = await supabase.from("live_session_links").select("url").eq("session_id", id).maybeSingle();
  if (!meeting?.url) notFound();

  const isAdmin = profile?.role === "admin";
  const startsAt = new Date(session.starts_at).getTime();
  const opensAt = startsAt - 10 * 60 * 1000;
  const closesAt = startsAt + (Number(session.duration_minutes) + 30) * 60 * 1000;
  const now = Date.now();
  const isCancelled = session.status === "cancelled";
  const isCompleted = session.status === "completed";
  const canEnter = !isCancelled && !isCompleted && (isAdmin || (session.published && now >= opensAt && now <= closesAt));

  let isJaasRoom = false;
  try {
    const url = new URL(meeting.url);
    const parts = url.pathname.split("/").filter(Boolean);
    isJaasRoom = url.protocol === "https:" && url.hostname === "8x8.vc" && parts.length === 2;
  } catch {
    isJaasRoom = false;
  }

  return (
    <>
      <PageHero title={session.title} lead={session.description || "حصة مباشرة مع المعلمة ريهام السنباطي."} />
      <section className="section">
        <div className="container grid">
          <div className="framed">
            <p><strong>موعد الحصة:</strong> {new Date(session.starts_at).toLocaleString("ar-EG", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Cairo" })}</p>
            <p><strong>المدة:</strong> {session.duration_minutes} دقيقة</p>
            {isCancelled && <div role="status" className="form-error" style={{ marginTop: "1rem" }}><strong>هذه الحصة ملغاة.</strong>{session.cancel_reason ? ` سبب الإلغاء: ${session.cancel_reason}` : " لن يكون الدخول إلى غرفة الحصة متاحًا."}</div>}
            {isCompleted && <div role="status" className="form-info" style={{ marginTop: "1rem" }}><strong>انتهت هذه الحصة.</strong> لم يعد الدخول إلى غرفة الحصة متاحًا.</div>}
            {!canEnter && !isCancelled && !isCompleted && <p className="muted" style={{ marginTop: "1rem" }}>زر الدخول سيتاح قبل موعد الحصة بعشر دقائق، ويظل متاحاً حتى نصف ساعة بعد انتهائها.</p>}
            {!session.published && isAdmin && <p className="muted">هذه الحصة غير منشورة للطلاب.</p>}
          </div>
          {canEnter && isJaasRoom ? (
            <JitsiRoom sessionId={session.id} displayName={profile?.full_name || user.email || "طالب اقرأ ورتّل"} />
          ) : canEnter ? (
            <div className="framed">
              <p>هذه الحصة تستخدم رابط اجتماع خارجي محفوظاً مسبقاً.</p>
              <a href={meeting.url} target="_blank" rel="noopener noreferrer" className="btn btn-green">فتح الحصة</a>
            </div>
          ) : null}
          <p><Link href="/live" className="btn btn-outline btn-sm">العودة إلى حصصي المباشرة</Link></p>
        </div>
      </section>
    </>
  );
}
