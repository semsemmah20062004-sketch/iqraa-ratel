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
      <LiveSessionForm students={students ?? []} packages={packages ?? []}/>

    </main>
  );
}
