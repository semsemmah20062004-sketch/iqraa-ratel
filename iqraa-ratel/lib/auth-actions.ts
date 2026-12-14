"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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
