import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import ContactForm from "@/components/ContactForm";
import { createClient } from "@/lib/supabase/server";
import { whatsappNumber } from "@/lib/site";

export const metadata: Metadata = {
  title: "التواصل والدعم",
  description: "تواصلي مع فريق اقرأ ورتّل للاستفسارات والمساعدة.",
};

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  let whatsapp = "";
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("settings").select("value").eq("key", "whatsapp").maybeSingle();
    if (!error) whatsapp = whatsappNumber(data?.value);
  } catch {
    // Keep the contact page available even if the optional WhatsApp setting cannot be loaded.
  }

  return (
    <>
      <PageHero title="التواصل والدعم" lead="يسعدنا استقبال استفساراتك ومساعدتك في أي مشكلة تخص التسجيل أو الاشتراكات أو الدروس." />
      <section className="section">
        <div className="container grid grid-2">
          <div className="framed">
            <h2>أرسلي لنا رسالة</h2>
            <p>يمكن إرسال بيانات التواصل من هنا، وسنراجع رسالتك ونتواصل معك في أقرب وقت.</p>
            <ContactForm />
          </div>
          <aside className="framed">
            <h2>تواصل مباشر</h2>
            <p>لو محتاجة مساعدة سريعة بخصوص الدفع أو موعد حصة، تقدري تتواصلي معنا عبر واتساب.</p>
            {whatsapp ? (
              <a className="btn btn-green" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer">مراسلتنا على واتساب</a>
            ) : (
              <p className="muted">يمكنك إرسال رسالة من النموذج وسنرد عليكِ.</p>
            )}
            <p style={{ marginTop: "1.5rem" }}>المعلمة: ريهام السنباطي</p>
            <Link href="/packages" className="btn btn-outline btn-sm">عرض الباقات والأسعار</Link>
          </aside>
        </div>
      </section>
    </>
  );
}
