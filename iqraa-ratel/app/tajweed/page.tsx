import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { PACKAGE_GROUPS } from "@/lib/packages";

export const metadata: Metadata = {
  title: "تعلّم أحكام التجويد عن بعد",
  description: "برامج تعليم أحكام التجويد عن بعد: تجويد مباشر وتجويد مسجّل مع المعلمة ريهام السنباطي على منصة اقرأ ورتّل.",
  alternates: { canonical: "/tajweed" },
};

export default function Tajweed() {
  const g = PACKAGE_GROUPS.find((x) => x.id === "tajweed")!;
  return (
    <>
      <PageHero title="برامج التجويد" lead="تعلّم أحكام التجويد مباشرة مع المعلمة، أو من الفيديوهات المسجّلة." />
      <section className="section">
        <div className="container grid grid-2">
          <article className="framed">
            <h3>التجويد المسجّل</h3>
            <p>فيديوهات تشاهدها في الوقت الذي يناسبك، وتجدها في مكتبة المنصة بعد تفعيل اشتراكك.</p>
            <p><strong>{g.items[0].price} جنيه</strong></p>
          </article>
          <article className="framed">
            <h3>التجويد المباشر</h3>
            <p>حصص مباشرة مع المعلمة في مواعيد محددة، تحضرها من داخل المنصة.</p>
            <p><strong>{g.items[1].price} جنيه</strong></p>
          </article>
        </div>
        <div className="container" style={{ marginTop: "2rem" }}>
          <Link href="/signup" className="btn btn-green">ابدأ الاشتراك</Link>
        </div>
      </section>
    </>
  );
}
