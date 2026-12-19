import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { PasswordResetRequestForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "استعادة كلمة المرور", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return <>
    <PageHero title="استعادة كلمة المرور" lead="اكتب البريد الإلكتروني المرتبط بحسابك وسنرسل لك رابطًا لإنشاء كلمة مرور جديدة." />
    <section className="section"><div className="container narrow">
      <PasswordResetRequestForm />
      <p className="muted" style={{ marginTop: "1rem" }}><Link href="/login">العودة إلى تسجيل الدخول</Link></p>
    </div></section>
  </>;
}
