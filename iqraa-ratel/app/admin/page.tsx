import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHero from "@/components/PageHero";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/lib/auth-actions";

export const metadata: Metadata = { title: "لوحة المعلمة", robots: { index: false, follow: false } };

export default async function Admin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) notFound();
  const { data: profile } = await supabase.from("profiles").select("role, full_name").eq("id", user.id).single();
  if (profile?.role !== "admin") notFound(); // الطالب لا يعرف حتى بوجود الصفحة

  const [students, pending] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("payments").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  return (
    <>
      <PageHero title="لوحة تحكم المعلمة" lead={`أهلاً ${profile.full_name}`} />
      <section className="section">
        <div className="container grid grid-2">
          <div className="framed"><h3>الطلاب</h3><p><strong>{students.count ?? 0}</strong> طالب مسجّل</p></div>
          <div className="framed"><h3>مدفوعات بانتظار المراجعة</h3><p><strong>{pending.count ?? 0}</strong> طلب</p></div>
        </div>
        <div className="container" style={{ marginTop: "2rem" }}>
          <form action={logoutAction}><button className="btn btn-outline">تسجيل الخروج</button></form>
        </div>
      </section>
    </>
  );
}
