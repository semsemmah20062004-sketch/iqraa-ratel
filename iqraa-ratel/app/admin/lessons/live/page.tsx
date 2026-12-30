import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import CancelLiveSessionButton from "@/components/CancelLiveSessionButton";
import RestoreLiveSessionButton from "@/components/RestoreLiveSessionButton";
import CompleteLiveSessionButton from "@/components/CompleteLiveSessionButton";

export const dynamic = "force-dynamic";
export default async function AdminLiveSessionsPage({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const { created } = await searchParams;
  const { supabase } = await requireAdmin();
  const { data: sessions, error } = await supabase.from("live_sessions")
    .select("id,title,description,starts_at,duration_minutes,published,status,cancel_reason,cancelled_at")
    .order("starts_at", { ascending: true });
  const rows = sessions ?? [];
  const now = Date.now();
  // "القادمة" تعني ما لم يبدأ بعد فقط، حتى لا تُحسب حصص مضى وقتها ضمن القادمة.
  const upcoming = rows.filter((s) => s.status === "scheduled" && new Date(s.starts_at).getTime() >= now);
  const cancelled = rows.filter((s) => s.status === "cancelled");
  const completed = rows.filter((s) => s.status === "completed");
  const pastOpen = rows.filter((s) => s.status === "scheduled" && new Date(s.starts_at).getTime() + Number(s.duration_minutes ?? 0) * 60_000 <= now).length;
  return (
    <main dir="rtl" className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><Link href="/admin/lessons" className="mb-3 inline-block text-sm font-semibold text-[#175242]">← إدارة الدروس</Link><h1 className="mb-2 text-3xl font-bold text-[#173d31]">الحصص المباشرة</h1><p className="mb-0 text-sm text-gray-500">إدارة المواعيد ومتابعة الحصص القادمة والملغاة والمكتملة.</p></div>
        <Link href="/admin/lessons/live/new" className="rounded-xl bg-[#175242] px-6 py-3 font-bold text-white hover:bg-[#0a2a21]">＋ إضافة حصة جديدة</Link>
      </div>
      {created === "1" && <div role="status" className="rounded-2xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-800">تم حفظ الحصة بنجاح.</div>}
      {error ? <p className="rounded-xl bg-red-50 p-4 text-red-700">تعذّر تحميل الحصص. حدّث الصفحة وحاول مرة أخرى.</p> : <>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#e5dcc8] bg-white p-4"><p className="mb-1 text-sm text-gray-500">الحصص القادمة</p><strong className="text-2xl text-[#175242]">{upcoming.length}</strong></div>
          <div className="rounded-2xl border border-[#e5dcc8] bg-white p-4"><p className="mb-1 text-sm text-gray-500">الحصص المكتملة</p><strong className="text-2xl text-[#175242]">{completed.length}</strong></div>
          <div className="rounded-2xl border border-[#e5dcc8] bg-white p-4"><p className="mb-1 text-sm text-gray-500">الحصص الملغاة</p><strong className="text-2xl text-[#9a4b37]">{cancelled.length}</strong></div>
        </div>
        {pastOpen > 0 && <div role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">عدد الحصص المجدولة التي مضى وقتها ولم تُغلق بعد: {pastOpen}. سجّليها كمكتملة من البطاقات أدناه حتى تعكس القوائم حالتها الحقيقية.</div>}
        {rows.length === 0 && <div className="rounded-2xl border border-dashed border-[#d8c9a7] bg-white p-10 text-center"><p className="mb-2 text-lg font-bold text-[#173d31]">لسه مفيش حصص مضافة</p><p className="mb-5 text-sm text-gray-500">ابدأ بإضافة أول حصة مباشرة.</p><Link href="/admin/lessons/live/new" className="inline-flex rounded-xl bg-[#175242] px-6 py-3 font-bold text-white">إضافة أول حصة</Link></div>}
        {rows.length > 0 && <div className="grid gap-4 md:grid-cols-2">{rows.map((s) => {
          const isCancelled = s.status === "cancelled";
          const isCompleted = s.status === "completed";
          const endsAt = new Date(s.starts_at).getTime() + Number(s.duration_minutes ?? 0) * 60_000;
          const isPast = !isCancelled && !isCompleted && endsAt <= now;
          return <article key={s.id} className="rounded-2xl border border-[#e5dcc8] bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-start justify-between gap-3"><h2 className="mb-0 text-lg font-bold text-[#173d31]">{s.title}</h2><span className={isCancelled ? "rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-800" : isCompleted ? "rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700" : isPast ? "rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800" : "rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-800"}>{isCancelled ? "ملغاة" : isCompleted ? "مكتملة" : isPast ? "وقتها فات — لم تُغلق" : s.published ? "ظاهرة للطلاب" : "مسودة"}</span></div>
            <p className="mb-2 text-sm text-gray-600">{new Date(s.starts_at).toLocaleString("ar-EG", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Cairo" })}</p>
            <p className="mb-4 text-sm text-gray-500">المدة: {s.duration_minutes} دقيقة</p>
            {isCancelled && <><p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">تم الإلغاء{ s.cancel_reason ? `: ${s.cancel_reason}` : "" }{s.cancelled_at ? ` — ${new Date(s.cancelled_at).toLocaleDateString("ar-EG")}` : ""}</p><RestoreLiveSessionButton sessionId={s.id} /></>}
            {!isCancelled && !isCompleted && <div className="flex flex-wrap items-center gap-2"><Link href={`/live/${s.id}`} className="inline-flex rounded-xl bg-[#175242] px-5 py-2.5 text-sm font-bold text-white">فتح غرفة الحصة</Link>{isPast && <CompleteLiveSessionButton sessionId={s.id}/>}<CancelLiveSessionButton sessionId={s.id}/></div>}
          </article>;
        })}</div>}
      </>}
    </main>
  );
}
