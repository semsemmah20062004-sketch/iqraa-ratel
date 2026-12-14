
import Link from "next/link";
import Logo from "./Logo";
import { NAV } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export default async function Header() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let role: string | null = null;
  let displayName = user?.email ?? "";

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", user.id)
      .maybeSingle();

    role = profile?.role ?? null;
    displayName = profile?.full_name || user.email || "";
  }

  const dashboardHref = role === "admin" ? "/admin" : "/dashboard";

  return (
    <header className="site-header">
      <div className="container header-row">
        <Logo tone="light" />

        <nav className="nav-desktop" aria-label="التنقل الرئيسي">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}>
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          {user ? (
            <>
              <Link href={dashboardHref} className="btn btn-ghost btn-sm">
                {displayName}
              </Link>
              <form action="/auth/signout" method="post">
                <button type="submit" className="btn btn-gold btn-sm">
                  تسجيل الخروج
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">
                تسجيل الدخول
              </Link>
              <Link href="/signup" className="btn btn-gold btn-sm">
                إنشاء حساب
              </Link>
            </>
          )}
        </div>

        <details className="nav-mobile">
          <summary aria-label="القائمة">
            <span /><span /><span />
          </summary>
          <div className="nav-mobile-panel">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href}>
                {n.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link href={dashboardHref}>{displayName}</Link>
                <form action="/auth/signout" method="post">
                  <button type="submit">تسجيل الخروج</button>
                </form>
              </>
            ) : (
              <>
                <Link href="/login">تسجيل الدخول</Link>
                <Link href="/signup" className="btn btn-gold">
                  إنشاء حساب
                </Link>
              </>
            )}
          </div>
        </details>
      </div>
    </header>
  );
}
