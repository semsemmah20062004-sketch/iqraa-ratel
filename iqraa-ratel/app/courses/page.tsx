import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { createClient } from "@/lib/supabase/server";
import { lessonsLabel } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "كورسات التجويد المسجّلة",
  description: "تصفّح كورسات التجويد المسجّلة على منصة اقرأ ورتّل.",
  alternates: { canonical: "/courses" },
};

type Course = {
  id: string; slug: string; title: string; description: string; cover_url: string | null;
  price_egp: number; package_id: string | null; lessons_count: number; total_seconds: number; owned: boolean;
};

function durationLabel(seconds: number) {
  if (!seconds) return "المدة غير محددة";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours ? `${hours} ساعة و${minutes} دقيقة` : `${minutes} دقيقة`;
}

export default async function CoursesPage() {
  const supabase = await createClient();
  const [{ data: courses, error }, { data: { user } }] = await Promise.all([
    supabase.rpc("published_courses"),
    supabase.auth.getUser(),
  ]);

  return <>
    <PageHero title="كورسات التجويد المسجّلة" lead="اختر الكورس المناسب، وتعرّفي على محتواه قبل الاشتراك. يُفتح المحتوى بعد اعتماد الاشتراك من المعلمة." />
    <section className="section">
      <div className="container">
        {error ? <p className="form-error">تعذّر تحميل الكورسات حاليًا. حاول مرة أخرى بعد قليل.</p> : null}
        {!error && (!courses || courses.length === 0) ? <div className="framed"><h2>الكورسات قيد التجهيز</h2><p className="muted">سيتم عرض الكورسات هنا فور اعتمادها وإتاحتها للطلاب.</p></div> : null}
        <div className="grid grid-2">
          {((courses ?? []) as Course[]).map((course) => <article className="framed" key={course.id}>
            {course.cover_url ? <img src={course.cover_url} alt="" loading="lazy" style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 8, marginBottom: "1rem" }} /> : null}
            <h2>{course.title}</h2>
            {course.description ? <p>{course.description}</p> : null}
            <p className="muted" style={{ marginTop: ".75rem" }}>{lessonsLabel(Number(course.lessons_count))} · {durationLabel(Number(course.total_seconds))}</p>
            <p style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--gold-deep)" }}>{Number(course.price_egp)} جنيه</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: ".6rem", marginTop: "1rem" }}>
              <Link className="btn btn-outline btn-sm" href={`/courses/${encodeURIComponent(course.slug)}`}>تفاصيل الكورس</Link>
              {course.owned ? <Link className="btn btn-green btn-sm" href={`/courses/${encodeURIComponent(course.slug)}`}>متابعة الكورس</Link> : course.package_id ? <Link className="btn btn-green btn-sm" href={user ? `/payment?package=${course.package_id}` : `/login?next=${encodeURIComponent(`/payment?package=${course.package_id}`)}`}>اشترك</Link> : null}
            </div>
          </article>)}
        </div>
      </div>
    </section>
  </>;
}
