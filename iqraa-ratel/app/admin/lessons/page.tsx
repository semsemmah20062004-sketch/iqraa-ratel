import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { saveVideoAction, saveLiveSessionAction } from "@/lib/admin-actions";
import { updateVideoAction, deleteVideoAction } from "@/lib/video-actions";
import YoutubeImportButton from "@/components/YoutubeImportButton";

export const dynamic = "force-dynamic";

const inputClass = "w-full min-w-0 rounded-xl border border-[#d8c9a7] bg-white px-4 py-3 text-sm text-[#17251f] outline-none transition focus:border-[#175242] focus:ring-2 focus:ring-[#175242]/15";
const labelClass = "grid gap-2 text-sm font-semibold text-[#173d31]";
const cardClass = "rounded-[1.75rem] border border-[#e3e9e2] bg-white p-5 shadow-[0_10px_35px_rgba(16,48,36,0.055)] sm:p-7";
const checkClass = "flex cursor-pointer items-start gap-3 rounded-xl border border-[#e5dcc8] bg-[#fffdf7] p-3 text-sm leading-6 transition hover:border-[#b8955a]";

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

  const activePackages = packages ?? [];
  const recordedPackages = activePackages.filter((p) => p.category === "course" || p.category === "tajweed_recorded");
  const livePackages = activePackages.filter((p) => ["recitation_group", "tajweed_live"].includes(p.category));

  return (
    <main dir="rtl" className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6 lg:py-8">
      <header className="overflow-hidden rounded-[2rem] border border-[#d8e5dc] bg-gradient-to-l from-[#0b3026] via-[#124536] to-[#1d5a45] p-6 text-white shadow-[0_18px_50px_rgba(10,42,33,0.14)] sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="mb-2 text-sm font-semibold text-[#d9bd8a]">لوحة المعلمة · إدارة المحتوى</p>
            <h1 className="mb-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">إدارة الدروس والحصص</h1>
            <p className="mb-0 max-w-2xl text-sm leading-7 text-[#f1ead6]">كل ما يخص الحصص المباشرة والدروس المسجلة في مكان واحد، بخطوات واضحة وسهلة.</p>
          </div>
          <div className="grid min-w-[250px] grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl border border-white/15 bg-white/[0.08] p-4 backdrop-blur">
              <strong className="block text-2xl text-[#e3c995]">{sessions?.length ?? 0}</strong>
              <span className="text-xs text-white/80">حصة مباشرة</span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
              <strong className="block text-2xl text-[#e3c995]">{videos?.length ?? 0}</strong>
              <span className="text-xs text-white/80">درس مسجل</span>
            </div>
          </div>
        </div>
        <nav aria-label="التنقل داخل إدارة الدروس" className="mt-7 flex flex-wrap gap-3 border-t border-white/15 pt-5">
          <a href="#live" className="rounded-xl bg-[#e6cf9e] px-5 py-3 text-sm font-extrabold text-[#102d23] shadow-sm transition hover:-translate-y-0.5 hover:bg-white">إضافة حصة مباشرة</a>
          <a href="#recorded" className="rounded-xl border border-white/25 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15">إضافة درس مسجل</a>
          <a href="#sessions" className="rounded-full border border-white/30 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">الحصص الحالية</a>
        </nav>
      </header>

      <section id="live" className={cardClass}>
        <div className="mb-6 flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#e3ece4] text-xl">🎥</span>
          <div>
            <h2 className="mb-1 text-2xl font-bold">إضافة حصة مباشرة</h2>
            <p className="mb-0 text-sm text-gray-500">املئي البيانات بالترتيب، وسيتم تجهيز غرفة الصوت والصورة تلقائيًا داخل المنصة.</p>
          </div>
        </div>

        <form action={saveLiveSessionAction} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <label className={labelClass}>عنوان الحصة
              <input name="title" required placeholder="مثال: تجويد سورة الفاتحة" className={inputClass} />
            </label>
            <label className={labelClass}>موعد الحصة
              <input name="starts_at" type="datetime-local" required className={inputClass} />
              <span className="text-xs font-normal text-gray-500">اختاري تاريخًا ووقتًا في المستقبل.</span>
            </label>
            <label className={labelClass}>مدة الحصة بالدقائق
              <input name="duration_minutes" type="number" min="1" max="300" defaultValue="30" required className={inputClass} />
            </label>
            <label className={labelClass}>نوع الحصة
              <select name="access_type" defaultValue="group" className={inputClass}>
                <option value="group">حصة جماعية – تجويد مباشر</option>
                <option value="individual">حصة فردية لطالب واحد</option>
              </select>
            </label>
          </div>

          <label className={labelClass}>وصف الحصة <span className="font-normal text-gray-500">(اختياري)</span>
            <textarea name="description" rows={3} placeholder="اكتبي نبذة قصيرة عن موضوع الحصة..." className={inputClass} />
          </label>

          <div className="rounded-2xl border border-[#d7e5d8] bg-[#f2f8f2] p-4">
            <p className="mb-1 font-bold text-[#175242]">غرفة الحصة جاهزة تلقائيًا</p>
            <p className="mb-0 text-sm leading-6 text-[#456457]">سيتم إنشاء غرفة صوت وصورة خاصة بالحصة، ويدخل الطالب إليها من داخل المنصة. لا تحتاجين إلى نسخ رابط اجتماع خارجي.</p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-3">
              <div>
                <h3 className="mb-1 text-base font-bold">الطالب</h3>
                <p className="mb-0 text-xs text-gray-500">يُستخدم هذا الاختيار للحصة الفردية فقط.</p>
              </div>
              <select name="student_id" defaultValue="" className={inputClass}>
                <option value="">اختاري الطالب</option>
                {(students ?? []).map((student) => (
                  <option key={student.id} value={student.id}>{student.full_name || student.phone || student.id}</option>
                ))}
              </select>
            </div>
            <fieldset className="min-w-0 space-y-3">
              <legend className="text-base font-bold text-[#173d31]">الباقات المسموح لها بالحضور</legend>
              <p className="mb-0 text-xs text-gray-500">للحصة الجماعية: اختاري باقة واحدة على الأقل.</p>
              {livePackages.length === 0 ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">لا توجد باقات جماعية أو تجويد مباشر مفعّلة حاليًا. راجعي صفحة الباقات والأسعار.</p> :
                <div className="grid gap-2 sm:grid-cols-2">
                  {livePackages.map((p) => (
                    <label key={p.id} className={checkClass}>
                      <input type="checkbox" name="package_ids" value={p.id} className="mt-1 h-4 w-4 accent-[#175242]" />
                      <span>{p.name}</span>
                    </label>
                  ))}
                </div>}
            </fieldset>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-[#e5dcc8] bg-[#fffdf7] p-4 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" name="published" defaultChecked className="mt-1 h-4 w-4 accent-[#175242]" />
              <span><strong className="block text-[#173d31]">نشر الحصة للطلاب</strong><span className="text-xs text-gray-500">أزيلي العلامة إذا كنتِ تجهزين الحصة ولم ترغبي في إظهارها الآن.</span></span>
            </label>
            <button className="rounded-xl bg-[#175242] px-8 py-3 font-bold text-white shadow-sm transition hover:bg-[#0a2a21]">حفظ الحصة</button>
          </div>
        </form>
      </section>

      <section id="sessions" className={cardClass}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="mb-1 text-2xl font-bold">الحصص المباشرة</h2>
            <p className="mb-0 text-sm text-gray-500">راجعي المواعيد وحالة النشر وافتحي غرفة الحصة عند الحاجة.</p>
          </div>
          <span className="rounded-full bg-[#e3ece4] px-3 py-1 text-sm font-bold text-[#175242]">{sessions?.length ?? 0} حصة</span>
        </div>
        {(sessions ?? []).length === 0 ? <div className="rounded-2xl border border-dashed border-[#d8c9a7] bg-[#fffdf7] p-8 text-center text-sm text-gray-500">لا توجد حصص مباشرة حتى الآن. أضيفي أول حصة من النموذج أعلاه.</div> :
          <div className="grid gap-3 md:grid-cols-2">
            {(sessions ?? []).map((session) => (
              <article key={session.id} className="rounded-2xl border border-[#e5dcc8] bg-[#fffdf7] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="mb-1 text-lg font-bold">{session.title}</h3>
                  <span className={session.published ? "rounded-full bg-[#e3ece4] px-3 py-1 text-xs font-bold text-[#175242]" : "rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-600"}>{session.published ? "منشورة" : "غير منشورة"}</span>
                </div>
                <p className="mb-1 text-sm text-gray-600">{new Date(session.starts_at).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}</p>
                <p className="mb-3 text-xs text-gray-500">المدة: {session.duration_minutes} دقيقة</p>
                <Link href={`/live/${session.id}`} className="inline-flex rounded-lg bg-[#175242] px-4 py-2 text-sm font-bold text-white hover:bg-[#0a2a21]">فتح غرفة الحصة</Link>
              </article>
            ))}
          </div>}
      </section>

      <section id="recorded" className={cardClass}>
        <div className="mb-6 flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#f1ead6] text-xl">▶️</span>
          <div>
            <h2 className="mb-1 text-2xl font-bold">إضافة درس مسجل من YouTube</h2>
            <p className="mb-0 text-sm text-gray-500">أضيفي الفيديو، ثم حددي قائمة التشغيل أو الباقة التي يمكنها مشاهدته.</p>
          </div>
        </div>
        <div className="mb-5 rounded-xl bg-[#fffdf7] p-3">
          <YoutubeImportButton />
        </div>
        <form action={saveVideoAction} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <label className={labelClass}>عنوان الدرس
              <input name="title" required placeholder="عنوان الدرس" className={inputClass} />
            </label>
            <label className={labelClass}>رابط فيديو YouTube
              <input name="youtube_url" type="url" required placeholder="https://www.youtube.com/watch?v=..." className={inputClass} />
            </label>
            <label className={labelClass}>رابط صورة الدرس <span className="font-normal text-gray-500">(اختياري)</span>
              <input name="thumbnail_url" type="url" placeholder="https://..." className={inputClass} />
            </label>
          </div>
          <label className={labelClass}>وصف الدرس <span className="font-normal text-gray-500">(اختياري)</span>
            <textarea name="description" rows={2} placeholder="وصف مختصر للدرس..." className={inputClass} />
          </label>
          <fieldset className="space-y-3">
            <legend className="font-bold text-[#173d31]">قائمة التشغيل التي ينتمي إليها الدرس</legend>
            {recordedPackages.length === 0 ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">لا توجد باقات دروس مسجلة مفعّلة حاليًا.</p> :
              <div className="grid gap-2 sm:grid-cols-2">
                {recordedPackages.map((p) => (
                  <label key={p.id} className={checkClass}>
                    <input type="checkbox" name="package_ids" value={p.id} className="mt-1 h-4 w-4 accent-[#175242]" />
                    <span>{p.name}</span>
                  </label>
                ))}
              </div>}
          </fieldset>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee5d4] pt-4">
            <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" name="published" className="h-4 w-4 accent-[#175242]" />نشر الدرس للطلاب فورًا</label>
            <button className="rounded-xl bg-[#175242] px-7 py-3 font-bold text-white hover:bg-[#0a2a21]">حفظ الدرس</button>
          </div>
        </form>
      </section>

      <section className={cardClass}>
        <details>
          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#f5f8f4] p-5 transition hover:bg-[#edf4ed]">
            <div>
              <p className="mb-1 text-xs font-bold tracking-wide text-[#9a7944]">مكتبة المحتوى</p>
              <h2 className="mb-1 text-xl font-extrabold text-[#173d31]">الدروس المسجلة وتعديلها</h2>
              <p className="mb-0 text-sm text-gray-500">ابحثي عن الدرس من القائمة وافتحيه عند الحاجة لتعديل بياناته أو باقاته أو حذفه.</p>
            </div>
            <span className="rounded-xl border border-[#d7e4d8] bg-white px-4 py-2 text-sm font-extrabold text-[#175242]">{videos?.length ?? 0} درس · عرض المكتبة</span>
          </summary>
          <div className="mt-5">
        {(videos ?? []).length === 0 ? <div className="rounded-2xl border border-dashed border-[#d8c9a7] bg-[#fffdf7] p-8 text-center text-sm text-gray-500">لا توجد دروس مسجلة حتى الآن.</div> :
          <div className="space-y-4">
            {(videos ?? []).map((video) => {
              const selectedPackageIds = (videoPackages ?? []).filter((vp) => vp.video_id === video.id).map((vp) => vp.package_id);
              return (
                <details key={video.id} className="group rounded-2xl border border-[#e5dcc8] bg-[#fffdf7] p-4">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
                    <span className="font-bold text-[#173d31]">{video.title}</span>
                    <span className="text-xs text-gray-500">{video.published ? "منشور للطلاب" : "غير منشور"} · اضغطي للتعديل</span>
                  </summary>
                  <div className="mt-5 border-t border-[#eee5d4] pt-4">
                    <form action={updateVideoAction} className="space-y-4">
                      <input type="hidden" name="id" value={video.id} />
                      <div className="grid gap-4 md:grid-cols-2">
                        <label className={labelClass}>عنوان الدرس
                          <input name="title" required defaultValue={video.title} className={inputClass} />
                        </label>
                        <label className={labelClass}>رابط يوتيوب
                          <input name="youtube_url" type="url" required defaultValue={`https://www.youtube.com/watch?v=${video.provider_video_id}`} className={inputClass} />
                        </label>
                        <label className={labelClass}>رابط الصورة
                          <input name="thumbnail_url" type="url" defaultValue={video.thumbnail_url ?? ""} className={inputClass} />
                        </label>
                      </div>
                      <label className={labelClass}>وصف الدرس
                        <textarea name="description" rows={2} defaultValue={video.description ?? ""} className={inputClass} />
                      </label>
                      <fieldset className="space-y-2">
                        <legend className="font-bold text-[#173d31]">الباقات المسموح لها</legend>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {recordedPackages.map((p) => (
                            <label key={p.id} className={checkClass}>
                              <input type="checkbox" name="package_ids" value={p.id} defaultChecked={selectedPackageIds.includes(p.id)} className="mt-1 h-4 w-4 accent-[#175242]" />
                              <span>{p.name}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee5d4] pt-4">
                        <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" name="published" defaultChecked={video.published} className="h-4 w-4 accent-[#175242]" />نشر الدرس للطلاب</label>
                        <button className="rounded-xl bg-[#175242] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#0a2a21]">حفظ التعديلات</button>
                      </div>
                    </form>
                    <form action={deleteVideoAction} className="mt-3">
                      <input type="hidden" name="id" value={video.id} />
                      <button className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">حذف الدرس</button>
                    </form>
                  </div>
                </details>
              );
            })}
          </div>}
          </div>
        </details>
      </section>
    </main>
  );
}
