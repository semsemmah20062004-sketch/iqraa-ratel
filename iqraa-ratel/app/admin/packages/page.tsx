
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import { requireAdmin } from "@/lib/admin";
import { savePackageAction } from "@/lib/admin-actions";
import { CATEGORY_TITLES } from "@/lib/data";

export const metadata: Metadata = {
  title: "الباقات والأسعار",
  robots: { index: false },
};

type PackageData = {
  id: string;
  name: string;
  category: string;
  price_egp: number;
  sessions: number | null;
  session_minutes: number | null;
  active: boolean;
  sort_order: number;
};

function Fields({ p }: { p?: PackageData }) {
  return (
    <>
      {p && <input type="hidden" name="id" value={p.id} />}

      <div className="package-fields">
        <label>
          اسم الباقة
          <input name="name" defaultValue={p?.name} required />
        </label>

        <label>
          نوع الباقة
          <select
            name="category"
            defaultValue={p?.category ?? "recitation_individual"}
          >
            {Object.entries(CATEGORY_TITLES).map(([key, value]) => (
              <option key={key} value={key}>{value}</option>
            ))}
          </select>
        </label>

        <label>
          السعر (جنيه)
          <input name="price_egp" type="number" min="0" step="1"
            defaultValue={p?.price_egp} required dir="ltr" />
        </label>

        <label>
          عدد الحصص
          <input name="sessions" type="number" min="1"
            defaultValue={p?.sessions ?? ""} dir="ltr" />
        </label>

        <label>
          مدة الحصة (دقيقة)
          <input name="session_minutes" type="number" min="1"
            defaultValue={p?.session_minutes ?? ""} dir="ltr" />
        </label>

        <label>
          ترتيب ظهور الباقة
          <input name="sort_order" type="number"
            defaultValue={p?.sort_order ?? 0} dir="ltr" />
        </label>
      </div>

      <label className="check package-active">
        <input name="active" type="checkbox" defaultChecked={p?.active ?? true} />
        ظاهرة للطلاب
      </label>
    </>
  );
}

export default async function AdminPackages() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("packages").select("*").order("sort_order");

  return (
    <>
      <PageHero
        title="الباقات والأسعار"
        lead="إدارة باقات التلاوة والتجويد وتعديل الأسعار بسهولة."
      />

      <section className="section">
        <div className="container">
          <div className="package-admin-list">
            {(data ?? []).map((p) => (
              <form key={p.id} action={savePackageAction}
                className="form framed package-admin-card">
                <h2>تعديل باقة: {p.name}</h2>
                <Fields p={{ ...p, price_egp: Number(p.price_egp) }} />
                <button className="btn btn-green package-save">
                  حفظ التعديلات
                </button>
              </form>
            ))}
          </div>

          <div className="form framed package-add-card">
            <h2>إضافة باقة جديدة</h2>
            <p>أضيفي باقة جديدة لتظهر للطلاب على الموقع.</p>
            <form action={savePackageAction} className="form">
              <Fields />
              <button className="btn btn-gold package-save">
                إضافة الباقة
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
