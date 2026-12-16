import { requireAdmin } from "@/lib/admin";
import { saveCourseAction, syncCoursePlaylistAction, createCoursesFromPlaylistsAction } from "@/lib/course-actions";
import ImportButton from "./import-button";

export const dynamic = "force-dynamic";

export default async function AdminCoursesPage({ searchParams }: { searchParams: Promise<{ sync?: string; total?: string; created?: string; linked?: string; playlists?: string; skipped?: string }> }) {
  const params = await searchParams;
  const { supabase } = await requireAdmin();
  const [{ data: courses }, { data: packages }, { data: videos }, { data: sources }] = await Promise.all([
    supabase.from("courses").select("*").order("sort_order").order("created_at", { ascending: false }),
    supabase.from("videos").select("id,title,provider_video_id,course_id,published,position").order("youtube_published_at", { ascending: true }),
    supabase.from("course_sources").select("course_id,youtube_playlist_id"),
  ]);

  const sourceByCourse = new Map((sources ?? []).map((s) => [s.course_id, s.youtube_playlist_id]));

  return (
    <main dir="rtl" className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold">إدارة كورسات التجويد</h1>
        <p className="mt-2 text-sm text-gray-600">أنشئي كورسات القناة وراجعي محتواها. المشاهدة متاحة للمشتركين في باقة التجويد المسجّل، ولا يتم نشر الكورسات أو الفيديوهات تلقائيًا.</p>
      </header>

      <section className="rounded-2xl border border-green-200 bg-green-50 p-5">
        <h2 className="text-lg font-bold text-green-900">استيراد كل قوائم تشغيل قناة المعلمة</h2>
        <p className="mt-2 text-sm text-green-900">سيتم جلب جميع قوائم التشغيل العامة من قناة المعلمة تلقائيًا، وإنشاء كورس لكل قائمة بعنوانها الأصلي وربط الفيديوهات الموجودة بالمنصة بترتيبها. لن يتم نشر الكورسات أو الفيديوهات تلقائيًا.</p>
        <form action={createCoursesFromPlaylistsAction} className="mt-4">
          <ImportButton />
        </form>
      </section>

      {params.created !== undefined && (
        <div className="rounded-xl border border-green-300 bg-green-50 p-4 text-green-900">تم إنشاء {params.created} كورسات من أصل {params.playlists ?? "؟"} قائمة تشغيل عامة بالقناة، وربط {params.linked ?? "0"} فيديوهات. تم تخطي {params.skipped ?? "0"} فيديوهات مرتبطة بكورس آخر. الكورسات غير منشورة لحين المراجعة.</div>
      )}
      {params.sync !== undefined && (
        <div className="rounded-xl border border-green-300 bg-green-50 p-4 text-green-900">
          تمت المزامنة: تم ربط {params.sync} فيديو موجود من أصل {params.total ?? "؟"} فيديو في قائمة التشغيل. لم يتم نشر أي فيديو تلقائيًا.
        </div>
      )}

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-xl font-bold">إنشاء كورس جديد</h2>
        <form action={saveCourseAction} className="grid gap-3">
          <input name="title" required minLength={2} maxLength={200} placeholder="اسم الكورس، مثل: أحكام النون الساكنة والتنوين" className="rounded-xl border p-3" />
          <textarea name="description" placeholder="وصف مختصر للكورس" className="rounded-xl border p-3" />
          <select name="package_id" required className="rounded-xl border p-3">
            <option value="">اختاري باقة التجويد المسجّل</option>
            {(packages ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input name="cover_url" type="url" placeholder="رابط صورة الغلاف (اختياري)" className="rounded-xl border p-3" />\n          <p className="text-xs text-gray-500">سيكون الكورس ضمن باقة التجويد المسجّل؛ لا يحتاج إلى باقة منفصلة.</p>
          <label className="flex items-center gap-2"><input type="checkbox" name="published" />إظهار الكورس للطلاب بعد تجهيز محتواه</label>
          <button className="rounded-xl bg-green-700 p-3 font-bold text-white">حفظ الكورس</button>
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
                <span className="text-sm">{course.published ? "ظاهر للطلاب" : "مسودة"}</span>
              </div>
              <p className="mb-3 text-sm text-gray-600">{assigned.length} فيديو مرتبط · {assigned.filter((v) => v.published).length} منشور</p>
              <form action={saveCourseAction} className="grid gap-3">
                <input type="hidden" name="id" value={course.id} />
                <input name="title" required defaultValue={course.title} className="rounded-xl border p-3" />
                <textarea name="description" defaultValue={course.description ?? ""} className="rounded-xl border p-3" />
                <select name="package_id" required defaultValue={course.package_id ?? ""} className="rounded-xl border p-3">
                  <option value="">اختاري باقة التجويد المسجّل</option>
                  {(packages ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input name="cover_url" type="url" defaultValue={course.cover_url ?? ""} placeholder="رابط صورة الغلاف (اختياري)" className="rounded-xl border p-3" />\n                <p className="text-xs text-gray-500">الوصول لهذا الكورس من خلال اشتراك التجويد المسجّل.</p>
                <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={course.published} />إظهار الكورس للطلاب</label>
                <button className="rounded-xl bg-green-700 p-3 font-bold text-white">حفظ بيانات الكورس</button>
              </form>
              <div className="my-5 border-t pt-4">
                <h4 className="mb-2 font-semibold">مزامنة قائمة تشغيل YouTube</h4>
                <p className="mb-3 text-xs text-gray-500">سيتم ربط الفيديوهات الموجودة بالفعل في المنصة بهذا الكورس وترتيبها حسب قائمة التشغيل. الفيديوهات ستظل على حالة النشر الحالية.</p>
                <form action={syncCoursePlaylistAction} className="flex flex-wrap gap-2">
                  <input type="hidden" name="course_id" value={course.id} />
                  <input name="playlist_id" required defaultValue={playlistId} placeholder="معرّف قائمة التشغيل مثل PL..." className="min-w-0 flex-1 rounded-xl border p-3" />
                  <button className="rounded-xl border border-green-700 px-4 py-3 font-semibold text-green-800">مزامنة القائمة</button>
                </form>
              </div>
              {assigned.length > 0 && (
                <details>
                  <summary className="cursor-pointer font-semibold">عرض الفيديوهات المرتبطة ({assigned.length})</summary>
                  <ul className="mt-3 space-y-2 text-sm">
                    {assigned.sort((a,b) => a.position-b.position).map((v) => <li key={v.id} className="flex justify-between gap-3 border-b py-2"><span>{v.position}. {v.title}</span><span>{v.published ? "منشور" : "مسودة"}</span></li>)}
                  </ul>
                </details>
              )}
            </article>
          );
        })}
      </section>
    </main>
  );
}
