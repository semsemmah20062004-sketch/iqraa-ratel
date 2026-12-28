import Link from "next/link";
import Logo from "./Logo";
import { NAV, SITE, whatsappNumber } from "@/lib/site";

export default function Footer() {
  const whatsapp = whatsappNumber(SITE.whatsapp);
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Logo tone="light" />
          <p className="footer-about">
            منصة لتعلّم تلاوة القرآن الكريم وأحكام التجويد أونلاين مع المعلمة {SITE.teacherAr}.
          </p>
        </div>
        <div>
          <h3>روابط</h3>
          <ul>
            {NAV.map((n) => (
              <li key={n.href}><Link href={n.href}>{n.label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3>حسابك</h3>
          <ul>
            <li><Link href="/signup">إنشاء حساب</Link></li>
            <li><Link href="/login">تسجيل الدخول</Link></li>
            <li><Link href="/contact">التواصل والدعم</Link></li>
            {whatsapp && (
              <li>
                <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">واتساب</a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} اقرأ ورتّل — Iqraa &amp; Ratel</span>
      </div>
    </footer>
  );
}
