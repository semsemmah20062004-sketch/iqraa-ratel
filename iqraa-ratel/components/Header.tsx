import Link from "next/link";
import Logo from "./Logo";
import { NAV } from "@/lib/site";

export default function Header() {
  return (
    <header className="site-header">
      <div className="container header-row">
        <Logo tone="light" />
        <nav className="nav-desktop" aria-label="التنقل الرئيسي">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}>{n.label}</Link>
          ))}
        </nav>
        <div className="header-actions">
          <Link href="/login" className="btn btn-ghost btn-sm">تسجيل الدخول</Link>
          <Link href="/signup" className="btn btn-gold btn-sm">إنشاء حساب</Link>
        </div>
        <details className="nav-mobile">
          <summary aria-label="القائمة">
            <span /><span /><span />
          </summary>
          <div className="nav-mobile-panel">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href}>{n.label}</Link>
            ))}
            <Link href="/login">تسجيل الدخول</Link>
            <Link href="/signup" className="btn btn-gold">إنشاء حساب</Link>
          </div>
        </details>
      </div>
    </header>
  );
}
