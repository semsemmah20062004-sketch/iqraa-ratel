"use client";

import { useActionState, useRef, useState } from "react";
import { createPasswordResetLinkAction } from "@/lib/admin-reset-actions";
import type { ResetLinkState } from "@/lib/reset-link";

const INITIAL: ResetLinkState = {};

type CopyState = "idle" | "copied" | "manual";

/**
 * زر إنشاء رابط استعادة كلمة المرور لطالب واحد.
 * الرابط يُنشأ على السيرفر ويُعرض هنا للنسخ فقط؛ لا يُحفظ ولا يُسجَّل.
 */
export default function AdminResetLinkButton({ studentId }: { studentId: string }) {
  const [state, formAction, pending] = useActionState(createPasswordResetLinkAction, INITIAL);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const inputRef = useRef<HTMLInputElement>(null);

  async function copyLink() {
    const link = state.link ?? "";
    if (!link) return;

    try {
      await navigator.clipboard.writeText(link);
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 3000);
    } catch {
      // بعض المتصفحات تمنع الحافظة بدون HTTPS أو بدون إذن: نحدّد النص للنسخ اليدوي.
      inputRef.current?.focus();
      inputRef.current?.select();
      setCopyState("manual");
    }
  }

  return (
    <div className="reset-link-box">
      <p className="muted reset-link-hint">
        رابط استعادة كلمة المرور يُنشأ هنا ويُرسل للطالب مباشرة، بدل انتظار البريد.
      </p>

      <form action={formAction}>
        <input type="hidden" name="student_id" value={studentId} />
        <button type="submit" className="btn btn-outline btn-sm" disabled={pending}>
          {pending ? "جارٍ إنشاء الرابط…" : "إنشاء رابط استعادة"}
        </button>
      </form>

      {state.error && (
        <p className="form-error" role="alert" style={{ marginTop: ".6rem" }}>
          {state.error}
        </p>
      )}

      {state.link && (
        <div className="reset-link-result" role="status">
          <label className="reset-link-label" htmlFor={`reset-link-${studentId}`}>
            رابط الاستعادة {state.email ? <span dir="ltr">({state.email})</span> : null}
          </label>

          <input
            id={`reset-link-${studentId}`}
            ref={inputRef}
            className="reset-link-input"
            value={state.link}
            readOnly
            dir="ltr"
            spellCheck={false}
            onFocus={(event) => event.currentTarget.select()}
          />

          <div className="reset-link-actions">
            <button type="button" className="btn btn-green btn-sm" onClick={copyLink}>
              {copyState === "copied" ? "تم النسخ ✓" : "نسخ الرابط"}
            </button>
            <span className="muted reset-link-note">
              رابط لمرة واحدة، يُرسل للطالب ليضبط كلمة مروره بنفسه.
            </span>
          </div>

          {copyState === "manual" && (
            <p className="muted reset-link-note" style={{ marginTop: ".4rem" }}>
              النسخ التلقائي غير متاح في هذا المتصفح. النص محدَّد بالكامل للنسخ اليدوي.
            </p>
          )}

          <p className="muted reset-link-note" style={{ marginTop: ".4rem" }}>
            فتح الرابط يستهلكه ويفتح جلسة الطالب، لذلك يُستخدم من جهاز الطالب نفسه.
          </p>
        </div>
      )}
    </div>
  );
}
