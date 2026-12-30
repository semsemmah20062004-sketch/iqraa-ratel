import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";

export const metadata: Metadata = {
  title: "الصفحة غير موجودة",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <>
      <PageHero
        title="الصفحة غير موجودة"
        lead="الرابط الذي فُتح غير صحيح، أو أن الصفحة نُقلت من مكانها."
      />
      <section className="section">
        <div className="container narrow">
          <div className="framed">
            <p>تأكّد من الرابط، أو ابدأ من إحدى هذه الصفحات:</p>
            <p style={{ display: "flex", flexWrap: "wrap", gap: ".6rem", marginTop: "1rem" }}>
              <Link href="/" className="btn btn-green btn-sm">الصفحة الرئيسية</Link>
              <Link href="/packages" className="btn btn-outline btn-sm">الباقات والأسعار</Link>
              <Link href="/courses" className="btn btn-outline btn-sm">الكورسات المسجّلة</Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
