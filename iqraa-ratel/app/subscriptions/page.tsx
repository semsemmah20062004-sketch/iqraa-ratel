import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import PageHero from "@/components/PageHero";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "اشتراكاتي", robots: { index: false, follow: false } };
const STATUS: Record<string, string> = { pending: "بانتظار المراجعة", approved: "تمت الموافقة", rejected: "مرفوض" };
const CATEGORY: Record<string, string> = {
  recitation_individual: "تلاوة فردية", recitation_group: "تلاوة جماعية",
  tajweed_recorded: "تجويد مسجّل", tajweed_live: "تجويد مباشر", course: "كورس مسجّل",
};

export default async function Subscriptions() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: subs, error: subsError }, { data: pays, error: paysError }] = await Promise.all([
    supabase.from("subscriptions").select("id,active,sessions_total,sessions_used,created_at,package_id,packages(name,category,price_egp)").eq("student_id", user.id).order("created_at", { ascending: false }),
    supabase.from("payments").select("id,status,amount_egp,admin_note,created_at,package_id,packages(name,category)").eq("student_id", user.id).order("created_at", { ascending: false }),
  ]);
  return <>
    <PageHero title="اشتراكاتي" lead="تفاصيل الباقات التي اشتركتِ فيها وحالة الدفع والحصص المتبقية." />
    <section className="section"><div className="container grid">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2>اشتراكاتي</h2><Link href="/dashboard" className="btn btn-outline btn-sm">العودة لحسابي</Link></div>
      {subsError && <p className="form-error">تعذّر تحميل الاشتراكات. حاولي تحديث الصفحة.</p>}
      {!subsError && (subs ?? []).length === 0 && <p className="muted">لا توجد اشتراكات حتى الآن. <Link href="/packages">تصفّحي الباقات</Link>.</p>}
      <div className="grid grid-2">{(subs ?? []).map((s) => {
        const pkg = s.packages as unknown as { name: string; category: string; price_egp: number } | null;
        const left = s.sessions_total == null ? null : Math.max(0, s.sessions_total - s.sessions_used);
        return <article key={s.id} className="framed">
          <h3>{pkg?.name ?? "اشتراك"}</h3>
          <p className="muted">{CATEGORY[pkg?.category ?? ""] ?? "اشتراك"}</p>
          <p><strong>الحالة:</strong> {s.active ? "فعّال" : "غير فعّال"}</p>
          <p><strong>تاريخ الاشتراك:</strong> {new Date(s.created_at).toLocaleDateString("ar-EG")}</p>
          {pkg && <p><strong>السعر المسجّل:</strong> {Number(pkg.price_egp)} جنيه</p>}
          {left !== null && <p><strong>الحصص:</strong> استُخدم {s.sessions_used} · متبقي {left} من {s.sessions_total}</p>}
          {pkg?.category === "course" && <Link href="/my-courses" className="btn btn-green btn-sm">اذهبي إلى كورساتي</Link>}
        </article>;
      })}</div>
      <h2 style={{ marginTop: "1.5rem" }}>سجل المدفوعات</h2>
      {paysError && <p className="form-error">تعذّر تحميل المدفوعات.</p>}
      {!paysError && (pays ?? []).length === 0 && <p className="muted">لا توجد مدفوعات مسجلة.</p>}
      <div className="grid">{(pays ?? []).map((p) => {
        const pkg = p.packages as unknown as { name: string; category: string } | null;
        return <article key={p.id} className="framed">
          <div className="flex flex-wrap items-center justify-between gap-2"><strong>{pkg?.name ?? "طلب اشتراك"}</strong><strong>{STATUS[p.status] ?? p.status}</strong></div>
          <p className="muted">{CATEGORY[pkg?.category ?? ""] ?? "اشتراك"} · {new Date(p.created_at).toLocaleString("ar-EG")}</p>
          <p>{Number(p.amount_egp)} جنيه</p>
          {p.admin_note && <p className="muted">ملاحظة المعلمة: {p.admin_note}</p>}
        </article>;
      })}</div>
      <p><Link href="/packages" className="btn btn-gold btn-sm">اشتراك جديد</Link></p>
    </div></section>
  </>;
}
