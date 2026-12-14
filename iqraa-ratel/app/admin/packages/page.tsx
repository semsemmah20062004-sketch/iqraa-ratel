import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import { requireAdmin } from "@/lib/admin";
import { savePackageAction } from "@/lib/admin-actions";
import { CATEGORY_TITLES } from "@/lib/data";

export const metadata: Metadata = { title: "الباقات والأسعار", robots: { index: false } };

function Fields({ p }: { p?: { id: string; name: string; category: string; price_egp: number; sessions: number | null; session_minutes: number | null; active: boolean; sort_order: number } }) {
  return (
    <>
      {p && <input type="hidden" name="id" value={p.id} />}
      <label>اسم الباقة<input name="name" defaultValue={p?.name} required /></label>
      <label>النوع
        <select name="category" defaultValue={p?.category ?? "recitation_individual"}>
          {Object.entries(CATEGORY_TITLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label>السعر (جنيه)<input name="price_egp" type="number" min="0" step="1" defaultValue={p?.price_egp} required dir="ltr" /></label>
      <label>عدد الحصص (اتركه فارغاً إن لم يكن محدداً)<input name="sessions" type="number" min="1" defaultValue={p?.sessions ?? ""} dir="ltr" /></label>
      <label>مدة الحصة بالدقائق<input name="session_minutes" type="number" min="1" defaultValue={p?.session_minutes ?? ""} dir="ltr" /></label>
      <label>الترتيب<input name="sort_order" type="number" defaultValue={p?.sort_order ?? 0} dir="ltr" /></label>
      <label className="check"><input name="active" type="checkbox" defaultChecked={p?.active ?? true} /> ظاهرة للطلاب</label>
    </>
  );
}

export default async function AdminPackages() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("packages").select("*").order("sort_order");
  return (
    <>
      <PageHero title="الباقات والأسعار" lead="عدّل الأسعار أو أضف باقة جديدة، والتغيير يظهر في الموقع فوراً." />
      <section className="section">
        <div className="container grid">
          {(data ?? []).map((p) => (
            <form key={p.id} action={savePackageAction} className="form framed form-grid">
              <Fields p={{ ...p, price_egp: Number(p.price_egp) }} />
              <button className="btn btn-green btn-sm">حفظ</button>
            </form>
          ))}
          <h2 style={{ marginTop: "1.5rem" }}>إضافة باقة جديدة</h2>
          <form action={savePackageAction} className="form framed form-grid">
            <Fields />
            <button className="btn btn-gold btn-sm">إضافة الباقة</button>
          </form>
        </div>
      </section>
    </>
  );
}
