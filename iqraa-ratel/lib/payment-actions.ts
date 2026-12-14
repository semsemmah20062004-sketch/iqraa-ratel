"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createPaymentAction(packageId: string, proofPath: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "سجّل الدخول أولاً." };
  if (!/^[0-9a-f-]{36}$/i.test(packageId)) return { error: "باقة غير صالحة." };
  if (!proofPath.startsWith(`${user.id}/`) || proofPath.includes("..")) return { error: "ملف الإثبات غير صالح." };

  // التحقق من أن الملف رُفع فعلاً داخل مجلد الطالب
  const folder = proofPath.split("/")[0];
  const fileName = proofPath.split("/").slice(1).join("/");
  const { data: files } = await supabase.storage.from("payment-proofs").list(folder, { search: fileName });
  if (!files?.some((f) => f.name === fileName)) return { error: "لم يتم العثور على الصورة المرفوعة. أعد المحاولة." };

  const { error } = await supabase.from("payments").insert({
    student_id: user.id, package_id: packageId, amount_egp: 0, proof_path: proofPath,
  });
  if (error) return { error: "تعذّر إرسال الطلب. حاول مرة أخرى." };
  redirect("/subscriptions");
}
