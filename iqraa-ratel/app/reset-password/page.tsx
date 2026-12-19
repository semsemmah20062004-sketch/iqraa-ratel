import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { UpdatePasswordForm } from "@/components/AuthForm";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "تعيين كلمة مرور جديدة", robots: { index: false, follow: false } };

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return <>
    <PageHero title="تعيين كلمة مرور جديدة" lead="اختر كلمة مرور قوية لا تقل عن 8 أحرف." />
    <section className="section"><div className="container narrow">
      {user ? <UpdatePasswordForm /> : <div className="framed"><p>يجب فتح رابط الاستعادة الذي وصلك على بريدك الإلكتروني أولًا.</p><Link className="btn btn-green" href="/forgot-password">طلب رابط جديد</Link></div>}
    </div></section>
  </>;
}
