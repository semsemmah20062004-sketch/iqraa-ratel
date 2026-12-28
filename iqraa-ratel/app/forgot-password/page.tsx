import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { PasswordResetRequestForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "استعادة كلمة المرور", robots: { index: false, follow: false } };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const linkProblem = Boolean(error);

  return <>
    <PageHero title="استعادة كلمة المرور" lead="اكتب البريد الإلكتروني المرتبط بحسابك وسنرسل لك رابطًا لإنشاء كلمة مرور جديدة." />
    <section className="section"><div className="container narrow">
      {linkProblem && (
        <div className="framed" role="alert" style={{ marginBottom: "1rem" }}>
          <p className="form-error" style={{ marginTop: 0 }}>رابط الاستعادة منتهي الصلاحية أو استُخدم من قبل.</p>
          <p className="muted" style={{ marginBottom: 0 }}>
            اطلب رابطًا جديدًا من النموذج أدناه، وافتحه من نفس المتصفح الذي طلبته منه، ولا تفتح الرابط أكثر من مرة.
          </p>
        </div>
      )}
      <PasswordResetRequestForm />
      <p className="muted" style={{ marginTop: "1rem" }}>
        لو الرسالة لم تصل، افحص مجلد الرسائل غير المرغوب فيها، وانتظر دقيقة قبل إعادة المحاولة حتى لا يُرفض الطلب بسبب تكرار الإرسال.
      </p>
      <p className="muted" style={{ marginTop: "1rem" }}><Link href="/login">العودة إلى تسجيل الدخول</Link></p>
    </div></section>
  </>;
}
