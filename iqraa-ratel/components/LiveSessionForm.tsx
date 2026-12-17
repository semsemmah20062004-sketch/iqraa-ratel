"use client";

import { useState, type FormEvent } from "react";
import { saveLiveSessionAction } from "@/lib/admin-actions";

type Student = { id: string; full_name: string | null; phone: string | null };
type SessionPackage = { id: string; name: string };

const input = "w-full rounded-xl border border-[#d8c9a7] bg-white px-4 py-3 text-sm text-[#17251f] outline-none focus:border-[#175242] focus:ring-2 focus:ring-[#175242]/15";
const label = "grid gap-2 text-sm font-bold text-[#173d31]";

export default function LiveSessionForm({ students, packages }: { students: Student[]; packages: SessionPackage[] }) {
  const [accessType, setAccessType] = useState<"group" | "individual">("group");

  function setBrowserTimezone(event: FormEvent<HTMLFormElement>) {
    const field = event.currentTarget.elements.namedItem("timezone_offset") as HTMLInputElement | null;
    if (field) field.value = String(new Date().getTimezoneOffset());
  }

  return (
    <form action={saveLiveSessionAction} onSubmit={setBrowserTimezone} className="space-y-6 rounded-3xl border border-[#e5dcc8] bg-white p-5 shadow-sm sm:p-8">
      <input type="hidden" name="timezone_offset" defaultValue="0" />
      <label className={label}>1. عنوان الحصة<input name="title" required placeholder="مثال: تجويد سورة الفاتحة" className={input}/></label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={label}>2. تاريخ ووقت الحصة<input name="starts_at" type="datetime-local" required className={input}/><span className="text-xs font-normal text-gray-500">اختاري موعدًا في المستقبل حسب توقيت جهازك.</span></label>
        <label className={label}>3. مدة الحصة<select name="duration_minutes" defaultValue="30" className={input}><option value="30">30 دقيقة</option><option value="45">45 دقيقة</option><option value="60">ساعة</option><option value="90">ساعة ونصف</option></select></label>
      </div>
      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-bold text-[#173d31]">4. اختاري نوع الحصة</legend>
        <label className={accessType === "group" ? "flex cursor-pointer items-center gap-3 rounded-xl border-2 border-[#175242] bg-[#f2f8f2] p-4" : "flex cursor-pointer items-center gap-3 rounded-xl border border-[#e5dcc8] p-4"}>
          <input type="radio" name="access_type" value="group" checked={accessType === "group"} onChange={() => setAccessType("group")} className="h-4 w-4 accent-[#175242]"/>
          <span><strong className="block">حصة جماعية</strong><small className="text-gray-500">للطالبات المشتركات في باقات التلاوة الجماعية أو التجويد المباشر.</small></span>
        </label>
        <label className={accessType === "individual" ? "flex cursor-pointer items-center gap-3 rounded-xl border-2 border-[#175242] bg-[#f2f8f2] p-4" : "flex cursor-pointer items-center gap-3 rounded-xl border border-[#e5dcc8] p-4"}>
          <input type="radio" name="access_type" value="individual" checked={accessType === "individual"} onChange={() => setAccessType("individual")} className="h-4 w-4 accent-[#175242]"/>
          <span><strong className="block">حصة فردية</strong><small className="text-gray-500">لطالب واحد لديه اشتراك تلاوة فردي فعال.</small></span>
        </label>
      </fieldset>
      {accessType === "individual" ? (
        <label className={label}>5. اختاري الطالب صاحب الحصة
          <select name="student_id" required defaultValue="" className={input}>
            <option value="" disabled>اختاري اسم الطالب</option>
            {students.map((student) => <option key={student.id} value={student.id}>{student.full_name || student.phone || "طالب بدون اسم"}</option>)}
          </select>
          {students.length === 0 && <span className="text-xs font-normal text-amber-700">لا يوجد طلاب مسجلون حاليًا.</span>}
        </label>
      ) : (
        <fieldset className="space-y-2">
          <legend className="text-sm font-bold text-[#173d31]">5. اختاري الباقات التي ستحضر الحصة</legend>
          <p className="text-xs text-gray-500">الطالبات المشتركات في الباقات المحددة فقط سيظهر لهن موعد الحصة.</p>
          {packages.length ? packages.map((pkg) => (
            <label key={pkg.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e5dcc8] p-3 text-sm">
              <input type="checkbox" name="package_ids" value={pkg.id} className="h-4 w-4 accent-[#175242]"/>
              {pkg.name}
            </label>
          )) : <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">لا توجد باقات جماعية مفعّلة. فعّلي باقة أولًا من قسم الباقات.</p>}
        </fieldset>
      )}
      <label className={label}>وصف الحصة (اختياري)<textarea name="description" rows={3} placeholder="اكتبي موضوع الحصة باختصار..." className={input}/></label>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[#fffdf7] p-4 text-sm"><input type="checkbox" name="published" defaultChecked className="mt-1 h-4 w-4 accent-[#175242]"/><span><strong className="block text-[#173d31]">إظهار الحصة للطلاب بعد الحفظ</strong><span className="text-xs text-gray-500">أزيلي العلامة لحفظها كمسودة.</span></span></label>
      <button className="w-full rounded-xl bg-[#175242] px-6 py-4 font-bold text-white hover:bg-[#0a2a21]">حفظ الحصة</button>
    </form>
  );
}
