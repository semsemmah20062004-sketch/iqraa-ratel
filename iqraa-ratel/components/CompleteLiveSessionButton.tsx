"use client";

import { completeLiveSessionAction } from "@/lib/admin-actions";

export default function CompleteLiveSessionButton({ sessionId }: { sessionId: string }) {
  return (
    <form
      action={completeLiveSessionAction}
      onSubmit={(event) => {
        if (!window.confirm("هل تريد تسجيل هذه الحصة كمكتملة؟ سيُغلق باب الدخول إلى غرفتها، ويظل سجلها محفوظًا.")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={sessionId} />
      <button type="submit" className="inline-flex rounded-xl border border-[#d8c9a7] bg-[#f7f2e6] px-5 py-2.5 text-sm font-bold text-[#7a5b1e] hover:bg-[#efe7d3]">
        تسجيلها كمكتملة
      </button>
    </form>
  );
}
