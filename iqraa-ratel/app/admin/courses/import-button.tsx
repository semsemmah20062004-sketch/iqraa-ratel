"use client";

import { useFormStatus } from "react-dom";

export default function ImportButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-xl bg-green-700 px-5 py-3 font-bold text-white disabled:cursor-wait disabled:opacity-60"
    >
      {pending ? "جارٍ جلب القوائم وربط الفيديوهات... اتركي الصفحة مفتوحة" : "جلب وإنشاء كل كورسات القناة"}
    </button>
  );
}
