import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import PageHero from "@/components/PageHero";
import { createClient } from "@/lib/supabase/server";
import { lessonsLabel } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "كورساتي", robots: { index: false, follow: false } };
type Course = { id: string; slug: string; title: string; description: string; cover_url: string | null; lessons_count: number; total_seconds: number; owned: boolean };

export default async function MyCoursesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: courses, error } = await supabase.rpc("published_courses");
  const owned = ((courses ?? []) as Course[]).filter((course) => course.owned);
  const ids = owned.map((course) => course.id);
  const { data: progress } = ids.length
    ? await supabase.from("course_lesson_progress").select("course_id,video_id").eq("student_id", user.id).in("course_id", ids)
    : { data: [] as { course_id: string; video_id: string }[] };
  const completedByCourse = new Map<string, number>();
  for (const row of progress ?? []) completedByCourse.set(row.course_id, (completedByCourse.get(row.course_id) ?? 0) + 1);

  return <>
    <PageHero title="كورساتي" lead="مكتبتك التعليمية — الكورسات التي تم اعتماد اشتراكها وتفعيلها فقط." />
    <section className="section"><div className="container">
      <div className="row-between"><h2>مكتبتي التعليمية</h2><Link href="/dashboard" className="btn btn-outline btn-sm">العودة لحسابي</Link></div>
      {error && <p className="form-error">تعذّر تحميل مكتبتك الآن. حاولي مرة أخرى.</p>}
      {!error && owned.length === 0 && <div className="framed"><h3>مكتبتك لسه فاضية</h3><p className="muted">بعد الاشتراك في كورس واعتماد الدفع من المعلمة، سيظهر هنا تلقائيًا.</p><Link href="/courses" className="btn btn-green btn-sm">تصفّحي الكورسات</Link></div>}
      <div className="grid grid-2">{owned.map((course) => {
        const done = completedByCourse.get(course.id) ?? 0;
        const total = Number(course.lessons_count) || 0;
        const percent = total ? Math.min(100, Math.round(done / total * 100)) : 0;
        return <article key={course.id} className="framed">
          {course.cover_url && <img src={course.cover_url} alt="" loading="lazy" style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 8, marginBottom: "1rem" }} />}
          <h3>{course.title}</h3><p className="muted">{lessonsLabel(total)}</p>
          <p><strong>تقدمك:</strong> {done} من {lessonsLabel(total)} ({percent}%)</p>
          <div aria-label={`نسبة إكمال الكورس ${percent}%`} style={{ height: 8, borderRadius: 99, background: "#e8eee8", overflow: "hidden", margin: ".5rem 0 1rem" }}><div style={{ width: `${percent}%`, height: "100%", background: "#175242" }} /></div>
          <Link href={`/courses/${encodeURIComponent(course.slug)}`} className="btn btn-green btn-sm">مشاهدة الكورس</Link>
        </article>;
      })}</div>
    </div></section>
  </>;
}
