import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import PriceTable from "@/components/PriceTable";

export const metadata: Metadata = {
  title: "الباقات والأسعار",
  description: "باقات وأسعار تعليم التلاوة والتجويد أونلاين على منصة اقرأ ورتّل: تلاوة فردية وجماعية وتجويد مباشر ومسجّل.",
  alternates: { canonical: "/packages" },
};

export default function Packages() {
  return (
    <>
      <PageHero title="الباقات والأسعار" lead="الأسعار بالجنيه المصري. الدفع عبر إنستاباي ويُفعَّل الاشتراك بعد موافقة المعلمة." />
      <section className="section">
        <div className="container"><PriceTable /></div>
      </section>
    </>
  );
}
