import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";

export const metadata: Metadata = {
  title: "من نحن",
  description: "تعرّف على منصة اقرأ ورتّل لتعليم التلاوة وأحكام التجويد أونلاين مع المعلمة ريهام السنباطي.",
  alternates: { canonical: "/about" },
};

export default function About() {
  return (
    <>
      <PageHero title="من نحن" lead="منصة تركّز على التلاوة والتجويد، ولا شيء غيرهما." />
      <section className="section">
        <div className="container split">
          <div>
            <h2>ما هي اقرأ ورتّل؟</h2>
            <p>
              اقرأ ورتّل منصة تعليم أونلاين تُعنى بتلاوة القرآن الكريم وأحكام التجويد. اسمها مأخوذ من قوله تعالى
              «وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا».
            </p>
            <p>
              تقدّم المنصة حصصاً فردية وجماعية في التلاوة، وحصص تجويد مباشرة ومسجّلة، وتتيح لكل طالب
              متابعة اشتراكه ومواعيده ومحتواه من حسابه.
            </p>
          </div>
          <div className="framed">
            <h3>كيف تعمل المنصة؟</h3>
            <ul className="check-list">
              <li>تنشئ حساباً وتختار الباقة.</li>
              <li>تحوّل المبلغ عبر إنستاباي وترفع إثبات التحويل.</li>
              <li>تراجع المعلمة الإثبات وتوافق عليه.</li>
              <li>يُفتح اشتراكك فتحضر الحصص وتشاهد المحتوى المتاح لك.</li>
            </ul>
          </div>
        </div>
      </section>
      <section className="section section-alt cta">
        <div className="container">
          <h2>جاهز للبدء؟</h2>
          <Link href="/signup" className="btn btn-green">إنشاء حساب</Link>
        </div>
      </section>
    </>
  );
}
