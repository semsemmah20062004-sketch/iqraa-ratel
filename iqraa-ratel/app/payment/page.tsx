import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PageHero from "@/components/PageHero";
import PaymentForm from "@/components/PaymentForm";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export const metadata: Metadata = { title: "الدفع ورفع إثبات التحويل", robots: { index: false, follow: false } };

export default async function Payment({ searchParams }: { searchParams: Promise<{ package?: string }> }) {
  const { package: pid } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/payment?package=${pid ?? ""}`)}`);
  if (!pid || !isUuid(pid)) notFound();

  const { data: pkg } = await supabase.from("packages").select("id, name, price_egp").eq("id", pid).eq("active", true).single();
  if (!pkg) notFound();
  const { data: settings } = await supabase.from("settings").select("key, value").in("key", ["instapay", "instapay_name"]);
  const s = Object.fromEntries((settings ?? []).map((r) => [r.key, r.value]));

  return (
    <>
      <PageHero title="الدفع ورفع إثبات التحويل" lead={`الباقة: ${pkg.name} — ${Number(pkg.price_egp)} جنيه`} />
      <section className="section">
        <div className="container narrow">
          <ol className="check-list" style={{ marginBottom: "1.5rem" }}>
            <li>حوّل مبلغ <strong>{Number(pkg.price_egp)} جنيه</strong> عبر إنستاباي.</li>
            <li>صوّر شاشة التحويل الناجح وارفعها هنا.</li>
            <li>تراجع المعلمة الإثبات، وبعد موافقتها يُفتح اشتراكك.</li>
          </ol>
          {s.instapay ? (
            <div className="framed" style={{ marginBottom: "1.5rem" }}>
              <h3>بيانات التحويل</h3>
              <p>رقم إنستاباي: <strong dir="ltr">{s.instapay}</strong></p>
              {s.instapay_name && <p>باسم: <strong>{s.instapay_name}</strong></p>}
            </div>
          ) : (
            <p className="form-error">بيانات التحويل لم تُضَف بعد. تواصل مع الدعم قبل التحويل.</p>
          )}
          <PaymentForm packageId={pkg.id} userId={user.id} />
          <p style={{ marginTop: "1rem" }}><Link href="/packages" className="muted">العودة إلى الباقات</Link></p>
        </div>
      </section>
    </>
  );
}
