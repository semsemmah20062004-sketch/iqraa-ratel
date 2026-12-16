import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { PACKAGE_GROUPS } from "@/lib/packages";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تعلّم أحكام التجويد عن بعد",
  description: "برامج تعليم أحكام التجويد عن بعد: تجويد مباشر وتجويد مسجّل مع المعلمة ريهام السنباطي على منصة اقرأ ورتّل.",
  alternates: { canonical: "/tajweed" },
};

export default async function Tajweed() {
  const g = PACKAGE_GROUPS.find((x) => x.id === "tajweed")!;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let videos: any[] = [];
  let courses: any[] = [];
  let hasActiveRecordedSubscription = false;

  if (user) {
    const { data: subscriptions } = await supabase
      .from("subscriptions")
      .select("package_id")
      .eq("student_id", user.id)
      .eq("active", true);

    const subscribedPackageIds = [...new Set((subscriptions ?? []).map((s) => s.package_id).filter(Boolean))];

    if (subscribedPackageIds.length) {
      const { data: recordedPackages } = await supabase
        .from("packages")
        .select("id")
        .in("id", subscribedPackageIds)
        .eq("category", "tajweed_recorded")
        .eq("active", true);

      const packageIds = (recordedPackages ?? []).map((p) => p.id);
      hasActiveRecordedSubscription = packageIds.length > 0;

      const { data: mappings } = packageIds.length
        ? await supabase.from("video_packages").select("video_id,package_id").in("package_id", packageIds)
        : { data: [] };

      const videoIds = [...new Set((mappings ?? []).map((m) => m.video_id))];
      if (videoIds.length) {
        const [{ data }, { data: publishedCourses }] = await Promise.all([
        supabase
          .from("videos")
          .select("id,title,description,provider_video_id,thumbnail_url,course_id,position")
          .in("id", videoIds)
          .eq("published", true)
          .eq("category", "tajweed")
          .order("position", { ascending: true }),
        supabase.from("courses").select("id,title,description,cover_url").eq("published", true).order("sort_order"),
      ]);
      videos = data ?? [];
      courses = publishedCourses ?? [];
      }
    }
  }

  return (
    <>
      <PageHero title="برامج التجويد" lead="تعلّم أحكام التجويد مباشرة مع المعلمة، أو من الفيديوهات المسجّلة." />
      <section className="section">
        <div className="container grid grid-2">
          <article className="framed">
            <h3>التجويد المسجّل</h3>
            <p>فيديوهات تشاهدها في الوقت الذي يناسبك، وتجدها في مكتبة المنصة بعد تفعيل اشتراكك.</p>
            <p><strong>{g.items[0].price} جنيه</strong></p>
          </article>
          <article className="framed">
            <h3>التجويد المباشر</h3>
            <p>حصص مباشرة مع المعلمة في مواعيد محددة، تحضرها من داخل المنصة.</p>
            <p><strong>{g.items[1].price} جنيه</strong></p>
          </article>
        </div>

        <div className="container" style={{ marginTop: "2rem" }}>
          <h2>مكتبة دروس التجويد المسجّلة</h2>
          {!user ? (
            <div className="framed">
              <p>سجّلي الدخول بحسابك، وبعد تفعيل اشتراك التجويد المسجّل ستظهر لك الدروس هنا.</p>
              <Link href="/login" className="btn btn-green">تسجيل الدخول</Link>
            </div>
          ) : hasActiveRecordedSubscription && videos.length > 0 ? (
            <div className="space-y-8" style={{ marginTop: "1rem" }}>
              {courses.map((course) => {
                const courseVideos = videos.filter((video) => video.course_id === course.id);
                if (!courseVideos.length) return null;
                return (
                  <section key={course.id}>
                    <h3>{course.title}</h3>
                    {course.description && <p>{course.description}</p>}
                    <div className="grid grid-2" style={{ marginTop: "1rem" }}>
                      {courseVideos.map((video) => (
                        <article className="framed" key={video.id}>
                          <h3>{video.title}</h3>
                          {video.description && <p>{video.description}</p>}
                          <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", marginTop: "1rem" }}>
                            <iframe
                              src={`https://www.youtube-nocookie.com/embed/${video.provider_video_id}`}
                              title={video.title}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                              allowFullScreen
                              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0, borderRadius: "12px" }}
                            />
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                );
              })}
              {videos.some((video) => !courses.some((course) => course.id === video.course_id)) && (
                <section>
                  <h3>دروس أخرى</h3>
                  <div className="grid grid-2" style={{ marginTop: "1rem" }}>
                    {videos.filter((video) => !courses.some((course) => course.id === video.course_id)).map((video) => (
                      <article className="framed" key={video.id}>
                        <h3>{video.title}</h3>
                        {video.description && <p>{video.description}</p>}
                        <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", marginTop: "1rem" }}>
                          <iframe src={`https://www.youtube-nocookie.com/embed/${video.provider_video_id}`} title={video.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0, borderRadius: "12px" }} />
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </div>
          ) : hasActiveRecordedSubscription ? (
            <div className="framed">
              <p>اشتراكك في التجويد المسجّل فعّال، لكن لا توجد دروس منشورة لهذه الباقة حتى الآن.</p>
            </div>
          ) : (
            <div className="framed">
              <p>لا توجد دروس متاحة لحسابك حاليًا. اختاري باقة التجويد المسجّل، وستظهر الدروس بعد تفعيل الاشتراك.</p>
              <Link href="/packages" className="btn btn-gold">عرض الباقات</Link>
            </div>
          )}
          <p style={{ marginTop: "2rem" }}>
            <Link href="/signup" className="btn btn-green">ابدأ الاشتراك</Link>
          </p>
        </div>
      </section>
    </>
  );
}
