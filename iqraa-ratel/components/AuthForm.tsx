"use client";

import { useActionState } from "react";
import { signUpAction, loginAction, type FormState } from "@/lib/auth-actions";

const initial: FormState = {};

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUpAction, initial);
  return (
    <form action={action} className="form framed" noValidate>
      <label>الاسم الكامل<input name="full_name" autoComplete="name" required /></label>
      <label>رقم الهاتف<input name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required /></label>
      <label>البريد الإلكتروني<input name="email" type="email" autoComplete="email" dir="ltr" required /></label>
      <label>كلمة المرور (8 أحرف على الأقل)<input name="password" type="password" autoComplete="new-password" minLength={8} dir="ltr" required /></label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.info && <p className="form-info" role="status">{state.info}</p>}
      <button className="btn btn-green" disabled={pending}>{pending ? "جارٍ إنشاء الحساب…" : "إنشاء حساب"}</button>
    </form>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, initial);
  return (
    <form action={action} className="form framed" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <label>البريد الإلكتروني<input name="email" type="email" autoComplete="email" dir="ltr" required /></label>
      <label>كلمة المرور<input name="password" type="password" autoComplete="current-password" dir="ltr" required /></label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <button className="btn btn-green" disabled={pending}>{pending ? "جارٍ الدخول…" : "تسجيل الدخول"}</button>
    </form>
  );
}
