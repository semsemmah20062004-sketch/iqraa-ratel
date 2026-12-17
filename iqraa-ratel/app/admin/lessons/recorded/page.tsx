import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { saveVideoAction } from "@/lib/admin-actions";
import { updateVideoAction, deleteVideoAction } from "@/lib/video-actions";
import YoutubeImportButton from "@/components/YoutubeImportButton";

export const dynamic = "force-dynamic";
const input = "w-full min-w-0 rounded-xl border border-[#d8c9a7] bg-white px-4 py-3 text-sm text-[#17251f] outline-none focus:border-[#175242] focus:ring-2 focus:ring-[#175242]/15";
const label = "grid gap-2 text-sm font-bold text-[#173d31]";
const check = "flex cursor-pointer items-start gap-3 rounded-xl border border-[#e5dcc8] bg-[#fffdf7] p-3 text-sm";
export default async function RecordedLessonsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 100);
  const [{ data: packages }, videoResult] = await Promise.all([
    supabase.from("packages").select("id,name,category").eq("active", true).in("category", ["course", "tajweed_recorded"]).order("sort_order"),
    q ? supabase.from("videos").select("*").ilike("title", `%${q}%`).order("created_at", { ascending: false }).limit(50) : supabase.from("videos").select("*").order("created_at", { ascending: false }).limit(30),
  ]);
  const videos = videoResult.data ?? [];
  const ids = videos.map(v => v.id);
  const { data: links } = ids.length ? await supabase.from("video_packages").select("video_id,package_id").in("video_id", ids) : { data: [] };
  return (
    <main dir="rtl" className="mx-auto w-full max-w-6xl space-y-7 px-4 py-8 sm:px-6">
      <div><Link href="/admin/lessons" className="mb-3 inline-block text-sm font-semibold text-[#175242]">← إدارة الدروس</Link><h1 className="mb-2 text-3xl font-bold text-[#173d31]">الدروس المسجلة</h1><p className="mb-0 text-sm text-gray-500">أضيفي فيديو جديدًا أو ابحثي عن درس لتعديله. نعرض أحدث 30 درسًا افتراضيًا لتسهيل الصفحة.</p></div>
      <section className="rounded-3xl border border-[#e5dcc8] bg-white p-5 shadow-sm sm:p-7"><h2 className="mb-4 text-xl font-bold text-[#173d31]">إضافة درس مسجل</h2><div className="mb-5 rounded-xl bg-[#fffdf7] p-3"><YoutubeImportButton/></div>
        <form action={saveVideoAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><label className={label}>عنوان الدرس<input name="title" required placeholder="عنوان الدرس" className={input}/></label><label className={label}>رابط فيديو YouTube<input name="youtube_url" type="url" required placeholder="https://www.youtube.com/watch?v=..." className={input}/></label><label className={label}>رابط صورة الدرس (اختياري)<input name="thumbnail_url" type="url" placeholder="https://..." className={input}/></label></div>
          <label className={label}>وصف الدرس (اختياري)<textarea name="description" rows={2} className={input}/></label>
          <fieldset className="space-y-2"><legend className="font-bold text-[#173d31]">اختاري الباقة التي يظهر فيها الدرس</legend><div className="grid gap-2 sm:grid-cols-2">{(packages ?? []).map(p=><label key={p.id} className={check}><input type="checkbox" name="package_ids" value={p.id} className="mt-1 h-4 w-4 accent-[#175242]"/>{p.name}</label>)}</div></fieldset>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee5d4] pt-4"><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" className="h-4 w-4 accent-[#175242]"/>نشر الدرس للطلاب فورًا</label><button className="rounded-xl bg-[#175242] px-7 py-3 font-bold text-white">حفظ الدرس</button></div>
        </form>
      </section>
      <section className="space-y-4"><div><h2 className="mb-2 text-xl font-bold text-[#173d31]">الدروس الحالية</h2><form className="flex gap-2"><input name="q" defaultValue={q} placeholder="اكتبي اسم الدرس للبحث..." className={input}/><button className="shrink-0 rounded-xl border border-[#175242] px-5 font-bold text-[#175242]">بحث</button>{q && <Link href="/admin/lessons/recorded" className="self-center text-sm text-gray-500">مسح</Link>}</form></div>
      {videos.length === 0 ? <div className="rounded-2xl border border-dashed border-[#d8c9a7] bg-white p-8 text-center text-sm text-gray-500">لا توجد نتائج. جرّبي كلمة بحث أخرى.</div> : videos.map(video=>{const selected=(links ?? []).filter(x=>x.video_id===video.id).map(x=>x.package_id);return <details key={video.id} className="rounded-2xl border border-[#e5dcc8] bg-white p-4"><summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3"><strong className="text-[#173d31]">{video.title}</strong><span className="text-xs text-gray-500">{video.published ? "منشور للطلاب" : "مسودة"} · اضغطي للتعديل</span></summary><div className="mt-4 border-t border-[#eee5d4] pt-4"><form action={updateVideoAction} className="space-y-4"><input type="hidden" name="id" value={video.id}/><div className="grid gap-4 sm:grid-cols-2"><label className={label}>عنوان الدرس<input name="title" required defaultValue={video.title} className={input}/></label><label className={label}>رابط يوتيوب<input name="youtube_url" type="url" required defaultValue={`https://www.youtube.com/watch?v=${video.provider_video_id}`} className={input}/></label><label className={label}>رابط الصورة<input name="thumbnail_url" type="url" defaultValue={video.thumbnail_url ?? ""} className={input}/></label></div><label className={label}>وصف الدرس<textarea name="description" rows={2} defaultValue={video.description ?? ""} className={input}/></label><fieldset className="space-y-2"><legend className="font-bold text-[#173d31]">الباقات المسموح لها</legend><div className="grid gap-2 sm:grid-cols-2">{(packages ?? []).map(p=><label key={p.id} className={check}><input type="checkbox" name="package_ids" value={p.id} defaultChecked={selected.includes(p.id)} className="mt-1 h-4 w-4 accent-[#175242]"/>{p.name}</label>)}</div></fieldset><div className="flex flex-wrap items-center justify-between gap-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={video.published} className="h-4 w-4 accent-[#175242]"/>نشر الدرس</label><button className="rounded-xl bg-[#175242] px-6 py-2.5 text-sm font-bold text-white">حفظ التعديلات</button></div></form><form action={deleteVideoAction} className="mt-3"><input type="hidden" name="id" value={video.id}/><button className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700">حذف الدرس</button></form></div></details>})}
      </section>
    </main>
  );
}
