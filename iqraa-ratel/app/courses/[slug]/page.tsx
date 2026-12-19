import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHero from "@/components/PageHero";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Course = {
  id: string; slug: string; title: string; description: string; cover_url: string | null;
  price_egp: number; package_id: string | null; lessons_count: number; total_seconds: number; owned: boolean;
};
type Lesson = { id: string; title: string; position: number; duration_seconds: number | null; can_watch: boolean };

function durationLabel(seconds: number | null) {
  if (!seconds) return "";
  const minutes = Math.round(seconds / 60);
  return minutes ? `${minutes} دقيقة` : "";
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("published_courses");
  const course = ((data ?? []) as Course[]).find((item) => item.slug === slug);
  return { title: course?.title ?? "الكورس", robots: { index: true, follow: true } };
}

export default async function CourseDetails({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const [{ data: courses, error }, { data: { user } }] = await Promise.all([
    supabase.rpc("published_courses"),
    supabase.auth.getUser(),
  ]);
  if (error) return <section className="section"><div className="container"><p className="form-error">تعذّر تحميل الكورس حاليًا.</p></div></section>;
  const course = ((courses ?? []) as Course[]).find((item) => item.slug === slug);
  if (!course) notFound();

  const { data: lessons, error: lessonsError } = await supabase.rpc("course_lessons", { p_course: course.id });
  const lessonRows = (lessons ?? []) as Lesson[];
  const playable = lessonRows.filter((lesson) => lesson.can_watch);
  const videoIds = playable.map((lesson) => lesson.id);
  const { data: videos } = videoIds.length
    ? await supabase.from("videos").select("id,provider_video_id,thumbnail_url").in("id", videoIds).eq("published", true)
    : { data: [] as { id: string; provider_video_id: string | null; thumbnail_url: string | null }[] };
  const videoById = new Map((videos ?? []).map((video) => [video.id, video]));

  return <>
    <PageHero title={course.title} lead={course.description || "كورس تجويد مسجّل على منصة اقرأ ورتّل."} />
    <section className="section">
      <div className="container">
        {course.cover_url ? <img src={course.cover_url} alt="" style={{ width: "100%", maxHeight: 360, objectFit: "cover", borderRadius: 10, marginBottom: "1.5rem" }} /> : null}
        <div className="framed" style={{ marginBottom: "1.5rem" }}>
          <p><strong>{Number(course.lessons_count)} درس</strong> · <strong>{Number(course.price_egp)} جنيه</strong></p>
          {course.owned ? <p className="form-info">اشتراكك في هذا الكورس فعّال. يمكنك مشاهدة الدروس المتاحة أدناه.</p> : <>
            <p className="muted">يمكنك مشاهدة عناوين الدروس، ويُفتح الفيديو بعد الاشتراك وموافقة المعلمة على الدفع.</p>
            {course.package_id ? <Link className="btn btn-green" href={user ? `/payment?package=${course.package_id}` : `/login?next=${encodeURIComponent(`/payment?package=${course.package_id}`)}`}>اشترك في الكورس</Link> : <p className="muted">الاشتراك غير متاح حاليًا لهذا الكورس.</p>}
          </>}
        </div>
        <h2 style={{ marginBottom: "1rem" }}>محتوى الكورس</h2>
        {lessonsError ? <p className="form-error">تعذّر تحميل قائمة الدروس.</p> : null}
        {!lessonsError && lessonRows.length === 0 ? <p className="muted">لا توجد دروس منشورة في هذا الكورس حتى الآن.</p> : null}
        <div style={{ display: "grid", gap: "1rem" }}>
          {lessonRows.map((lesson, index) => {
            const video = videoById.get(lesson.id);
            return <article className="framed" key={lesson.id}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
                <div><h3>{index + 1}. {lesson.title}</h3>{durationLabel(lesson.duration_seconds) ? <p className="muted">{durationLabel(lesson.duration_seconds)}</p> : null}</div>
                <span className="muted">{lesson.can_watch && video?.provider_video_id ? "متاح للمشاهدة" : "مقفل حتى تفعيل الاشتراك"}</span>
              </div>
              {lesson.can_watch && video?.provider_video_id ? <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", marginTop: "1rem" }}>
                <iframe src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.provider_video_id)}`} title={lesson.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0, borderRadius: 10 }} />
              </div> : null}
            </article>;
          })}
        </div>
        <p style={{ marginTop: "2rem" }}><Link href="/courses" className="btn btn-outline">العودة إلى الكورسات</Link></p>
      </div>
    </section>
  </>;
}
