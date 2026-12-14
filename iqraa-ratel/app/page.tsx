import Link from "next/link";
import PriceTable from "@/components/PriceTable";
import { SITE } from "@/lib/site";

const FAQ = [
  { q: "كيف أشترك في إحدى الباقات؟", a: "أنشئ حساباً، اختر الباقة، حوّل المبلغ عبر إنستاباي، ثم ارفع صورة إثبات التحويل من صفحة الدفع." },
  { q: "متى يُفتح المحتوى بعد الدفع؟", a: "يُفتح اشتراكك بعد أن تراجع المعلمة إثبات التحويل وتوافق عليه. وقبل الموافقة يبقى المحتوى المدفوع مغلقاً." },
  { q: "كم مدة الحصة الفردية؟", a: "مدة الحصة الفردية 30 دقيقة." },
  { q: "كيف أحضر الحصص المباشرة؟", a: "تظهر مواعيد الحصص المصرّح لك بها داخل حسابك، وتدخل إليها من المنصة مباشرة في الموعد." },
  { q: "هل أستطيع معرفة عدد الحصص المتبقية؟", a: "نعم، تعرض لك صفحة اشتراكاتي الحصص المستخدمة والمتبقية في كل باقة." },
  { q: "ماذا لو رُفض إثبات التحويل؟", a: "ستظهر لك حالة الطلب «مرفوض» ويمكنك رفع إثبات جديد أو التواصل مع الدعم." },
];

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "EducationalOrganization",
        name: "اقرأ ورتّل",
        alternateName: "Iqraa & Ratel",
        url: SITE.url,
        description: SITE.description,
        inLanguage: "ar",
        founder: { "@type": "Person", name: "ريهام السنباطي", alternateName: "Reham El-Sonbaty" },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="hero">
        <div className="container hero-inner">
          <div>
            <h1>اقرأ ورتّل</h1>
            <p className="lead">
              منصة لتعلّم تلاوة القرآن الكريم وأحكام التجويد أونلاين مع المعلمة {SITE.teacherAr}،
              بحصص فردية وجماعية، وتجويد مباشر ومسجّل.
            </p>
            <div className="hero-actions">
              <Link href="/signup" className="btn btn-gold">ابدأ الاشتراك</Link>
              <Link href="/packages" className="btn btn-ghost">الباقات والأسعار</Link>
            </div>
          </div>
          <figure className="mushaf" style={{ margin: 0 }}>
            <p className="verse">
              وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا<span className="ayah-end" aria-hidden="true">٤</span>
            </p>
            <figcaption className="ref">سورة المزّمّل</figcaption>
          </figure>
        </div>
      </section>

      <section className="section">
        <div className="container split">
          <div>
            <h2>عن المنصة</h2>
            <p>
              «اقرأ ورتّل» منصة متخصصة في شيء واحد: أن تتلو القرآن الكريم تلاوة صحيحة، وأن تفهم أحكام التجويد وتطبّقها.
              تدرس من بيتك، وتتابع حصصك واشتراكك ومحتواك من حساب واحد.
            </p>
            <Link href="/about" className="btn btn-outline">اعرف المزيد</Link>
          </div>
          <div className="framed">
            <h3>المعلمة {SITE.teacherAr}</h3>
            <p>
              تتولى المعلمة {SITE.teacherAr} تدريس التلاوة والتجويد في المنصة، وتتابع الطلاب بنفسها
              وتراجع اشتراكاتهم وتدير مواعيد الحصص.
            </p>
            <Link href="/teacher" className="btn btn-green btn-sm">تعرّف على المعلمة</Link>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <h2>برامج المنصة</h2>
            <p>برنامجان رئيسيان، ولكل منهما أكثر من طريقة للتعلّم.</p>
          </div>
          <div className="grid grid-2">
            <article className="framed">
              <h3>برامج التلاوة</h3>
              <p>حصص فردية مدة الواحدة 30 دقيقة، أو حصص جماعية بسعر أقل.</p>
              <Link href="/recitation" className="btn btn-outline btn-sm">تفاصيل البرنامج</Link>
            </article>
            <article className="framed">
              <h3>برامج التجويد</h3>
              <p>تجويد مباشر مع المعلمة في مواعيد محددة، أو تجويد مسجّل تشاهده في الوقت الذي يناسبك.</p>
              <Link href="/tajweed" className="btn btn-outline btn-sm">تفاصيل البرنامج</Link>
            </article>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <h2>الباقات والأسعار</h2>
            <p>الأسعار بالجنيه المصري.</p>
          </div>
          <PriceTable />
        </div>
      </section>

      <section className="section section-green">
        <div className="container">
          <div className="section-head">
            <h2>مميزات التعلّم عبر المنصة</h2>
          </div>
          <ul className="check-list">
            <li>حضور الحصص المباشرة من داخل المنصة دون تطبيقات إضافية.</li>
            <li>مكتبة فيديوهات مسجّلة تعود إليها في أي وقت.</li>
            <li>متابعة الحصص المستخدمة والمتبقية في كل اشتراك.</li>
            <li>دفع بسيط عبر إنستاباي مع رفع إثبات التحويل ومتابعة حالته.</li>
            <li>محتوى كل اشتراك محمي ولا يراه إلا المشتركون.</li>
          </ul>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head"><h2>أسئلة شائعة</h2></div>
          <div className="faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt cta">
        <div className="container">
          <h2>ابدأ رحلتك مع التلاوة</h2>
          <p>أنشئ حسابك، اختر الباقة المناسبة، وابدأ بعد موافقة المعلمة على اشتراكك.</p>
          <Link href="/signup" className="btn btn-green">إنشاء حساب</Link>
        </div>
      </section>
    </>
  );
}
