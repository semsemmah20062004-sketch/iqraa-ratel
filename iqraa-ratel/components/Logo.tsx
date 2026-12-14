import Link from "next/link";

export function LogoMark({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" className="logo-star">
        <rect x="12" y="12" width="40" height="40" />
        <rect x="12" y="12" width="40" height="40" transform="rotate(45 32 32)" />
      </g>
      <path
        d="M32 26c-4-2.6-9-2.6-12-1v15c3-1.4 8-1.4 12 1 4-2.4 9-2.4 12-1V25c-3-1.6-8-1.6-12 1Z"
        className="logo-book"
      />
      <path d="M32 26v15" className="logo-spine" strokeWidth="1.6" />
    </svg>
  );
}

export default function Logo({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <Link href="/" className={`logo logo-${tone}`} aria-label="اقرأ ورتّل – الصفحة الرئيسية">
      <LogoMark />
      <span className="logo-text">
        <span className="logo-ar">اقرأ ورتّل</span>
        <span className="logo-en" lang="en" dir="ltr">Iqraa &amp; Ratel</span>
      </span>
    </Link>
  );
}
