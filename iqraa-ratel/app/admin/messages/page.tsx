import { requireAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "رسائل التواصل", robots: { index: false, follow: false } };

export default async function AdminMessagesPage() {
  const { supabase } = await requireAdmin();
  const { data: messages, error } = await supabase
    .from("contact_messages")
    .select("id,name,contact,message,created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <main dir="rtl" className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header><h1 className="mb-2 text-3xl font-bold text-[#173d31]">رسائل التواصل</h1><p className="mb-0 text-sm text-gray-500">الرسائل المرسلة من نموذج التواصل في الموقع.</p></header>
      {error ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">تعذّر تحميل الرسائل. حاولي تحديث الصفحة.</p> : null}
      {!error && (messages ?? []).length === 0 ? <div className="rounded-2xl border border-dashed border-[#d8c9a7] bg-white p-10 text-center text-gray-500">لا توجد رسائل جديدة حتى الآن.</div> : null}
      <section className="grid gap-4">
        {(messages ?? []).map((item) => <article key={item.id} className="rounded-2xl border border-[#e5dcc8] bg-white p-5 shadow-sm"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="mb-0 text-lg font-bold text-[#173d31]">{item.name}</h2><time className="text-xs text-gray-500">{new Date(item.created_at).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })}</time></div><p className="mb-3 text-sm font-semibold text-[#175242]" dir="auto">{item.contact}</p><p className="mb-0 whitespace-pre-wrap text-sm leading-7 text-gray-700">{item.message}</p></article>)}
      </section>
    </main>
  );
}
