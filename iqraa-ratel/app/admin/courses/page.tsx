import { requireAdmin } from "@/lib/admin";
import { saveCourseAction, saveCoursePriceAction, syncCoursePlaylistAction, createCoursesFromPlaylistsAction } from "@/lib/course-actions";
import ImportButton from "./import-button";

export const dynamic = "force-dynamic";

export default async function AdminCoursesPage({ searchParams }: { searchParams: Promise<{ sync?: string; total?: string; created?: string; linked?: string; playlists?: string; skipped?: string }> }) {
  const params = await searchParams;
  const { supabase } = await requireAdmin();
  const [{ data: courses }, { data: videos }, { data: sources }] = await Promise.all([
    supabase.from("courses").select("*").order("sort_order").order("created_at", { ascending: false }),
    supabase.from("videos").select("id,title,provider_video_id,course_id,published,position").order("youtube_published_at", { ascending: true }),
    supabase.from("course_sources").select("course_id,youtube_playlist_id"),
  ]);
  const sourceByCourse = new Map((sources ?? []).map((s) => [s.course_id, s.youtube_playlist_id]));

  return (
    <main dir="rtl" className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold">إدارة كورسات التجويد</h1>
        <p className="mt-2 text-sm text-gray-600">راجعي محتوى كل كورس، حددي سعره واعتمديه، ثم انشريه للطلاب. لن يظهر أي كورس قبل اعتماد سعره ونشره.</p>
      </header>

      <section className="rounded-2xl border border-green-200 bg-green-50 p-5">
        <h2 className="text-lg font-bold text-green-900">استيراد قوائم تشغيل قناة المعلمة</h2>
        <p className="mt-2 text-sm text-green-900">يتم إنشاء كورس لكل قائمة تشغيل عامة وربط الفيديوهات الموجودة بالمنصة. تظل الكورسات مسودات حتى مراجعتها واعتماد أسعارها ونشرها يدويًا.</p>
        <form action={createCoursesFromPlaylistsAction} className="mt-4"><ImportButton /></form>
      </section>

      {params.created !== undefined && <div className="rounded-xl border border-green-300 bg-green-50 p-4 text-green-900">تم إنشاء {params.created} كورسات من أصل {params.playlists ?? "؟"} قائمة، وربط {params.linked ?? "0"} فيديو، وتخطي {params.skipped ?? "0"} فيديو مرتبط بكورس آخر. لم يتم نشر أي كورس.</div>}
      {params.sync !== undefined && <div className="rounded-xl border border-green-300 bg-green-50 p-4 text-green-900">تم ربط {params.sync} فيديو من أصل {params.total ?? "؟"} فيديو في قائمة التشغيل. لم تتغير حالات النشر.</div>}

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-xl font-bold">إنشاء كورس جديد</h2>
        <form action={saveCourseAction} className="grid gap-3">
          <input name="title" required minLength={2} maxLength={200} placeholder="اسم الكورس" className="rounded-xl border p-3" />
          <textarea name="description" placeholder="وصف مختصر للكورس" className="rounded-xl border p-3" />
          <input name="cover_url" type="url" placeholder="رابط صورة الغلاف (اختياري)" className="rounded-xl border p-3" />
          <p className="text-xs text-gray-500">بعد الحفظ، حددي السعر واعتمديه من بطاقة الكورس.</p>
          <button className="rounded-xl bg-green-700 p-3 font-bold text-white">حفظ الكورس كمسودة</button>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">الكورسات الحالية ({(courses ?? []).length})</h2>
        {(courses ?? []).length === 0 ? <p className="rounded-xl border p-4">لم يتم إنشاء كورسات بعد.</p> : (courses ?? []).map((course) => {
          const playlistId = sourceByCourse.get(course.id) ?? "";
          const assigned = (videos ?? []).filter((v) => v.course_id === course.id);
          return (
            <article key={course.id} className="rounded-2xl border bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold">{course.title}</h3>
                <span className={course.published && course.price_approved ? "rounded-full bg-green-100 px-3 py-1 text-sm text-green-800" : "rounded-full bg-amber-100 px-3 py-1 text-sm text-amber-800"}>
                  {course.published && course.price_approved ? "منشور للطلاب" : !course.price_approved ? "بانتظار اعتماد السعر" : "السعر معتمد — مسودة"}
                </span>
              </div>
              <p className="mb-3 text-sm text-gray-600">{assigned.length} فيديو مرتبط · {assigned.filter((v) => v.published).length} فيديو منشور</p>

              <form action={saveCourseAction} className="grid gap-3 rounded-xl bg-gray-50 p-4">
                <input type="hidden" name="id" value={course.id} />
                <label className="grid gap-1 text-sm font-medium">عنوان الكورس<input name="title" required minLength={2} maxLength={200} defaultValue={course.title} className="rounded-xl border bg-white p-3" /></label>
                <label className="grid gap-1 text-sm font-medium">الوصف<textarea name="description" defaultValue={course.description ?? ""} className="rounded-xl border bg-white p-3" /></label>
                <label className="grid gap-1 text-sm font-medium">رابط صورة الغلاف<input name="cover_url" type="url" defaultValue={course.cover_url ?? ""} placeholder="اختياري" className="rounded-xl border bg-white p-3" /></label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={course.published} disabled={!course.price_approved} />نشر الكورس للطلاب</label>
                {!course.price_approved && <p className="text-xs text-amber-700">اعتمدي السعر أولًا حتى يتاح نشر الكورس.</p>}
                <button className="rounded-xl border border-green-700 p-3 font-semibold text-green-800">حفظ بيانات الكورس</button>
              </form>

              <form action={saveCoursePriceAction} className="mt-4 grid gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <input type="hidden" name="course_id" value={course.id} />
                <div><h4 className="font-bold">سعر الكورس</h4><p className="text-xs text-gray-600">السعر الحالي: {Number(course.price_egp).toLocaleString("ar-EG")} جنيه · المقترح: {course.suggested_price_egp == null ? "غير محدد" : Number(course.suggested_price_egp).toLocaleString("ar-EG") + " جنيه"}</p></div>
                <label className="grid gap-1 text-sm font-medium">السعر بالجنيه المصري<input name="price_egp" type="number" min="150" max="10000" step="1" required defaultValue={course.price_egp} className="rounded-xl border bg-white p-3" /></label>
                <button className="rounded-xl bg-amber-700 p-3 font-bold text-white">حفظ السعر واعتماده</button>
                <p className="text-xs text-gray-600">{course.price_approved ? "السعر معتمد حاليًا. تعديل السعر هنا يعتمد السعر الجديد." : "السعر غير معتمد؛ الكورس لن يظهر للطلاب قبل الاعتماد والنشر."}</p>
              </form>

              <div className="my-5 border-t pt-4">
                <h4 className="mb-2 font-semibold">مزامنة قائمة تشغيل YouTube</h4>
                <p className="mb-3 text-xs text-gray-500">تربط الفيديوهات الموجودة بالفعل بالكورس وترتبها. لا تغيّر حالة نشر الفيديوهات.</p>
                <form action={syncCoursePlaylistAction} className="flex flex-wrap gap-2">
                  <input type="hidden" name="course_id" value={course.id} />
                  <input name="playlist_id" required defaultValue={playlistId} placeholder="معرّف قائمة التشغيل مثل PL..." className="min-w-0 flex-1 rounded-xl border p-3" />
                  <button className="rounded-xl border border-green-700 px-4 py-3 font-semibold text-green-800">مزامنة القائمة</button>
                </form>
              </div>
              {assigned.length > 0 && <details><summary className="cursor-pointer font-semibold">عرض الفيديوهات المرتبطة ({assigned.length})</summary><ul className="mt-3 space-y-2 text-sm">{assigned.sort((a,b) => a.position-b.position).map((v) => <li key={v.id} className="flex justify-between gap-3 border-b py-2"><span>{v.position}. {v.title}</span><span>{v.published ? "منشور" : "مسودة"}</span></li>)}</ul></details>}
            </article>
          );
        })}
      </section>
    </main>
  );
}
