import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { saveVideoAction, saveLiveSessionAction } from "@/lib/admin-actions";
import { updateVideoAction, deleteVideoAction } from "@/lib/video-actions";
import YoutubeImportButton from "@/components/YoutubeImportButton";

export const dynamic = "force-dynamic";

export default async function AdminLessonsPage() {
  const { supabase } = await requireAdmin();

  const [{ data: packages }, { data: videos }, { data: videoPackages }, { data: sessions }, { data: students }] =
    await Promise.all([
      supabase.from("packages").select("id,name,category").eq("active", true).order("sort_order"),
      supabase.from("videos").select("*").order("created_at", { ascending: false }),
      supabase.from("video_packages").select("video_id,package_id"),
      supabase.from("live_sessions").select("*").order("starts_at", { ascending: false }),
      supabase.from("profiles").select("id,full_name,phone").eq("role", "student").order("full_name"),
    ]);

  const recordedPackages = (packages ?? []).filter((p) => p.category === "course" || p.category === "tajweed_recorded");

  return (
    <main dir="rtl" className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">إدارة الدروس</h1>
        <p className="mt-2 text-sm text-gray-500">إضافة فيديوهات التجويد من يوتيوب وإدارة الحصص المباشرة.</p>
      </div>

      <YoutubeImportButton />

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-5 text-xl font-bold">إضافة درس مسجل من YouTube</h2>
        <form action={saveVideoAction} className="grid gap-4">
          <input name="title" required placeholder="عنوان الدرس" className="rounded-xl border p-3" />
          <textarea name="description" placeholder="وصف الدرس" className="rounded-xl border p-3" />
          <label className="grid gap-2">رابط فيديو YouTube
            <input name="youtube_url" type="url" required placeholder="https://www.youtube.com/watch?v=..." className="rounded-xl border p-3" />
          </label>
          <input name="thumbnail_url" type="url" placeholder="رابط صورة الدرس (اختياري)" className="rounded-xl border p-3" />
          <div>
            <p className="mb-2 font-semibold">قائمة التشغيل التي ينتمي إليها الدرس</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {recordedPackages.map((p) => (
                <label key={p.id} className="flex items-center gap-2 rounded-lg border p-3">
                  <input type="checkbox" name="package_ids" value={p.id} />{p.name}
                </label>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" name="published" />نشر الدرس للطلاب</label>
          <button className="rounded-xl bg-green-700 p-3 font-bold text-white">حفظ الدرس</button>
        </form>
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-5 text-xl font-bold">إضافة حصة مباشرة</h2>
        <form action={saveLiveSessionAction} className="grid gap-4">
          <input name="title" required placeholder="عنوان الحصة" className="rounded-xl border p-3" />
          <textarea name="description" placeholder="وصف الحصة" className="rounded-xl border p-3" />
          <label className="grid gap-2">موعد الحصة
            <input name="starts_at" type="datetime-local" required className="rounded-xl border p-3" />
          </label>
          <label className="grid gap-2">مدة الحصة بالدقائق
            <input name="duration_minutes" type="number" min="1" defaultValue="30" required className="rounded-xl border p-3" />
          </label>
          <div className="rounded-xl bg-green-50 p-3 text-sm text-green-900">
            سيتم إنشاء غرفة صوت وصورة تلقائياً، وتفتح للطالب داخل المنصة. لا تحتاجين إلى رابط اجتماع خارجي.
          </div>
          <label className="grid gap-2">نوع الحصة
            <select name="access_type" defaultValue="group" className="rounded-xl border p-3">
              <option value="group">حصة جماعية / تجويد مباشر</option>
              <option value="individual">حصة فردية لطالب واحد</option>
            </select>
          </label>
          <label className="grid gap-2">الطالب (للحصة الفردية فقط)
            <select name="student_id" className="rounded-xl border p-3" defaultValue="">
              <option value="">اختاري الطالب</option>
              {(students ?? []).map((student) => (
                <option key={student.id} value={student.id}>{student.full_name || student.phone || student.id}</option>
              ))}
            </select>
          </label>
          <div>
            <p className="mb-2 font-semibold">الباقات المسموح لها بالحضور (للحصة الجماعية)</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {(packages ?? []).filter((p) => ["recitation_group", "tajweed_live"].includes(p.category)).map((p) => (
                <label key={p.id} className="flex items-center gap-2 rounded-lg border p-3">
                  <input type="checkbox" name="package_ids" value={p.id} />{p.name}
                </label>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked />نشر الحصة</label>
          <button className="rounded-xl bg-green-700 p-3 font-bold text-white">حفظ الحصة</button>
        </form>
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-xl font-bold">الدروس المسجلة وتعديلها</h2>
        {(videos ?? []).length === 0 ? <p>لا توجد دروس مسجلة حتى الآن.</p> :
          (videos ?? []).map((video) => {
            const selectedPackageIds = (videoPackages ?? []).filter((vp) => vp.video_id === video.id).map((vp) => vp.package_id);
            return (
              <div key={video.id} className="mb-4 rounded-xl border p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold">{video.title}</p>
                  <span className="text-sm">{video.published ? "منشور للطلاب" : "غير منشور"}</span>
                </div>
                <form action={updateVideoAction} className="grid gap-3">
                  <input type="hidden" name="id" value={video.id} />
                  <label className="grid gap-1">عنوان الدرس
                    <input name="title" required defaultValue={video.title} className="rounded-xl border p-3" />
                  </label>
                  <label className="grid gap-1">وصف الدرس
                    <textarea name="description" defaultValue={video.description ?? ""} className="rounded-xl border p-3" />
                  </label>
                  <label className="grid gap-1">رابط يوتيوب
                    <input name="youtube_url" type="url" required defaultValue={`https://www.youtube.com/watch?v=${video.provider_video_id}`} className="rounded-xl border p-3" />
                  </label>
                  <label className="grid gap-1">رابط الصورة (اختياري)
                    <input name="thumbnail_url" type="url" defaultValue={video.thumbnail_url ?? ""} className="rounded-xl border p-3" />
                  </label>
                  <div>
                    <p className="mb-2 font-semibold">الباقات المسموح لها</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {recordedPackages.map((p) => (
                        <label key={p.id} className="flex items-center gap-2 rounded-lg border p-3">
                          <input type="checkbox" name="package_ids" value={p.id} defaultChecked={selectedPackageIds.includes(p.id)} />{p.name}
                        </label>
                      ))}
                    </div>
                  </div>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" name="published" defaultChecked={video.published} />نشر الدرس للطلاب
                  </label>
                  <button className="rounded-xl bg-green-700 p-3 font-bold text-white">حفظ التعديلات</button>
                </form>
                <form action={deleteVideoAction} className="mt-2">
                  <input type="hidden" name="id" value={video.id} />
                  <button className="rounded-xl border border-red-300 px-4 py-2 font-semibold text-red-700">حذف الدرس</button>
                </form>
              </div>
            );
          })}
      </section>

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-xl font-bold">الحصص المباشرة</h2>
        {(sessions ?? []).length === 0 ? <p>لا توجد حصص مباشرة حتى الآن.</p> :
          (sessions ?? []).map((session) => (
            <div key={session.id} className="mb-3 rounded-xl border p-4">
              <p className="font-bold">{session.title}</p>
              <p className="text-sm text-gray-500">{new Date(session.starts_at).toLocaleString("ar-EG")}</p>
              <p className="mt-2 text-sm">{session.published ? "منشورة" : "غير منشورة"}</p>
              <Link href={`/live/${session.id}`} className="mt-3 inline-flex rounded-lg bg-green-700 px-4 py-2 text-sm font-bold text-white">فتح غرفة الحصة</Link>
            </div>
          ))}
      </section>
    </main>
  );
}
