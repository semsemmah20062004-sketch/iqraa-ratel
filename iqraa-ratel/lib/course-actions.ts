"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

const PLAYLIST_RE = /^PL[a-zA-Z0-9_-]{10,}$/;

export async function saveCourseAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "").trim();
  const title = String(fd.get("title") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const packageId = String(fd.get("package_id") ?? "").trim();
  const coverUrl = String(fd.get("cover_url") ?? "").trim();
  const published = fd.get("published") === "on";

  if (title.length < 2 || title.length > 200) throw new Error("عنوان الكورس يجب أن يكون بين حرفين و200 حرف.");
  if (coverUrl && !/^https:\/\//i.test(coverUrl)) throw new Error("رابط الصورة يجب أن يبدأ بـ https://");

  const { data: pkg, error: pkgError } = await supabase
    .from("packages").select("id,category,active").eq("id", packageId).single();
  if (pkgError || !pkg || pkg.category !== "tajweed_recorded" || !pkg.active) {
    throw new Error("اختاري باقة تجويد مسجّل نشطة.");
  }

  const row = {
    title, description, package_id: packageId,
    cover_url: coverUrl || null, published,
    price_approved: false,
  };

  if (id) {
    const { error } = await supabase.from("courses").update(row).eq("id", id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("courses").insert(row);
    if (error) throw error;
  }

  revalidatePath("/admin/courses");
  revalidatePath("/tajweed");
}

export async function syncCoursePlaylistAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  const courseId = String(fd.get("course_id") ?? "").trim();
  const playlistId = String(fd.get("playlist_id") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(courseId) || !PLAYLIST_RE.test(playlistId)) {
    throw new Error("معرّف الكورس أو قائمة التشغيل غير صحيح.");
  }

  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("إعداد YOUTUBE_API_KEY غير موجود في الاستضافة.");

  const { data: course, error: courseError } = await supabase
    .from("courses").select("id,package_id").eq("id", courseId).single();
  if (courseError || !course?.package_id) throw new Error("احفظي الكورس واختاري باقته أولاً.");

  const ids: string[] = [];
  let pageToken = "";
  for (let page = 0; page < 20; page++) {
    const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    url.searchParams.set("part", "contentDetails");
    url.searchParams.set("playlistId", playlistId);
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("key", key);
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20000) });
    const body = await response.json();
    if (!response.ok) throw new Error(body?.error?.message || "تعذر قراءة قائمة تشغيل يوتيوب.");
    ids.push(...(body.items ?? []).map((item: any) => item.contentDetails?.videoId).filter(Boolean));
    pageToken = body.nextPageToken ?? "";
    if (!pageToken) break;
  }

  if (!ids.length) throw new Error("قائمة التشغيل لا تحتوي على فيديوهات عامة قابلة للاستيراد.");
  let matched = 0;
  for (let start = 0; start < ids.length; start += 100) {
    const batch = ids.slice(start, start + 100);
    const { data: videos, error } = await supabase
      .from("videos").select("id,provider_video_id,course_id")
      .in("provider_video_id", batch);
    if (error) throw error;
    const rows = videos ?? [];
    const conflicts = rows.filter((video) => video.course_id && video.course_id !== courseId);
    if (conflicts.length) throw new Error("بعض فيديوهات القائمة مرتبطة بكورس آخر. افصليها من الكورس الآخر أولاً.");
    if (!rows.length) continue;
    const positionById = new Map(batch.map((videoId, index) => [videoId, start + index + 1]));
    for (const video of rows) {
      const { error: updateError } = await supabase.from("videos")
        .update({ course_id: courseId, position: positionById.get(video.provider_video_id ?? "") ?? 0 })
        .eq("id", video.id);
      if (updateError) throw updateError;
    }
    const links = rows.map((video) => ({ video_id: video.id, package_id: course.package_id }));
    const { error: linkError } = await supabase.from("video_packages").upsert(links, { onConflict: "video_id,package_id" });
    if (linkError) throw linkError;
    matched += rows.length;
  }

  const { error: sourceError } = await supabase.from("course_sources").upsert(
    { course_id: courseId, youtube_playlist_id: playlistId },
    { onConflict: "course_id" }
  );
  if (sourceError) throw sourceError;

  revalidatePath("/admin/courses");
  revalidatePath("/admin/lessons");
  revalidatePath("/tajweed");
  console.info(`Playlist ${playlistId}: ${matched}/${ids.length} existing videos linked to course ${courseId}.`);
}
