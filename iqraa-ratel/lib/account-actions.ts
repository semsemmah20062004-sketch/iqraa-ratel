"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/auth-actions";

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const fullName = String(fd.get("full_name") ?? "").trim();
  const phone = String(fd.get("phone") ?? "").trim();

  if (fullName.length < 3 || fullName.length > 100) {
    return { error: "اكتب الاسم الكامل (من 3 إلى 100 حرف)." };
  }
  if (!/^[0-9+\s-]{8,20}$/.test(phone)) {
    return { error: "اكتب رقم هاتف صحيحًا." };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "سجّل الدخول أولًا." };

  const { data, error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, phone })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) return { error: "تعذّر حفظ البيانات. حاول مرة أخرى." };

  revalidatePath("/account");
  revalidatePath("/dashboard");
  return { info: "تم حفظ بيانات الحساب." };
}
