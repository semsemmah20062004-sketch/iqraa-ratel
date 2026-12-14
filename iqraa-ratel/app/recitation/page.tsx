import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { PACKAGE_GROUPS } from "@/lib/packages";

export const metadata: Metadata = {
  title: "برامج تعليم التلاوة أونلاين",
  description: "برامج تعليم تلاوة القرآن الكريم أونلاين: حصص فردية مدتها 30 دقيقة وحصص جماعية مع المعلمة ريهام السنباطي.",
  alternates: { canonical: "/recitation" },
};

export default function Recitation() {
  const groups = PACKAGE_GROUPS.filter((g) => g.id.startsWith("recitation"));
  return (
    <>
      <PageHero title="برامج التلاوة" lead="تعلّم تلاوة القرآن الكريم مع المعلمة، فردياً أو ضمن مجموعة." />
      <section className="section">
        <div className="container grid grid-2">
          <article className="framed">
            <h3>التلاوة الفردية</h3>
            <p>حصة خاصة بك وحدك، مدتها 30 دقيقة، تركّز فيها المعلمة على تلاوتك أنت.</p>
            <ul className="check-list">
              {groups[0].items.map((i) => (
                <li key={i.name}>{i.name}: {i.price} جنيه</li>
              ))}
            </ul>
          </article>
          <article className="framed">
            <h3>التلاوة الجماعية</h3>
            <p>تتعلّم ضمن مجموعة بسعر أقل للحصة.</p>
            <ul className="check-list">
              {groups[1].items.map((i) => (
                <li key={i.name}>{i.name}: {i.price} جنيه</li>
              ))}
            </ul>
          </article>
        </div>
        <div className="container" style={{ marginTop: "2rem" }}>
          <Link href="/signup" className="btn btn-green">ابدأ الاشتراك</Link>
        </div>
      </section>
    </>
  );
}
