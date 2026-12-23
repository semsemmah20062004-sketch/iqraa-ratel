"use client";

import { useActionState } from "react";
import { updateProfileAction } from "@/lib/account-actions";
import type { FormState } from "@/lib/auth-actions";

export default function ProfileForm({ fullName, phone, email }: { fullName: string; phone: string; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfileAction, {});
  return (
    <form action={action} className="form framed">
      <label>الاسم الكامل<input name="full_name" defaultValue={fullName} required maxLength={100} autoComplete="name" /></label>
      <label>رقم الهاتف<input name="phone" defaultValue={phone} required type="tel" dir="ltr" autoComplete="tel" /></label>
      <label>البريد الإلكتروني (لا يتغيّر من هنا)<input value={email} readOnly dir="ltr" /></label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.info && <p className="form-info" role="status">{state.info}</p>}
      <button className="btn btn-green" disabled={pending}>{pending ? "جارٍ الحفظ…" : "حفظ التعديلات"}</button>
    </form>
  );
}
