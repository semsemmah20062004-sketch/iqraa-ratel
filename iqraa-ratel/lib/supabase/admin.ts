import { createClient } from "@supabase/supabase-js";

/**
 * عميل بصلاحية الخدمة (service role): سيرفر فقط.
 *
 * يُستخدم لأعمال إدارية لا تسمح بها سياسات RLS، مثل إنشاء رابط استعادة كلمة
 * المرور لطالب من لوحة الإدارة. لا يُستورد في أي مكوّن عميل: الملف يُستدعى من
 * Server Action فقط، والمفتاح لا يبدأ بـ NEXT_PUBLIC_ لذلك لا يصل إلى المتصفح.
 *
 * يعيد null إذا لم تُضبط المتغيرات، ليعرض الاستدعاء رسالة واضحة بدل أن ينكسر.
 */
export function createServiceRoleClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
