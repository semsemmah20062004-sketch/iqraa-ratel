"use server";

import { requireAdmin } from "@/lib/admin";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { buildRecoveryLink, type ResetLinkState } from "@/lib/reset-link";
import { isUuid } from "@/lib/validation";
import { SITE } from "@/lib/site";

/**
 * إنشاء رابط استعادة كلمة مرور لطالب واحد من لوحة الإدارة.
 *
 * لماذا Admin API وليس resetPasswordForEmail: إرسال البريد معطّل على الخطة
 * المجانية (مرسل gmail.com ترفضه قواعد DMARC في جوجل)، فلا يصل شيء للطالب.
 * هنا يُنشأ الرابط ويُعرض للمعلمة لتُرسله بنفسها.
 *
 * الرابط لا يُسجَّل في أي سجل، والمفتاح الذي ينشئه (service role) لا يغادر السيرفر.
 */
export async function createPasswordResetLinkAction(
  _prev: ResetLinkState,
  fd: FormData
): Promise<ResetLinkState> {
  // حماية الصفحة نفسها (notFound لغير المعلمة) قبل أي عمل.
  const { supabase } = await requireAdmin();

  const studentId = String(fd.get("student_id") ?? "").trim();
  if (!isUuid(studentId)) {
    return { error: "تعذّر إنشاء الرابط: رقم الطالب غير صالح. حدّث الصفحة وحاول مرة أخرى." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role, email")
    .eq("id", studentId)
    .maybeSingle();

  if (profileError) {
    return { error: "تعذّر قراءة بيانات الطالب. حاول مرة أخرى بعد قليل." };
  }
  if (!profile || profile.role !== "student") {
    return { error: "هذا الحساب ليس حساب طالب، فلا يُنشأ له رابط استعادة." };
  }

  const email = String(profile.email ?? "").trim().toLowerCase();
  if (!email) {
    return { error: "لا يوجد بريد مسجّل لهذا الطالب. أضف البريد أولًا ثم أعد المحاولة." };
  }

  const admin = createServiceRoleClient();
  if (!admin) {
    // لا نطبع أي بيانات حساب، فقط سبب الإعداد الناقص.
    console.error("createPasswordResetLinkAction: SUPABASE_SERVICE_ROLE_KEY is not set");
    return { error: "إعداد الخادم غير مكتمل لإنشاء الروابط. راجع إعدادات الاستضافة." };
  }

  const { data, error } = await admin.auth.admin.generateLink({
    type: "recovery",
    email,
    options: { redirectTo: `${SITE.url}/auth/confirm?next=/reset-password` },
  });

  if (error) {
    const status = (error as { status?: number }).status;
    // نسجّل الحالة والرمز فقط. الرابط نفسه لا يُسجَّل أبدًا.
    console.error("createPasswordResetLinkAction failed:", status ?? "", error.code ?? error.name);

    if (status === 429) {
      return { error: "تم إنشاء روابط كثيرة خلال وقت قصير. انتظر دقيقة ثم حاول مرة أخرى." };
    }
    if (status === 404 || /not found/i.test(error.message)) {
      return { error: "لا يوجد حساب بهذا البريد في نظام الدخول. راجع البريد المسجّل للطالب." };
    }
    return { error: "تعذّر إنشاء رابط الاستعادة الآن. حاول مرة أخرى بعد قليل." };
  }

  const tokenHash = data?.properties?.hashed_token;
  if (!tokenHash) {
    console.error("createPasswordResetLinkAction: response had no hashed_token");
    return { error: "تعذّر إنشاء رابط الاستعادة الآن. حاول مرة أخرى بعد قليل." };
  }

  return { link: buildRecoveryLink(SITE.url, tokenHash), email };
}
