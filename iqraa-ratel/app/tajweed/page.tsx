import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "قوائم التجويد وأسعار الاشتراك",
  description: "تصفح قوائم تشغيل التجويد واختر القائمة المناسبة واشترك فيها بشكل مستقل على منصة اقرأ ورتّل.",
  alternates: { canonical: "/tajweed" },
};

export default async function Tajweed() {
  const supabase = await createClient();
  const [{ data: { user } }, { data: courses }, { data: livePackages }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("courses").select("id,title,description,cover_url,package_id")
      .eq("published", true).not("package_id", "is", null)
      .order("sort_order").order("created_at", { ascending: false }),
    supabase.from("packages").select("id,name,price_egp").eq("category", "tajweed_live").eq("active", true).order("sort_order"),
  ]);

  const coursePackageIds = [...new Set((courses ?? []).map((c) => c.package_id).filter(Boolean))];
  const [{ data: packages }, { data: subscriptions }] = await Promise.all([
    coursePackageIds.length
      ? supabase.from("packages").select("id,name,price_egp").in("id", coursePackageIds).eq("category", "course").eq("active", true)
      : Promise.resolve({ data: [] as any[] }),
    user && coursePackageIds.length
      ? supabase.from("subscriptions").select("package_id").eq("student_id", user.id).eq("active", true).in("package_id", coursePackageIds)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const packageById = new Map((packages ?? []).map((p) => [p.id, p]));
  const subscribedIds = new Set((subscriptions ?? []).map((s) => s.package_id));
  const subscribedPackageIds = [...subscribedIds];
  const { data: mappings } = subscribedPackageIds.length
    ? await supabase.from("video_packages").select("video_id,package_id").in("package_id", subscribedPackageIds)
    : { data: [] as any[] };
  const videoIds = [...new Set((mappings ?? []).map((m) => m.video_id))];
  const { data: videos } = videoIds.length
    ? await supabase.from("videos").select("id,title,description,provider_video_id,course_id,position").in("id", videoIds).eq("published", true).eq("category", "tajweed").order("position", { ascending: true })
    : { data: [] as any[] };

  return (
    <>
      <PageHero title="برامج التجويد" lead="اختر قائمة التشغيل التي تناسبك. كل قائمة لها اشتراك مستقل وسعر واضح، وبعد موافقة المعلمة يُفتح محتواها." />
      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>قوائم تشغيل التجويد</h2>
            <p>كل قائمة تشغيل باقة مستقلة، والسعر حسب عدد الدروس ومحتوى القائمة. يمكنك الاشتراك في قائمة واحدة أو أكثر حسب رغبتك.</p>
          </div>
          <div className="grid grid-2">
            {(courses ?? []).map((course) => {
              const pkg = course.package_id ? packageById.get(course.package_id) : null;
              if (!pkg) return null;
              const isSubscribed = subscribedIds.has(pkg.id);
              const courseVideos = (videos ?? []).filter((video) => video.course_id === course.id);
              return (
                <article className="framed" key={course.id}>
                  <h3>{course.title}</h3>
                  {course.description && <p>{course.description}</p>}
                  <p><strong>{Number(pkg.price_egp)} جنيه</strong></p>
                  {isSubscribed ? (
                    <div>
                      <p className="muted">اشتراكك في هذه القائمة مفعّل.</p>
                      {courseVideos.length ? (
                        <div className="space-y-5" style={{ marginTop: "1rem" }}>
                          {courseVideos.map((video) => (
                            <div key={video.id}>
                              <h4>{video.title}</h4>
                              {video.description && <p>{video.description}</p>}
                              <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", marginTop: "0.75rem" }}>
                                <iframe src={`https://www.youtube-nocookie.com/embed/${video.provider_video_id}`} title={video.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0, borderRadius: "12px" }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="muted">الدروس في هذه القائمة قيد المراجعة وستظهر هنا بعد نشرها.</p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <p className="muted">اشتراك مستقل يفتح دروس هذه القائمة بعد موافقة المعلمة ونشر محتواها.</p>
                      <Link href={`/payment?package=${pkg.id}`} className="btn btn-green btn-sm">اشترك في القائمة</Link>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <div className="framed" style={{ marginTop: "2rem" }}>
            <h2>التجويد المباشر</h2>
            <p>حصص مباشرة مع المعلمة في مواعيد محددة.</p>
            {(livePackages ?? []).map((pkg) => (
              <div key={pkg.id} className="flex flex-wrap items-center justify-between gap-3" style={{ marginTop: "1rem" }}>
                <strong>{pkg.name} — {Number(pkg.price_egp)} جنيه</strong>
                <Link href={`/payment?package=${pkg.id}`} className="btn btn-outline btn-sm">اشترك</Link>
              </div>
            ))}
          </div>
          <p style={{ marginTop: "2rem" }}><Link href="/packages" className="btn btn-gold">كل الباقات والأسعار</Link></p>
        </div>
      </section>
    </>
  );
}
