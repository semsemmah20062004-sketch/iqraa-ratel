import Link from "next/link";
import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

const tile = "group rounded-3xl border border-[#e5dcc8] bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-[#b8955a] hover:shadow-lg";
export default async function AdminLessonsHome() {
  const { supabase } = await requireAdmin();
  const [{ count: sessionsCount }, { count: videosCount }, { count: packagesCount }] = await Promise.all([
    supabase.from("live_sessions").select("id", { count: "exact", head: true })
      .eq("status", "scheduled").gte("starts_at", new Date().toISOString()),
    supabase.from("videos").select("id", { count: "exact", head: true }),
    supabase.from("packages").select("id", { count: "exact", head: true }).eq("active", true),
  ]);
  return (
    <main dir="rtl" className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <header className="rounded-3xl bg-[#0a2a21] p-7 text-white sm:p-10">
        <p className="mb-2 text-sm font-semibold text-[#e3c995]">مساحة المعلمة</p>
        <h1 className="mb-3 text-3xl font-bold sm:text-4xl">إدارة الدروس</h1>
        <p className="mb-0 max-w-2xl text-sm leading-7 text-white/80">اختر القسم الذي تريد العمل عليه. كل مهمة لها صفحة مستقلة وخطوات واضحة.</p>
        <div className="mt-7 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl bg-white/10 p-3"><strong className="block text-2xl text-[#e3c995]">{sessionsCount ?? 0}</strong><span className="text-xs text-white/80">حصة قادمة</span></div>
          <div className="rounded-2xl bg-white/10 p-3"><strong className="block text-2xl text-[#e3c995]">{videosCount ?? 0}</strong><span className="text-xs text-white/80">درس مسجل</span></div>
          <div className="rounded-2xl bg-white/10 p-3"><strong className="block text-2xl text-[#e3c995]">{packagesCount ?? 0}</strong><span className="text-xs text-white/80">باقة متاحة</span></div>
        </div>
      </header>
      <section className="grid gap-5 md:grid-cols-2">
        <Link href="/admin/lessons/live" className={tile}>
          <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-[#e6f0e8] text-2xl">🎥</span>
          <h2 className="mb-2 text-xl font-bold text-[#173d31]">الحصص المباشرة</h2>
          <p className="mb-5 text-sm leading-7 text-gray-600">عرض المواعيد، متابعة حالة الحصص، وفتح غرفة الصوت والصورة.</p>
          <span className="font-bold text-[#175242]">فتح قسم الحصص ←</span>
        </Link>
        <Link href="/admin/lessons/recorded" className={tile}>
          <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-[#f5efdf] text-2xl">▶️</span>
          <h2 className="mb-2 text-xl font-bold text-[#173d31]">الدروس المسجلة</h2>
          <p className="mb-5 text-sm leading-7 text-gray-600">إضافة فيديوهات يوتيوب، تعديل الدروس، اختيار الباقات، والبحث عن درس.</p>
          <span className="font-bold text-[#175242]">فتح قسم الدروس ←</span>
        </Link>
      </section>
      <p className="rounded-2xl border border-[#e5dcc8] bg-[#fffdf7] p-4 text-sm leading-7 text-[#53645b]">ملاحظة: لن تحتاجي إلى التعامل مع روابط اجتماعات خارجية. غرفة الحصة تُفتح من داخل المنصة.</p>
    </main>
  );
}
