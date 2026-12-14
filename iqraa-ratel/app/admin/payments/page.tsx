
import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import { requireAdmin } from "@/lib/admin";
import { reviewPaymentAction } from "@/lib/admin-actions";

export const metadata: Metadata = {
  title: "مراجعة المدفوعات",
  robots: { index: false },
};

const STATUS: Record<string, string> = {
  pending: "بانتظار المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
};

export default async function AdminPayments() {
  const { supabase } = await requireAdmin();

  const { data } = await supabase
    .from("payments")
    .select(
      "id, amount_egp, status, proof_path, admin_note, created_at, profiles!payments_student_id_fkey(full_name, phone, email), packages(name)"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const rows = await Promise.all(
    (data ?? []).map(async (p) => {
      let url: string | null = null;

      if (p.proof_path) {
        const { data: s } = await supabase.storage
          .from("payment-proofs")
          .createSignedUrl(p.proof_path, 600);

        url = s?.signedUrl ?? null;
      }

      return {
        ...p,
        url,
        student: p.profiles as unknown as {
          full_name: string;
          phone: string;
          email: string;
        },
        pkg: p.packages as unknown as { name: string },
      };
    })
  );

  rows.sort(
    (a, b) => Number(b.status === "pending") - Number(a.status === "pending")
  );

  return (
    <>
      <PageHero
        title="مراجعة المدفوعات"
        lead="راجعي صورة التحويل ثم وافقي أو ارفضي. الموافقة تفعّل الاشتراك تلقائياً."
      />

      <section className="section">
        <div className="container grid">
          {rows.length === 0 && (
            <p className="muted">لا توجد طلبات دفع بعد.</p>
          )}

          {rows.map((p) => (
            <article key={p.id} className="framed pay-row">
              <div>
                <h3>
                  {p.student?.full_name} — {p.pkg?.name}
                </h3>

                <p className="muted">
                  {p.student?.phone} ·{" "}
                  <span dir="ltr">{p.student?.email}</span>
                  <br />
                  المبلغ: <strong>{p.amount_egp}</strong> جنيه ·{" "}
                  {new Date(p.created_at).toLocaleString("ar-EG")}
                </p>

                <p>
                  <strong>الحالة: {STATUS[p.status]}</strong>
                  {p.admin_note ? ` — ${p.admin_note}` : ""}
                </p>

                {p.status === "pending" && (
                  <div className="form">
                    <form action={reviewPaymentAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="decision" value="approved" />

                      <label>
                        ملاحظة (اختيارية، تظهر للطالب)
                        <input name="note" maxLength={200} />
                      </label>

                      <button className="btn btn-green btn-sm">
                        موافقة وتفعيل
                      </button>
                    </form>

                    <form action={reviewPaymentAction}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="decision" value="rejected" />

                      <button className="btn btn-outline btn-sm">
                        رفض
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {p.url ? (
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="proof"
                >
                  <img src={p.url} alt="إثبات التحويل" />
                </a>
              ) : (
                <p className="muted">لا توجد صورة</p>
              )}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
