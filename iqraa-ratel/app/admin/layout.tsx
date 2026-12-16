import Link from "next/link";
import { requireAdmin } from "@/lib/admin";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const tabs = [
    { href: "/admin", label: "نظرة عامة" },
    { href: "/admin/payments", label: "المدفوعات" },
    { href: "/admin/students", label: "الطلاب والاشتراكات" },
    { href: "/admin/packages", label: "الباقات والأسعار" },
    { href: "/admin/lessons", label: "إدارة الدروس" },
    { href: "/admin/courses", label: "إدارة الكورسات" },
    { href: "/admin/settings", label: "الإعدادات" },
  ];
  return (
    <>
      <nav className="admin-tabs" aria-label="لوحة المعلمة">
        <div className="container">
          {tabs.map((t) => <Link key={t.href} href={t.href}>{t.label}</Link>)}
        </div>
      </nav>
      {children}
    </>
  );
}
