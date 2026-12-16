"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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
    const { data: oldCourse, error: oldCourseError } = await supabase.from("courses").select("package_id").eq("id", id).single();
    if (oldCourseError) throw oldCourseError;
    const { data: linkedVideos, error: linkedError } = await supabase.from("videos").select("id").eq("course_id", id);
    if (linkedError) throw linkedError;
    const { error } = await supabase.from("courses").update(row).eq("id", id);
    if (error) throw error;
    if (oldCourse?.package_id && oldCourse.package_id !== packageId && linkedVideos?.length) {
      const videoIds = linkedVideos.map((video) => video.id);
      const { error: removeOldLinksError } = await supabase.from("video_packages").delete().in("video_id", videoIds).eq("package_id", oldCourse.package_id);
      if (removeOldLinksError) throw removeOldLinksError;
      const { error: addNewLinksError } = await supabase.from("video_packages").upsert(videoIds.map((video_id) => ({ video_id, package_id: packageId })), { onConflict: "video_id,package_id" });
      if (addNewLinksError) throw addNewLinksError;
    }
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

  if (pageToken) throw new Error("قائمة التشغيل أكبر من الحد الآمن للمزامنة في المرة الواحدة (1000 فيديو).");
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
  redirect(`/admin/courses?sync=${matched}&total=${ids.length}`);
}


const CHANNEL_ID = "UCF_m3iEic6-6YQszmu01T6g";

export async function createCoursesFromPlaylistsAction() {
  const { supabase } = await requireAdmin();
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("إعداد YOUTUBE_API_KEY غير موجود في الاستضافة.");

  const { data: packages, error: packageError } = await supabase
    .from("packages").select("id").eq("category", "tajweed_recorded").eq("active", true);
  if (packageError) throw packageError;
  if (!packages || packages.length !== 1) throw new Error("يجب وجود باقة تجويد مسجّل نشطة واحدة فقط لإسناد الكورسات تلقائيًا.");
  const packageId = packages[0].id;

  const channelPlaylists: Array<{ id: string; snippet?: { title?: string; description?: string } }> = [];
  let channelPageToken = "";
  for (let page = 0; page < 20; page++) {
    const channelUrl = new URL("https://www.googleapis.com/youtube/v3/playlists");
    channelUrl.searchParams.set("part", "snippet");
    channelUrl.searchParams.set("channelId", CHANNEL_ID);
    channelUrl.searchParams.set("maxResults", "50");
    channelUrl.searchParams.set("key", key);
    if (channelPageToken) channelUrl.searchParams.set("pageToken", channelPageToken);
    const channelResponse = await fetch(channelUrl, { cache: "no-store", signal: AbortSignal.timeout(20000) });
    const channelBody = await channelResponse.json();
    if (!channelResponse.ok) throw new Error(channelBody?.error?.message || "تعذر جلب قوائم تشغيل القناة.");
    channelPlaylists.push(...(channelBody.items ?? []));
    channelPageToken = channelBody.nextPageToken ?? "";
    if (!channelPageToken) break;
  }
  if (channelPageToken) throw new Error("عدد قوائم التشغيل كبير جدًا؛ لم نكمل حتى لا ننشئ كورسات ناقصة.");
  if (!channelPlaylists.length) throw new Error("لم يتم العثور على قوائم تشغيل عامة في القناة.");

  let created = 0;
  let linked = 0;
  let skipped = 0;
  for (const playlist of channelPlaylists) {
    const playlistId = playlist.id;
    let courseId: string;
    const { data: existingSource, error: sourceLookupError } = await supabase
      .from("course_sources").select("course_id").eq("youtube_playlist_id", playlistId).maybeSingle();
    if (sourceLookupError) throw sourceLookupError;
    if (existingSource?.course_id) {
      courseId = existingSource.course_id;
    } else {
      const { data: course, error: createError } = await supabase.from("courses").insert({
        title: playlist.snippet?.title || "كورس تجويد",
        description: playlist.snippet?.description || "",
        package_id: packageId,
        published: false,
        price_approved: false,
      }).select("id").single();
      if (createError || !course) throw createError || new Error("تعذر إنشاء الكورس.");
      courseId = course.id;
      const { error: sourceError } = await supabase.from("course_sources").insert({
        course_id: courseId, youtube_playlist_id: playlistId,
      });
      if (sourceError) throw sourceError;
      created++;
    }

    const ids: string[] = [];
    let pageToken = "";
    for (let page = 0; page < 20; page++) {
      const itemsUrl = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
      itemsUrl.searchParams.set("part", "contentDetails");
      itemsUrl.searchParams.set("playlistId", playlistId);
      itemsUrl.searchParams.set("maxResults", "50");
      itemsUrl.searchParams.set("key", key);
      if (pageToken) itemsUrl.searchParams.set("pageToken", pageToken);
      const response = await fetch(itemsUrl, { cache: "no-store", signal: AbortSignal.timeout(20000) });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error?.message || "تعذر قراءة فيديوهات قائمة التشغيل.");
      ids.push(...(body.items ?? []).map((item: any) => item.contentDetails?.videoId).filter(Boolean));
      pageToken = body.nextPageToken ?? "";
      if (!pageToken) break;
    }
    if (pageToken) throw new Error("إحدى قوائم التشغيل تتجاوز 1000 فيديو.");
    for (let start = 0; start < ids.length; start += 100) {
      const batch = ids.slice(start, start + 100);
      const { data: videos, error: videosError } = await supabase.from("videos")
        .select("id,provider_video_id,course_id").in("provider_video_id", batch);
      if (videosError) throw videosError;
      const rows = videos ?? [];
      for (const video of rows) {
        if (video.course_id && video.course_id !== courseId) { skipped++; continue; }
        const position = start + batch.indexOf(video.provider_video_id ?? "") + 1;
        const { error: updateError } = await supabase.from("videos")
          .update({ course_id: courseId, position }).eq("id", video.id);
        if (updateError) throw updateError;
        const { error: linkError } = await supabase.from("video_packages").upsert(
          { video_id: video.id, package_id: packageId }, { onConflict: "video_id,package_id" }
        );
        if (linkError) throw linkError;
        linked++;
      }
    }
  }
  revalidatePath("/admin/courses");
  revalidatePath("/tajweed");
  redirect(`/admin/courses?created=${created}&linked=${linked}&playlists=${channelPlaylists.length}&skipped=${skipped}`);
}
