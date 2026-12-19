import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { LoginForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "تسجيل الدخول", robots: { index: false, follow: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <PageHero title="تسجيل الدخول" lead="ادخل إلى حسابك لمتابعة اشتراكك وحصصك." />
      <section className="section">
        <div className="container narrow">
          <LoginForm next={next} />
          <p className="muted" style={{ marginTop: "1rem" }}>
            <Link href="/forgot-password" style={{ color: "var(--green-800)", fontWeight: 600 }}>نسيت كلمة المرور؟</Link>
          </p>
          <p className="muted" style={{ marginTop: ".5rem" }}>
            ليس لديك حساب؟ <Link href="/signup" style={{ color: "var(--green-800)", fontWeight: 600 }}>أنشئ حساباً</Link>
          </p>
        </div>
      </section>
    </>
  );
}
