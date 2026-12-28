import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import "./admin-tailwind.css";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const tabs = [
    { href: "/admin", label: "نظرة عامة" },
    { href: "/admin/payments", label: "المدفوعات" },
    { href: "/admin/students", label: "الطلاب والاشتراكات" },
    { href: "/admin/packages", label: "الباقات والأسعار" },
    { href: "/admin/lessons", label: "إدارة الدروس" },
    { href: "/admin/lessons/live", label: "الحصص المباشرة" },
    { href: "/admin/courses", label: "الكورسات" },
    { href: "/admin/messages", label: "رسائل التواصل" },
    { href: "/admin/settings", label: "الإعدادات" },
  ];
  return (
    <>
      <nav className="admin-tabs" aria-label="لوحة المعلمة">
        <div className="container">
          {tabs.map((t) => <Link key={t.href} href={t.href}>{t.label}</Link>)}
        </div>
      </nav>
      <div className="admin-ui">{children}</div>
    </>
  );
}
