import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "المعلمة ريهام السنباطي",
  description: "المعلمة ريهام السنباطي (Reham El-Sonbaty): معلمة تلاوة وتجويد أونلاين على منصة اقرأ ورتّل.",
  alternates: { canonical: "/teacher" },
};

export default function Teacher() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "ريهام السنباطي",
    alternateName: "Reham El-Sonbaty",
    jobTitle: "معلمة تلاوة وتجويد",
    url: `${SITE.url}/teacher`,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHero title={`المعلمة ${SITE.teacherAr}`} lead="معلمة التلاوة والتجويد في منصة اقرأ ورتّل." />
      <section className="section">
        <div className="container split">
          <div className="monogram" aria-hidden="true">ر</div>
          <div>
            <h2>{SITE.teacherAr}</h2>
            <p>
              تقدّم المعلمة {SITE.teacherAr} حصص التلاوة الفردية والجماعية، ودروس التجويد المباشرة والمسجّلة،
              وتشرف بنفسها على المنصة: تحدد مواعيد الحصص، وترفع الفيديوهات، وتراجع اشتراكات الطلاب.
            </p>
            <p>مدة الحصة الفردية 30 دقيقة، وتُحجز ضمن الباقة التي تشترك بها.</p>
            <Link href="/packages" className="btn btn-green">اختر باقتك</Link>
          </div>
        </div>
      </section>
    </>
  );
}
