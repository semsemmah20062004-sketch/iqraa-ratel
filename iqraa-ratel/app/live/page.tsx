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

  let sessions: Array<{id:string;title:string;description:string|null;starts_at:string;duration_minutes:number;published:boolean}> = [];
  let errorMessage = "";
  if (profile?.role === "admin") {
    const result = await supabase.from("live_sessions").select("id,title,description,starts_at,duration_minutes,published").order("starts_at", { ascending: true });
    sessions = result.data ?? [];
    if (result.error) errorMessage = "تعذّر تحميل الحصص حالياً.";
  } else if (profile?.role === "student") {
    const [{ data: subscriptions, error: subError }, { data: individualLinks, error: individualError }] = await Promise.all([
      supabase.from("subscriptions").select("package_id").eq("student_id", user.id).eq("active", true),
      supabase.from("live_session_students").select("session_id").eq("student_id", user.id),
    ]);
    if (subError || individualError) errorMessage = "تعذّر تحميل حصصك حالياً.";
    else {
      const packageIds = [...new Set((subscriptions ?? []).map(s => s.package_id))];
      const groupLinksResult = packageIds.length
        ? await supabase.from("live_session_packages").select("session_id").in("package_id", packageIds)
        : { data: [], error: null };
      if (groupLinksResult.error) errorMessage = "تعذّر تحميل حصصك حالياً.";
      else {
        const sessionIds = [...new Set([...(individualLinks ?? []).map(x => x.session_id), ...(groupLinksResult.data ?? []).map(x => x.session_id)])];
        if (sessionIds.length) {
          const result = await supabase.from("live_sessions").select("id,title,description,starts_at,duration_minutes,published").in("id", sessionIds).eq("published", true).order("starts_at", { ascending: true });
          sessions = result.data ?? [];
          if (result.error) errorMessage = "تعذّر تحميل حصصك حالياً.";
        }
      }
    }
  }

  return (
    <>
      <PageHero title="حصصي المباشرة" lead="مواعيد حصصك وروابط الدخول إلى غرف الصوت والصورة داخل منصة اقرأ ورتّل." />
      <section className="section">
        <div className="container grid">
          {errorMessage && <p className="form-error">{errorMessage}</p>}
          {!errorMessage && sessions.length === 0 && <p className="muted">لا توجد حصص متاحة لحسابك حالياً. ستظهر الحصة هنا بعد أن تحدد المعلمة موعدها وتفعّلها.</p>}
          {sessions.map((session) => (
            <article key={session.id} className="framed">
              <h2>{session.title}</h2>
              {session.description && <p>{session.description}</p>}
              <p className="muted">{new Date(session.starts_at).toLocaleString("ar-EG", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Cairo" })}</p>
              <p>المدة: {session.duration_minutes} دقيقة</p>
              {!session.published && profile?.role === "admin" && <p className="muted">غير منشورة للطلاب</p>}
              <Link href={`/live/${session.id}`} className="btn btn-green btn-sm">{profile?.role === "admin" ? "فتح غرفة المعلمة" : "تفاصيل الحصة والدخول"}</Link>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
