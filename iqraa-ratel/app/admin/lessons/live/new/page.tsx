import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import LiveSessionForm from "@/components/LiveSessionForm";

export const dynamic = "force-dynamic";
const input = "w-full rounded-xl border border-[#d8c9a7] bg-white px-4 py-3 text-sm text-[#17251f] outline-none focus:border-[#175242] focus:ring-2 focus:ring-[#175242]/15";
const label = "grid gap-2 text-sm font-bold text-[#173d31]";
export default async function NewLiveSessionPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { supabase } = await requireAdmin();
  const [{ data: packages }, { data: students }] = await Promise.all([
    supabase.from("packages").select("id,name,category").eq("active", true).in("category", ["recitation_group", "tajweed_live"]).order("sort_order"),
    supabase.from("profiles").select("id,full_name,phone").eq("role", "student").order("full_name"),
  ]);
  return (
    <main dir="rtl" className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div><Link href="/admin/lessons/live" className="mb-3 inline-block text-sm font-semibold text-[#175242]">← الرجوع للحصص المباشرة</Link><h1 className="mb-2 text-3xl font-bold text-[#173d31]">إضافة حصة مباشرة</h1><p className="mb-0 text-sm text-gray-500">املئي البيانات التالية بالترتيب. لا تحتاجين إلى إنشاء رابط اجتماع بنفسك.</p></div>
      <div className="rounded-2xl border border-[#d7e5d8] bg-[#f2f8f2] p-4"><p className="mb-1 font-bold text-[#175242]">غرفة الحصة تُجهّز تلقائيًا</p><p className="mb-0 text-sm leading-7 text-[#456457]">بعد الحفظ ستظهر الحصة في قائمة الحصص، ويمكنك فتح غرفة الصوت والصورة من زر «فتح غرفة الحصة».</p></div>
      {error && <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-7 text-red-800">{error}</div>}
      <LiveSessionForm>
        <label className={label}>1. عنوان الحصة<input name="title" required placeholder="مثال: تجويد سورة الفاتحة" className={input}/></label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>2. تاريخ ووقت الحصة<input name="starts_at" type="datetime-local" required className={input}/><span className="text-xs font-normal text-gray-500">اختاري موعدًا في المستقبل.</span></label>
          <label className={label}>3. مدة الحصة بالدقائق<select name="duration_minutes" defaultValue="30" className={input}><option value="30">30 دقيقة</option><option value="45">45 دقيقة</option><option value="60">60 دقيقة</option><option value="90">90 دقيقة</option></select></label>
        </div>
        <fieldset className="space-y-3"><legend className="text-sm font-bold text-[#173d31]">4. نوع الحصة</legend><label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e5dcc8] p-4"><input type="radio" name="access_type" value="group" defaultChecked className="h-4 w-4 accent-[#175242]"/><span><strong className="block">حصة جماعية</strong><small className="text-gray-500">للطالبات المشتركات في باقات التلاوة الجماعية أو التجويد المباشر.</small></span></label><label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e5dcc8] p-4"><input type="radio" name="access_type" value="individual" className="h-4 w-4 accent-[#175242]"/><span><strong className="block">حصة فردية</strong><small className="text-gray-500">لطالب واحد لديه اشتراك تلاوة فردي فعال.</small></span></label></fieldset>
        <label className={label}>5. وصف الحصة (اختياري)<textarea name="description" rows={3} placeholder="اكتبي موضوع الحصة باختصار..." className={input}/></label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className={label}>الطالب (للحصة الفردية فقط)<select name="student_id" defaultValue="" className={input}><option value="">اختاري الطالب</option>{(students ?? []).map(s=><option key={s.id} value={s.id}>{s.full_name || s.phone || s.id}</option>)}</select></label>
          <fieldset className="space-y-2"><legend className="text-sm font-bold text-[#173d31]">الباقات (للحصة الجماعية)</legend>{(packages ?? []).length ? (packages ?? []).map(p=><label key={p.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#e5dcc8] p-3 text-sm"><input type="checkbox" name="package_ids" value={p.id} className="h-4 w-4 accent-[#175242]"/>{p.name}</label>) : <p className="text-sm text-amber-700">لا توجد باقات جماعية مفعّلة حاليًا.</p>}</fieldset>
        </div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[#fffdf7] p-4 text-sm"><input type="checkbox" name="published" defaultChecked className="mt-1 h-4 w-4 accent-[#175242]"/><span><strong className="block text-[#173d31]">إظهار الحصة للطلاب بعد الحفظ</strong><span className="text-xs text-gray-500">أزيلي العلامة لحفظها كمسودة.</span></span></label>
        <button className="w-full rounded-xl bg-[#175242] px-6 py-4 font-bold text-white hover:bg-[#0a2a21]">حفظ الحصة</button>
      </LiveSessionForm>
    </main>
  );
}
