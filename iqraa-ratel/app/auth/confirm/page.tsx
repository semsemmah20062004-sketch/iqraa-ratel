import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { confirmEmailLinkAction } from "@/lib/auth-actions";

export const metadata: Metadata = { title: "تأكيد رابط البريد", robots: { index: false, follow: false } };

/**
 * صفحة وسيطة لتأكيد روابط البريد (استعادة كلمة المرور / تأكيد الحساب).
 * السبب: بعض خدمات البريد تفتح الروابط تلقائياً لفحصها، فيُستهلك رمز
 * الاستخدام الواحد قبل أن يضغط المستخدم، فتظهر رسالة otp_expired.
 * هنا لا يُستهلك الرمز إلا بضغطة زر صريحة.
 */
export default async function ConfirmEmailLinkPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; next?: string }>;
}) {
  const { token_hash, type, next } = await searchParams;
  const tokenHash = typeof token_hash === "string" ? token_hash.trim() : "";
  const otpType = typeof type === "string" && type ? type : "recovery";
  const nextPath = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/reset-password";

  return <>
    <PageHero title="تأكيد الرابط" lead="خطوة واحدة لإكمال العملية بأمان." />
    <section className="section"><div className="container narrow">
      {tokenHash ? (
        <form action={confirmEmailLinkAction} className="form framed">
          <input type="hidden" name="token_hash" value={tokenHash} />
          <input type="hidden" name="type" value={otpType} />
          <input type="hidden" name="next" value={nextPath} />
          <p className="muted">
            نطلب منك ضغط الزر بدل فتح الرابط مباشرة حتى لا يفقد صلاحيته إذا فتحه بريدك تلقائياً.
          </p>
          <button className="btn btn-green">متابعة</button>
        </form>
      ) : (
        <div className="framed">
          <p className="form-error">الرابط غير مكتمل أو منتهي الصلاحية.</p>
          <Link className="btn btn-green" href="/forgot-password">طلب رابط جديد</Link>
        </div>
      )}
    </div></section>
  </>;
}
