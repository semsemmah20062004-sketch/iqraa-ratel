"use client";

import { restoreLiveSessionAction } from "@/lib/admin-actions";

export default function RestoreLiveSessionButton({ sessionId }: { sessionId: string }) {
  return (
    <form
      action={restoreLiveSessionAction}
      onSubmit={(event) => {
        if (!window.confirm("هل تريد إعادة تفعيل هذه الحصة؟ ستعود ظاهرة حسب إعداد النشر وصلاحيات الاشتراك.")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={sessionId} />
      <button type="submit" className="inline-flex rounded-xl border border-green-200 bg-green-50 px-5 py-2.5 text-sm font-bold text-green-800 hover:bg-green-100">
        إعادة تفعيل الحصة
      </button>
    </form>
  );
}
