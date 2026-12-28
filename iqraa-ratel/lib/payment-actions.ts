
"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/validation";

export async function createPaymentAction(
  packageId: string,
  proofPath: string
): Promise<{ error?: string }> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "سجّل الدخول أولاً." };

  if (!isUuid(packageId)) {
    return { error: "باقة غير صالحة." };
  }

  const expectedPath = new RegExp(
    `^${user.id}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.jpg$`,
    "i"
  );

  if (!expectedPath.test(proofPath)) {
    return { error: "ملف الإثبات غير صالح." };
  }

  const { data: pkg, error: packageError } = await supabase
    .from("packages")
    .select("id, price_egp")
    .eq("id", packageId)
    .eq("active", true)
    .single();

  if (packageError || !pkg) {
    return { error: "الباقة غير موجودة أو غير متاحة." };
  }

  const { data: files, error: storageError } = await supabase.storage
    .from("payment-proofs")
    .list(user.id, {
      search: proofPath.split("/").pop(),
    });

  const fileName = proofPath.split("/").pop();

  if (storageError || !files?.some((file) => file.name === fileName)) {
    return { error: "لم يتم العثور على الصورة المرفوعة. أعد المحاولة." };
  }

  const { error } = await supabase.from("payments").insert({
    student_id: user.id,
    package_id: pkg.id,
    amount_egp: pkg.price_egp,
    proof_path: proofPath,
  });

  if (error) {
    return { error: "تعذّر إرسال الطلب. حاول مرة أخرى." };
  }

  redirect("/subscriptions");
}
