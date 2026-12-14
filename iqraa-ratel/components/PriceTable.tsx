import Link from "next/link";
import { getPackages, groupPackages } from "@/lib/data";

export default async function PriceTable() {
  const groups = groupPackages(await getPackages());
  return (
    <div className="price-groups">
      {groups.map((g) => (
        <section key={g.category} className="price-group" aria-labelledby={`g-${g.category}`}>
          <header>
            <h3 id={`g-${g.category}`}>{g.title}</h3>
            {g.category === "recitation_individual" && <p className="muted">مدة الحصة الفردية 30 دقيقة</p>}
          </header>
          <ul className="price-list">
            {g.items.map((it) => (
              <li key={it.id ?? it.name} className="framed">
                <span className="price-name">{it.name}</span>
                <span className="price-value"><strong>{it.price_egp}</strong> جنيه</span>
                <Link href={it.id ? `/payment?package=${it.id}` : "/signup"} className="btn btn-green btn-sm">اشترك</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
