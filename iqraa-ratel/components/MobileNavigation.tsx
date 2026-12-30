"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

export type MobileNavItem = { href: string; label: string };

type Props = {
  items: MobileNavItem[];
  dashboardHref: string;
  displayName: string;
  signedIn: boolean;
};

export default function MobileNavigation({ items, dashboardHref, displayName, signedIn }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <details className="nav-mobile" open={open}>
      <summary
        aria-label="القائمة"
        aria-expanded={open}
        onClick={(event) => {
          event.preventDefault();
          setOpen((current) => !current);
        }}
      >
        <span /><span /><span />
      </summary>
      <div className="nav-mobile-panel">
        {items.map((item) => (
          <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
            {item.label}
          </Link>
        ))}
        {signedIn ? (
          <>
            <Link href={dashboardHref} onClick={() => setOpen(false)}>{displayName}</Link>
            <form action="/auth/signout" method="post" onSubmit={() => setOpen(false)}>
              <button type="submit">تسجيل الخروج</button>
            </form>
          </>
        ) : (
          <>
            <Link href="/login" onClick={() => setOpen(false)}>تسجيل الدخول</Link>
            <Link href="/signup" className="btn btn-gold" onClick={() => setOpen(false)}>
              إنشاء حساب
            </Link>
          </>
        )}
      </div>
    </details>
  );
}
