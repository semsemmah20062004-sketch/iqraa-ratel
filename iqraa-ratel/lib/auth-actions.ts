"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SITE } from "@/lib/site";

export type FormState = { error?: string; info?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function safeNext(v: FormDataEntryValue | null): string {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/dashboard";
}

export async function signUpAction(_: FormState, fd: FormData): Promise<FormState> {
  const fullName = String(fd.get("full_name") ?? "").trim();
  const phone = String(fd.get("phone") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");

  if (fullName.length < 3) return { error: "اكتب اسمك الكامل (3 أحرف على الأقل)." };
  if (!/^[0-9+\s-]{8,20}$/.test(phone)) return { error: "اكتب رقم هاتف صحيحاً." };
  if (!EMAIL_RE.test(email)) return { error: "اكتب بريداً إلكترونياً صحيحاً." };
  if (password.length < 8) return { error: "كلمة المرور يجب ألا تقل عن 8 أحرف." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, phone } },
  });
  if (error) {
    if (/registered|exists/i.test(error.message)) return { error: "هذا البريد مسجّل من قبل. جرّب تسجيل الدخول." };
    return { error: "تعذّر إنشاء الحساب. حاول مرة أخرى بعد قليل." };
  }
  if (!data.session) {
    return { info: "أرسلنا رابط تأكيد إلى بريدك. افتحه ثم سجّل الدخول." };
  }
  redirect("/dashboard");
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = safeNext(fd.get("next"));

  if (!EMAIL_RE.test(email) || !password) return { error: "اكتب البريد وكلمة المرور." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "البريد أو كلمة المرور غير صحيحة." };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  redirect(profile?.role === "admin" ? "/admin" : next);
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function requestPasswordResetAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "اكتب بريدًا إلكترونيًا صحيحًا." };

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${SITE.url}/auth/callback?next=/reset-password`,
    });

    if (error) {
      // Supabase returns 429 when its configured email-send quota is reached.
      // Keep the response useful without exposing provider internals.
      const authError = error as { status?: number; code?: string; message?: string };
      if (authError.status === 429 || authError.code === "over_email_send_rate_limit") {
        return { error: "تم طلب إرسال روابط استعادة كثيرة خلال فترة قصيرة. انتظر قليلًا، ثم حاول مرة واحدة فقط، وافحص الوارد والرسائل غير المرغوب فيها." };
      }
      return { error: "تعذّر إرسال رابط الاستعادة حاليًا. تأكد من صحة البريد وحاول لاحقًا." };
    }

    return { info: "إذا كان البريد مسجّلًا، فسيصلك رابط لاستعادة كلمة المرور. افحص صندوق الوارد والرسائل غير المرغوب فيها." };
  } catch {
    return { error: "حدثت مشكلة مؤقتة أثناء الاتصال بخدمة البريد. حاول مرة أخرى بعد قليل." };
  }
}

export async function updatePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm_password") ?? "");
  if (password.length < 8) return { error: "كلمة المرور يجب ألا تقل عن 8 أحرف." };
  if (password !== confirm) return { error: "كلمتا المرور غير متطابقتين." };

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) return { error: "رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "تعذّر تحديث كلمة المرور. اطلب رابط استعادة جديدًا وحاول مرة أخرى." };
  redirect("/dashboard?password=updated");
}
