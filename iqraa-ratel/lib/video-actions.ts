"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

function parseYoutubeId(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    let id = "";
    if (host === "youtu.be") {
      id = url.pathname.split("/").filter(Boolean)[0] ?? "";
    } else if (["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) {
      id = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] ?? "";
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}

async function validatePackages(supabase: any, packageIds: string[]) {
  if (!packageIds.length) throw new Error("اختاري باقة واحدة على الأقل.");
  const { data, error } = await supabase
    .from("packages")
    .select("id")
    .in("id", packageIds)
    .eq("active", true)
    .in("category", ["tajweed_recorded", "course"]);
  if (error) throw error;
  if (!data || data.length !== packageIds.length) throw new Error("اختيار الباقات غير صحيح.");
}

export async function updateVideoAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const title = String(fd.get("title") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const youtubeId = parseYoutubeId(String(fd.get("youtube_url") ?? "").trim());
  const thumbnail = String(fd.get("thumbnail_url") ?? "").trim();
  const packageIds = [...new Set(fd.getAll("package_ids").map(String))];

  if (!id || !title || !youtubeId) throw new Error("راجعي عنوان الدرس ورابط يوتيوب.");
  if (thumbnail && !/^https:\/\//i.test(thumbnail)) throw new Error("رابط الصورة يجب أن يبدأ بـ https://");
  await validatePackages(supabase, packageIds);

  const { error } = await supabase.from("videos").update({
    title,
    description,
    provider_video_id: youtubeId,
    thumbnail_url: thumbnail || `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`,
    published: fd.get("published") === "on",
  }).eq("id", id);
  if (error) throw error;

  const { error: removeError } = await supabase.from("video_packages").delete().eq("video_id", id);
  if (removeError) throw removeError;

  const { error: addError } = await supabase.from("video_packages").insert(
    packageIds.map((package_id) => ({ video_id: id, package_id }))
  );
  if (addError) throw addError;

  revalidatePath("/admin/lessons");
  revalidatePath("/tajweed");
}

export async function deleteVideoAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  if (!id) return;
  const { error } = await supabase.from("videos").delete().eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/lessons");
  revalidatePath("/tajweed");
}
