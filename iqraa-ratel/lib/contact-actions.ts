"use server";

import { createClient } from "@/lib/supabase/server";

export type ContactFormState = { error?: string; success?: string };

export async function sendContactMessageAction(
  _previousState: ContactFormState,
  formData: FormData
): Promise<ContactFormState> {
  // Honeypot field: bots fill it, real visitors leave it empty.
  if (String(formData.get("website") ?? "").trim()) {
    return { success: "تم استلام رسالتك." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const contact = String(formData.get("contact") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (name.length < 2 || name.length > 100) return { error: "اكتبي الاسم بشكل صحيح." };
  if (contact.length < 5 || contact.length > 120) return { error: "اكتبي رقم هاتف أو بريدًا إلكترونيًا للتواصل." };
  if (message.length < 10 || message.length > 3000) return { error: "اكتبي رسالتك (10 أحرف على الأقل)." };

  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").insert({
    name,
    contact,
    message,
  });

  if (error) {
    return { error: "تعذّر إرسال الرسالة الآن. حاولي مرة أخرى أو تواصلي معنا عبر واتساب." };
  }

  return { success: "وصلت رسالتك بنجاح. شكرًا لتواصلك معنا، وسنرد عليكِ في أقرب وقت." };
}
