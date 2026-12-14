import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import PageHero from "@/components/PageHero";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "اشتراكاتي", robots: { index: false, follow: false } };
const STATUS: Record<string, string> = { pending: "بانتظار المراجعة", approved: "تمت الموافقة", rejected: "مرفوض" };

export default async function Subscriptions() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: subs }, { data: pays }] = await Promise.all([
    supabase.from("subscriptions").select("id, active, sessions_total, sessions_used, packages(name)").eq("student_id", user.id).order("created_at", { ascending: false }),
    supabase.from("payments").select("id, status, amount_egp, admin_note, created_at, packages(name)").eq("student_id", user.id).order("created_at", { ascending: false }),
  ]);

  return (
    <>
      <PageHero title="اشتراكاتي" lead="اشتراكاتك وحصصك المتبقية وحالة مدفوعاتك." />
      <section className="section">
        <div className="container grid">
          <h2>الاشتراكات</h2>
          {(subs ?? []).length === 0 && <p className="muted">لا توجد اشتراكات فعّالة. <Link href="/packages" style={{ color: "var(--green-800)", fontWeight: 600 }}>اختر باقة</Link></p>}
          <ul className="price-list">
            {(subs ?? []).map((s) => {
              const pkg = s.packages as unknown as { name: string } | null;
              const left = s.sessions_total == null ? null : Math.max(0, s.sessions_total - s.sessions_used);
              return (
                <li key={s.id} className="framed">
                  <span className="price-name">{pkg?.name}</span>
                  <span>{s.active ? "فعّال" : "متوقف"}</span>
                  {left !== null && <span>المستخدمة: {s.sessions_used} · المتبقية: {left}</span>}
                </li>
              );
            })}
          </ul>
          <h2 style={{ marginTop: "1.5rem" }}>المدفوعات</h2>
          {(pays ?? []).length === 0 && <p className="muted">لا توجد مدفوعات.</p>}
          <ul className="price-list">
            {(pays ?? []).map((p) => {
              const pkg = p.packages as unknown as { name: string } | null;
              return (
                <li key={p.id} className="framed">
                  <span className="price-name">{pkg?.name}</span>
                  <span>{Number(p.amount_egp)} جنيه · {new Date(p.created_at).toLocaleDateString("ar-EG")}</span>
                  <strong>{STATUS[p.status]}</strong>
                  {p.admin_note && <span className="muted">{p.admin_note}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
