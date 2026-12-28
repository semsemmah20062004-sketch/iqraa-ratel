import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { createClient } from "@/lib/supabase/server";
import { logoutAction } from "@/lib/auth-actions";

export const metadata: Metadata = { title: "حسابي", robots: { index: false, follow: false } };

const tiles = [
  { href: "/subscriptions", title: "اشتراكاتي", description: "الباقات التي اشتركتِ فيها وحالة كل اشتراك والمدفوعات." },
  { href: "/my-courses", title: "كورساتي", description: "مكتبتك التعليمية والكورسات التي تم تفعيلها لحسابك." },
  { href: "/live", title: "حصصي المباشرة", description: "مواعيد الحصص وروابط الدخول عند إتاحتها." },
  { href: "/packages", title: "طلب اشتراك جديد", description: "اختيار الباقة ثم إرسال إثبات التحويل." },
  { href: "/account", title: "بيانات حسابي", description: "تحديث الاسم ورقم الهاتف المرتبطين بحسابك." },
];

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).single();
  if (profile?.role === "admin") redirect("/admin");

  return <>
    <PageHero title={`أهلاً ${profile?.full_name ?? ""}`} lead="كل ما يخص تعلمك واشتراكاتك في مكان واحد." />
    <section className="section"><div className="container">
      <div className="grid grid-2">
        {tiles.map((tile) => <Link href={tile.href} key={tile.href} className="framed" style={{ display: "block", textDecoration: "none" }}>
          <h2>{tile.title}</h2><p className="muted">{tile.description}</p><span className="btn btn-outline btn-sm">فتح الصفحة</span>
        </Link>)}
      </div>
      <p style={{ marginTop: "2rem" }}><Link href="/packages" className="btn btn-gold btn-sm">تصفّح الباقات</Link></p>
      <form action={logoutAction} style={{ marginTop: "1rem" }}><button className="btn btn-outline">تسجيل الخروج</button></form>
    </div></section>
  </>;
}
