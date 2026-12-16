"use client";

import { useActionState } from "react";
import { sendContactMessageAction, type ContactFormState } from "@/lib/contact-actions";

const initialState: ContactFormState = {};

export default function ContactForm() {
  const [state, action, pending] = useActionState(sendContactMessageAction, initialState);

  return (
    <form action={action} className="form grid" style={{ gap: "1rem" }}>
      <div style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }} aria-hidden="true">
        <label htmlFor="contact-website">اتركي هذا الحقل فارغًا</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="grid" style={{ gap: ".4rem" }}>
        الاسم
        <input name="name" type="text" required minLength={2} maxLength={100} autoComplete="name" />
      </label>
      <label className="grid" style={{ gap: ".4rem" }}>
        رقم الهاتف أو البريد الإلكتروني
        <input name="contact" type="text" required minLength={5} maxLength={120} autoComplete="email" />
      </label>
      <label className="grid" style={{ gap: ".4rem" }}>
        رسالتك
        <textarea name="message" required minLength={10} maxLength={3000} rows={6} />
      </label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      {state.success && <p className="form-info" role="status">{state.success}</p>}
      <button type="submit" className="btn btn-green" disabled={pending}>
        {pending ? "جارٍ إرسال الرسالة..." : "إرسال الرسالة"}
      </button>
    </form>
  );
}
