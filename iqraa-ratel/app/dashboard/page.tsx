import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/lib/auth-actions";

export const metadata: Metadata = { title: "لوحة الطالب", robots: { index: false, follow: false } };

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).single();
  if (profile?.role === "admin") redirect("/admin");

  const { data: subs } = await supabase
    .from("subscriptions")
    .select("id, active, sessions_total, sessions_used, packages(name)")
    .eq("student_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <>
      <PageHero title={`أهلاً ${profile?.full_name ?? ""}`} lead="هذه لوحتك: اشتراكاتك وحصصك." />
      <section className="section">
        <div className="container">
          <h2>اشتراكاتي</h2>
          {subs && subs.length > 0 ? (
            <ul className="price-list">
              {subs.map((s) => {
                const pkg = s.packages as unknown as { name: string } | null;
                const left = s.sessions_total == null ? null : s.sessions_total - s.sessions_used;
                return (
                  <li key={s.id} className="framed">
                    <span className="price-name">{pkg?.name}</span>
                    <span>{s.active ? "فعّال" : "متوقف"}</span>
                    {left !== null && <span>المتبقي: {left} من {s.sessions_total}</span>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted">لا توجد اشتراكات فعّالة بعد. اختر باقة لتبدأ.</p>
          )}
          <p style={{ marginTop: "1.5rem", display: "flex", gap: ".8rem", flexWrap: "wrap" }}>
            <Link href="/packages" className="btn btn-gold btn-sm">اشترك في باقة</Link>
            <Link href="/subscriptions" className="btn btn-green btn-sm">اشتراكاتي ومدفوعاتي</Link>
            <Link href="/live" className="btn btn-outline btn-sm">حصصي المباشرة</Link>
          </p>
          <form action={logoutAction} style={{ marginTop: "2rem" }}>
            <button className="btn btn-outline">تسجيل الخروج</button>
          </form>
        </div>
      </section>
    </>
  );
}
