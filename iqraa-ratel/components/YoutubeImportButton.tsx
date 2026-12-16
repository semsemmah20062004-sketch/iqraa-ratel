"use client";

import { useState } from "react";

export default function YoutubeImportButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function runImport() {
    setBusy(true);
    setMessage("جارٍ تجهيز الاستيراد...");
    let pageToken: string | null = null;
    let scanned = 0;
    let inserted = 0;
    let updated = 0;

    try {
      do {
        const response: Response = await globalThis.fetch("/api/admin/youtube-import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(pageToken ? { pageToken } : {}),
        });
        const data: { error?: string; scanned?: number; inserted?: number; updated?: number; nextPageToken?: string | null } = await response.json();
        if (!response.ok) throw new Error(data.error || "فشل الاستيراد.");

        scanned += Number(data.scanned || 0);
        inserted += Number(data.inserted || 0);
        updated += Number(data.updated || 0);
        pageToken = data.nextPageToken || null;

        setMessage(
          `تمت مراجعة ${scanned} فيديو حتى الآن... (جديد: ${inserted}، تم تحديثه: ${updated})`
        );
      } while (pageToken);

      setMessage(
        `اكتمل الاستيراد: تمت مراجعة ${scanned} فيديو. الجديد: ${inserted} مسودة، والمحدّث: ${updated}.`
      );
    } catch (error) {
      setMessage(
        `${error instanceof Error ? error.message : "حدث خطأ غير متوقع."} تمت مراجعة ${scanned} فيديو قبل التوقف. يمكنك إعادة المحاولة؛ الاستيراد يمنع تكرار الفيديوهات.`
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-green-950">استيراد فيديوهات قناة يوتيوب</h2>
          <p className="mt-1 text-sm text-green-900">يجلب الفيديوهات العامة من القناة ويمنع تكرارها.</p>
        </div>
        <button type="button" onClick={runImport} disabled={busy}
          className="rounded-xl bg-green-700 px-5 py-3 font-bold text-white disabled:opacity-60">
          {busy ? "جارٍ الاستيراد..." : "استيراد الفيديوهات"}
        </button>
      </div>
      <p className="mt-3 text-xs leading-6 text-green-900">
        الفيديوهات الجديدة تُحفظ كمسودات غير منشورة ولا تُربط بأي باقة تلقائيًا. راجعي كل فيديو،
        اختاري الباقة المناسبة، ثم انشريه من قسم الدروس المسجلة.
      </p>
      {message && <p role="status" aria-live="polite" className="mt-3 rounded-lg bg-white p-3 text-sm">{message}</p>}
    </div>
  );
}
