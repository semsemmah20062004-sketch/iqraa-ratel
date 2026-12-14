
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createPaymentAction(
  packageId: string,
  proofPath: string
): Promise<{ error?: string }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "سجّل الدخول أولاً." };

  if (!/^[0-9a-f-]{36}$/i.test(packageId)) {
    return { error: "باقة غير صالحة." };
  }

  if (
    !proofPath.startsWith(`${user.id}/`) ||
    proofPath.includes("..")
  ) {
    return { error: "ملف الإثبات غير صالح." };
  }

  // التأكد أن الباقة موجودة ونشطة وجلب سعرها من قاعدة البيانات
  const { data: pkg, error: packageError } = await supabase
    .from("packages")
    .select("id, price_egp")
    .eq("id", packageId)
    .eq("active", true)
    .single();

  if (packageError || !pkg) {
    return { error: "الباقة غير موجودة أو غير متاحة حالياً." };
  }

  const amount = Number(pkg.price_egp);

  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: "سعر الباقة غير صحيح. تواصل مع الدعم." };
  }

  // التأكد من وجود الصورة داخل مجلد الطالب
  const { data: files, error: storageError } = await supabase.storage
    .from("payment-proofs")
    .list(user.id, { search: proofPath.split("/").slice(1).join("/") });

  const fileName = proofPath.split("/").slice(1).join("/");

  if (storageError || !files?.some((file) => file.name === fileName)) {
    return { error: "لم يتم العثور على الصورة المرفوعة. أعد المحاولة." };
  }

  // تسجيل الطلب بالسعر الحقيقي
  const { error } = await supabase.from("payments").insert({
    student_id: user.id,
    package_id: pkg.id,
    amount_egp: amount,
    proof_path: proofPath,
  });

  if (error) {
    return { error: "تعذّر إرسال الطلب. حاول مرة أخرى." };
  }

  redirect("/subscriptions");
}
