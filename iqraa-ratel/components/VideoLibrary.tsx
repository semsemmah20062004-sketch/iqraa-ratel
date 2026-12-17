"use client";

import { useMemo, useState } from "react";
import { updateVideoAction, deleteVideoAction } from "@/lib/video-actions";

type Video = {
  id: string;
  title: string;
  provider_video_id: string;
  thumbnail_url?: string | null;
  description?: string | null;
  published: boolean;
};
type Package = { id: string; name: string };
type VideoPackage = { video_id: string; package_id: string };

const inputClass = "w-full min-w-0 rounded-xl border border-[#d8c9a7] bg-white px-4 py-3 text-sm text-[#17251f] outline-none transition focus:border-[#175242] focus:ring-2 focus:ring-[#175242]/15";
const labelClass = "grid gap-2 text-sm font-semibold text-[#173d31]";
const checkClass = "flex cursor-pointer items-start gap-3 rounded-xl border border-[#e5dcc8] bg-[#fffdf7] p-3 text-sm leading-6 transition hover:border-[#b8955a]";

export default function VideoLibrary({ videos, videoPackages, packages }: {
  videos: Video[];
  videoPackages: VideoPackage[];
  packages: Package[];
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const filtered = useMemo(() => videos.filter((video) => {
    const matchesText = video.title.toLocaleLowerCase("ar").includes(query.trim().toLocaleLowerCase("ar"));
    const matchesStatus = status === "all" || (status === "published" ? video.published : !video.published);
    return matchesText && matchesStatus;
  }), [videos, query, status]);

  return (
    <div className="mt-5 space-y-4">
      <div className="grid gap-3 rounded-2xl border border-[#e5ece4] bg-[#f7faf6] p-4 md:grid-cols-[1fr_190px_auto] md:items-end">
        <label className={labelClass}>ابحثي باسم الدرس
          <input value={query} onChange={(e) => setQuery(e.target.value)} type="search" placeholder="مثال: أحكام النون الساكنة..." className={inputClass} />
        </label>
        <label className={labelClass}>حالة النشر
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
            <option value="all">كل الدروس</option>
            <option value="published">منشورة</option>
            <option value="draft">مسودات</option>
          </select>
        </label>
        <p className="mb-3 text-sm font-bold text-[#175242]">عرض {filtered.length} من {videos.length} درس</p>
      </div>
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d8c9a7] bg-[#fffdf7] p-8 text-center text-sm text-gray-500">مفيش دروس مطابقة للبحث. جرّبي كلمة تانية أو غيّري حالة النشر.</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((video) => {
            const selectedPackageIds = videoPackages.filter((vp) => vp.video_id === video.id).map((vp) => vp.package_id);
            return (
              <details key={video.id} className="group rounded-2xl border border-[#e5dcc8] bg-white p-4 transition hover:border-[#c9d9ca]">
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 font-bold text-[#173d31]">{video.title}</span>
                  <span className={video.published ? "rounded-full bg-[#e3ece4] px-3 py-1 text-xs font-bold text-[#175242]" : "rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800"}>{video.published ? "منشور للطلاب" : "مسودة"}</span>
                  <span className="text-xs font-semibold text-[#9a7944] group-open:hidden">تعديل</span>
                  <span className="hidden text-xs font-semibold text-[#9a7944] group-open:inline">إغلاق</span>
                </summary>
                <div className="mt-5 border-t border-[#eee5d4] pt-4">
                  <form action={updateVideoAction} className="space-y-4">
                    <input type="hidden" name="id" value={video.id} />
                    <div className="grid gap-4 md:grid-cols-2">
                      <label className={labelClass}>عنوان الدرس
                        <input name="title" required defaultValue={video.title} className={inputClass} />
                      </label>
                      <label className={labelClass}>رابط يوتيوب
                        <input name="youtube_url" type="url" required defaultValue={`https://www.youtube.com/watch?v=${video.provider_video_id}`} className={inputClass} />
                      </label>
                      <label className={labelClass}>رابط الصورة
                        <input name="thumbnail_url" type="url" defaultValue={video.thumbnail_url ?? ""} className={inputClass} />
                      </label>
                    </div>
                    <label className={labelClass}>وصف الدرس
                      <textarea name="description" rows={2} defaultValue={video.description ?? ""} className={inputClass} />
                    </label>
                    <fieldset className="space-y-2">
                      <legend className="font-bold text-[#173d31]">الباقات المسموح لها</legend>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {packages.map((p) => (
                          <label key={p.id} className={checkClass}>
                            <input type="checkbox" name="package_ids" value={p.id} defaultChecked={selectedPackageIds.includes(p.id)} className="mt-1 h-4 w-4 accent-[#175242]" />
                            <span>{p.name}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eee5d4] pt-4">
                      <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" name="published" defaultChecked={video.published} className="h-4 w-4 accent-[#175242]" />نشر الدرس للطلاب</label>
                      <button className="rounded-xl bg-[#175242] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#0a2a21]">حفظ التعديلات</button>
                    </div>
                  </form>
                  <form action={deleteVideoAction} className="mt-3">
                    <input type="hidden" name="id" value={video.id} />
                    <button className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">حذف الدرس</button>
                  </form>
                </div>
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}
