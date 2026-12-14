import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import { requireAdmin } from "@/lib/admin";
import { saveSubscriptionAction } from "@/lib/admin-actions";

export const metadata: Metadata = { title: "الطلاب والاشتراكات", robots: { index: false } };

type Sub = { id: string; active: boolean; sessions_total: number | null; sessions_used: number; packages: { name: string } | null };

export default async function AdminStudents() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, phone, email, created_at, subscriptions(id, active, sessions_total, sessions_used, packages(name))")
    .eq("role", "student")
    .order("created_at", { ascending: false });

  return (
    <>
      <PageHero title="الطلاب والاشتراكات" lead="بيانات الطلاب، وتفعيل الاشتراك أو إيقافه، ومتابعة الحصص المتبقية." />
      <section className="section">
        <div className="container grid">
          {(data ?? []).length === 0 && <p className="muted">لا يوجد طلاب مسجّلون بعد.</p>}
          {(data ?? []).map((s) => {
            const subs = (s.subscriptions ?? []) as unknown as Sub[];
            return (
              <article key={s.id} className="framed">
                <h3>{s.full_name || "بدون اسم"}</h3>
                <p className="muted">{s.phone} · <span dir="ltr">{s.email}</span></p>
                {subs.length === 0 && <p className="muted">لا توجد اشتراكات.</p>}
                {subs.map((sub) => (
                  <form key={sub.id} action={saveSubscriptionAction} className="form sub-row">
                    <input type="hidden" name="id" value={sub.id} />
                    <strong>{sub.packages?.name}</strong>
                    <label className="check"><input name="active" type="checkbox" defaultChecked={sub.active} /> فعّال</label>
                    <label>الحصص المستخدمة<input name="sessions_used" type="number" min="0" defaultValue={sub.sessions_used} dir="ltr" /></label>
                    <label>إجمالي الحصص<input name="sessions_total" type="number" min="1" defaultValue={sub.sessions_total ?? ""} dir="ltr" /></label>
                    <button className="btn btn-green btn-sm">حفظ</button>
                  </form>
                ))}
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
