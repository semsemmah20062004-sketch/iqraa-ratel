import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { logoutAction } from "@/lib/auth-actions";

export const dynamic = "force-dynamic";

const cards = [
  { href: "/admin/payments", title: "مراجعة المدفوعات", description: "راجع إثباتات التحويل وفعّلي الاشتراكات.", icon: "💳" },
  { href: "/admin/students", title: "الطلاب والاشتراكات", description: "تابعي حسابات الطلاب وحالة كل اشتراك.", icon: "👩‍🎓" },
  { href: "/admin/packages", title: "الباقات والأسعار", description: "إدارة الباقات المتاحة للطلاب.", icon: "🏷️" },
  { href: "/admin/lessons/live", title: "الحصص المباشرة", description: "إنشاء المواعيد وفتح غرف الحصص.", icon: "🎥" },
  { href: "/admin/lessons/recorded", title: "الدروس المسجلة", description: "إدارة فيديوهات التلاوة والتجويد.", icon: "▶️" },
  { href: "/admin/courses", title: "كورسات التجويد", description: "إدارة الكورسات والأسعار والدروس.", icon: "📚" },
  { href: "/admin/messages", title: "رسائل التواصل", description: "قراءة رسائل الزوار الواردة من صفحة التواصل.", icon: "✉️" },
  { href: "/admin/settings", title: "إعدادات المنصة", description: "تحديث بيانات إنستاباي وواتساب.", icon: "⚙️" },
];

export default async function Admin() {
  const { supabase, profile } = await requireAdmin();
  const [students, pending, courses, sessions, messages] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("payments").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("courses").select("id", { count: "exact", head: true }).eq("published", true).eq("price_approved", true),
    supabase.from("live_sessions").select("id", { count: "exact", head: true })
      .eq("status", "scheduled").gte("starts_at", new Date().toISOString()),
    supabase.from("contact_messages").select("id", { count: "exact", head: true }),
  ]);

  const stats = [
    { label: "الطلاب", value: students.count ?? 0 },
    { label: "مدفوعات تنتظر المراجعة", value: pending.count ?? 0 },
    { label: "الكورسات المنشورة", value: courses.count ?? 0 },
    { label: "الحصص القادمة", value: sessions.count ?? 0 },
    { label: "رسائل التواصل", value: messages.count ?? 0 },
  ];

  return (
    <main dir="rtl" className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <header className="rounded-3xl bg-[#0a2a21] p-7 text-white sm:p-10">
        <p className="mb-2 text-sm font-semibold text-[#e3c995]">اقرأ ورتّل · مساحة المعلمة</p>
        <h1 className="mb-2 text-3xl font-bold sm:text-4xl">أهلاً {profile.full_name || "بك"}</h1>
        <p className="mb-0 text-sm leading-7 text-white/80">كل أدوات إدارة المنصة في مكان واحد. اختر القسم الذي تريد العمل عليه.</p>
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {stats.map((stat) => <div key={stat.label} className="rounded-2xl bg-white/10 p-4"><strong className="block text-2xl text-[#e3c995]">{stat.value}</strong><span className="text-xs text-white/80">{stat.label}</span></div>)}
        </div>
      </header>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="mb-1 text-2xl font-bold text-[#173d31]">إدارة المنصة</h2><p className="mb-0 text-sm text-gray-500">اضغط على القسم المطلوب لفتحه مباشرة.</p></div>
          <form action={logoutAction}><button className="rounded-xl border border-[#d8c9a7] px-4 py-2 text-sm font-semibold text-[#173d31]">تسجيل الخروج</button></form>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => <Link key={card.href} href={card.href} className="group rounded-2xl border border-[#e5dcc8] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#b8955a] hover:shadow-md"><span className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-[#f4f0e5] text-2xl">{card.icon}</span><h3 className="mb-2 text-lg font-bold text-[#173d31]">{card.title}</h3><p className="mb-0 text-sm leading-6 text-gray-600">{card.description}</p><span className="mt-4 inline-block text-sm font-bold text-[#175242]">فتح القسم ←</span></Link>)}
        </div>
      </section>
    </main>
  );
}
