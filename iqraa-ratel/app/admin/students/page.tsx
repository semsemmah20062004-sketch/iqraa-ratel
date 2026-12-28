
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import AdminResetLinkButton from "@/components/AdminResetLinkButton";
import { requireAdmin } from "@/lib/admin";
import { saveSubscriptionAction } from "@/lib/admin-actions";

export const metadata: Metadata = {
  title: "الطلاب والاشتراكات",
  robots: { index: false },
};

type Sub = {
  id: string;
  student_id: string;
  package_id: string;
  active: boolean;
  sessions_total: number | null;
  sessions_used: number;
};

type Package = {
  id: string;
  name: string;
};

export default async function AdminStudents() {
  const { supabase } = await requireAdmin();

  const { data: students, error: studentsError } = await supabase
    .from("profiles")
    .select("id, full_name, phone, email, created_at")
    .eq("role", "student")
    .order("created_at", { ascending: false });

  const studentIds = (students ?? []).map((student) => student.id);

  const { data: subscriptions, error: subscriptionsError } = studentIds.length
    ? await supabase
        .from("subscriptions")
        .select("id, student_id, package_id, active, sessions_total, sessions_used")
        .in("student_id", studentIds)
    : { data: [], error: null };

  const packageIds = [
    ...new Set((subscriptions ?? []).map((sub) => sub.package_id)),
  ];

  const { data: packages, error: packagesError } = packageIds.length
    ? await supabase
        .from("packages")
        .select("id, name")
        .in("id", packageIds)
    : { data: [], error: null };

  const packageNames = new Map(
    (packages ?? []).map((pkg: Package) => [pkg.id, pkg.name])
  );

  const subscriptionsByStudent = new Map<string, Sub[]>();

  for (const sub of (subscriptions ?? []) as Sub[]) {
    const current = subscriptionsByStudent.get(sub.student_id) ?? [];
    current.push(sub);
    subscriptionsByStudent.set(sub.student_id, current);
  }

  const loadError = studentsError || subscriptionsError || packagesError;

  return (
    <>
      <PageHero
        title="الطلاب والاشتراكات"
        lead="بيانات الطلاب، وتفعيل الاشتراك أو إيقافه، ومتابعة الحصص المتبقية."
      />

      <section className="section">
        <div className="container grid">
          {loadError && (
            <p className="muted">
              تعذّر تحميل بعض البيانات. حدّث الصفحة، وإذا استمرت المشكلة أرسل صورة للشاشة.
            </p>
          )}

          {!loadError && (students ?? []).length === 0 && (
            <p className="muted">لا يوجد طلاب مسجّلون بعد.</p>
          )}

          {(students ?? []).map((student) => {
            const subs = subscriptionsByStudent.get(student.id) ?? [];

            return (
              <article key={student.id} className="framed">
                <h3>{student.full_name || "بدون اسم"}</h3>

                <p className="muted">
                  {student.phone} · <span dir="ltr">{student.email}</span>
                </p>

                {subs.length === 0 && (
                  <p className="muted">لا توجد اشتراكات.</p>
                )}

                {subs.map((sub) => (
                  <form
                    key={sub.id}
                    action={saveSubscriptionAction}
                    className="form sub-row"
                  >
                    <input type="hidden" name="id" value={sub.id} />

                    <strong>
                      {packageNames.get(sub.package_id) ?? "باقة غير معروفة"}
                    </strong>

                    <label className="check">
                      <input
                        name="active"
                        type="checkbox"
                        defaultChecked={sub.active}
                      />
                      فعّال
                    </label>

                    <label>
                      الحصص المستخدمة
                      <input
                        name="sessions_used"
                        type="number"
                        min="0"
                        defaultValue={sub.sessions_used}
                        dir="ltr"
                      />
                    </label>

                    <label>
                      إجمالي الحصص
                      <input
                        name="sessions_total"
                        type="number"
                        min="1"
                        defaultValue={sub.sessions_total ?? ""}
                        dir="ltr"
                      />
                    </label>

                    <button className="btn btn-green btn-sm">حفظ</button>
                  </form>
                ))}

                <AdminResetLinkButton studentId={student.id} />
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
}
