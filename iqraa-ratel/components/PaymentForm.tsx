"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { createPaymentAction } from "@/lib/payment-actions";

const MAX_SIDE = 1600;

// يعيد ترميز الصورة عبر canvas: يصغّر الحجم ويتأكد أن الملف صورة حقيقية
async function toJpeg(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.85)
  );
}

export default function PaymentForm({ packageId, userId }: { packageId: string; userId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const file = (e.currentTarget.elements.namedItem("proof") as HTMLInputElement).files?.[0];
    if (!file) return setError("اختر صورة إثبات التحويل.");
    if (!file.type.startsWith("image/")) return setError("الملف يجب أن يكون صورة (JPG أو PNG).");
    if (file.size > 15 * 1024 * 1024) return setError("حجم الصورة كبير جداً.");
    setBusy(true);
    try {
      const blob = await toJpeg(file);
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const supabase = createClient();
      const { error: upErr } = await supabase.storage.from("payment-proofs").upload(path, blob, { contentType: "image/jpeg" });
      if (upErr) throw new Error("upload");
      const res = await createPaymentAction(packageId, path);
      if (res?.error) setError(res.error);
    } catch (err) {
      // redirect() داخل الـ action يرمي استثناءً خاصاً بـ Next ويجب تمريره
      if (err instanceof Error && (err.message === "NEXT_REDIRECT" || (err as { digest?: string }).digest?.startsWith("NEXT_REDIRECT"))) throw err;
      setError("تعذّر رفع الصورة. تأكد من أنها صورة صحيحة وحاول مرة أخرى.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="form framed">
      <label>صورة إثبات التحويل<input name="proof" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-green" disabled={busy}>{busy ? "جارٍ الرفع…" : "إرسال إثبات الدفع"}</button>
    </form>
  );
}
