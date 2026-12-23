import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PageHero from "@/components/PageHero";
import ProfileForm from "@/components/ProfileForm";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/lib/auth-actions";

export const metadata: Metadata = { title: "بيانات حسابي", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, phone, role")
    .eq("id", user.id)
    .single();

  if (profile?.role === "admin") redirect("/admin");

  return (
    <>
      <PageHero title="بيانات حسابي" lead="يمكنك تحديث الاسم ورقم الهاتف. البريد الإلكتروني لا يتغير من هذه الصفحة." />
      <section className="section">
        <div className="container narrow">
          <ProfileForm fullName={profile?.full_name ?? ""} phone={profile?.phone ?? ""} email={user.email ?? ""} />
          <form action={logoutAction} style={{ marginTop: "1.5rem" }}>
            <button className="btn btn-outline">تسجيل الخروج</button>
          </form>
        </div>
      </section>
    </>
  );
}
