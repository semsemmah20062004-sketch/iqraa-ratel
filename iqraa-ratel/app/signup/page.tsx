import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { SignUpForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "إنشاء حساب", robots: { index: false, follow: false } };

export default function SignUp() {
  return (
    <>
      <PageHero title="إنشاء حساب" lead="سجّل بياناتك لتختار باقتك وتتابع حصصك." />
      <section className="section">
        <div className="container narrow">
          <SignUpForm />
          <p className="muted" style={{ marginTop: "1rem" }}>
            لديك حساب؟ <Link href="/login" style={{ color: "var(--green-800)", fontWeight: 600 }}>سجّل الدخول</Link>
          </p>
        </div>
      </section>
    </>
  );
}
