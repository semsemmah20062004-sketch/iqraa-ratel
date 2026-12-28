/**
 * بناء رابط استعادة كلمة المرور من رمز Supabase (hashed_token).
 *
 * الغرض: لوحة الإدارة تُنشئ الرابط بنفسها عبر Admin API وتُعطيه للمعلمة لتُرسله
 * للطالب، بدل الاعتماد على بريد لا يصل. الرابط يشير إلى صفحة /auth/confirm
 * الموجودة، وهي لا تستهلك الرمز إلا بضغطة صريحة على «متابعة»، حتى لا يفقده
 * الطالب إذا فتحه بريده أو برنامج حماية تلقائياً.
 *
 * الدالة خالصة (بلا شبكة ولا بيئة) لتكون قابلة للاختبار مباشرة.
 */

const RECOVERY_NEXT = "/reset-password";

/** الحالة التي يعيدها إجراء إنشاء الرابط إلى الواجهة. */
export type ResetLinkState = {
  link?: string;
  email?: string;
  error?: string;
};

export function buildRecoveryLink(siteUrl: string, tokenHash: string): string {
  const base = String(siteUrl ?? "").trim().replace(/\/+$/, "");
  const token = String(tokenHash ?? "").trim();

  if (!base) throw new Error("siteUrl is required");
  if (!token) throw new Error("tokenHash is required");

  const query = new URLSearchParams({
    token_hash: token,
    type: "recovery",
    next: RECOVERY_NEXT,
  });

  return `${base}/auth/confirm?${query.toString()}`;
}
