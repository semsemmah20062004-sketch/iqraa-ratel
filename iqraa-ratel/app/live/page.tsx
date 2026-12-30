import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import PageHero from "@/components/PageHero";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "حصصي المباشرة", robots: { index: false } };

export default async function LiveSessionsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).single();
  const query = supabase.from("live_sessions")
    .select("id,title,description,starts_at,duration_minutes,published,status,cancel_reason")
    .order("starts_at", { ascending: true });
  const result = profile?.role === "admin" ? await query : await query.eq("published", true);
  const sessions = result.data ?? [];

  return (
    <>
      <PageHero title="حصصي المباشرة" lead="مواعيد حصصك وروابط الدخول إلى غرف الصوت والصورة داخل منصة اقرأ ورتّل." />
      <section className="section">
        <div className="container grid">
          {result.error && <p className="form-error">تعذّر تحميل الحصص حالياً. حدّث الصفحة مرة أخرى.</p>}
          {!result.error && sessions.length === 0 && <p className="muted">لا توجد حصص متاحة لحسابك حالياً. ستظهر الحصة هنا بعد أن تحدد المعلمة موعدها وتفعّلها.</p>}
          {sessions.map((session) => (
            <article key={session.id} className="framed">
              <h2>{session.title}</h2>
              {session.description && <p>{session.description}</p>}
              <p className="muted">{new Date(session.starts_at).toLocaleString("ar-EG", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Cairo" })}</p>
              <p>المدة: {session.duration_minutes} دقيقة</p>
              {session.status === "cancelled" && <p className="form-error">الحصة ملغاة{session.cancel_reason ? `: ${session.cancel_reason}` : ""} — لا يمكن الدخول إليها.</p>}
              {!session.published && profile?.role === "admin" && <p className="muted">غير منشورة للطلاب</p>}
              {session.status === "cancelled" ? <span className="muted">تم إلغاء الحصة</span> : session.status === "completed" ? <span className="muted">انتهت الحصة</span> : <Link href={`/live/${session.id}`} className="btn btn-green btn-sm">{profile?.role === "admin" ? "فتح غرفة المعلمة" : "تفاصيل الحصة والدخول"}</Link>}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
