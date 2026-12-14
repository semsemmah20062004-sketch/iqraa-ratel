import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import { requireAdmin } from "@/lib/admin";
import { saveSettingsAction } from "@/lib/admin-actions";

export const metadata: Metadata = { title: "إعدادات المنصة", robots: { index: false } };

export default async function AdminSettings() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("settings").select("key, value");
  const v = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  return (
    <>
      <PageHero title="إعدادات المنصة" lead="بيانات الدفع والتواصل التي تظهر للطلاب." />
      <section className="section">
        <div className="container narrow">
          <form action={saveSettingsAction} className="form framed">
            <label>رقم إنستاباي (يظهر للطالب في صفحة الدفع)<input name="instapay" defaultValue={v.instapay} dir="ltr" /></label>
            <label>اسم صاحب الحساب (اختياري)<input name="instapay_name" defaultValue={v.instapay_name} /></label>
            <label>رقم واتساب بالصيغة الدولية بدون + (مثال: 201xxxxxxxxx)<input name="whatsapp" defaultValue={v.whatsapp} dir="ltr" inputMode="numeric" /></label>
            <button className="btn btn-green">حفظ الإعدادات</button>
          </form>
        </div>
      </section>
    </>
  );
}
