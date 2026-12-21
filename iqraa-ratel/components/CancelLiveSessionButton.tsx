"use client";

import { cancelLiveSessionAction } from "@/lib/admin-actions";

export default function CancelLiveSessionButton({ sessionId }: { sessionId: string }) {
  return (
    <form action={cancelLiveSessionAction} onSubmit={(event) => {
      if (!window.confirm("هل أنتِ متأكدة من إلغاء هذه الحصة؟ لن يتمكن الطلاب من دخولها، وسيظل سجلها محفوظًا.")) {
        event.preventDefault();
      }
    }}>
      <input type="hidden" name="id" value={sessionId} />
      <button type="submit" className="inline-flex rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-bold text-red-800 hover:bg-red-100">إلغاء الحصة</button>
    </form>
  );
}
