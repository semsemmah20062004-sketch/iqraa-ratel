import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHANNEL_ID = "UCF_m3iEic6-6YQszmu01T6g";
const API = "https://www.googleapis.com/youtube/v3";

function durationToSeconds(value: string | undefined): number | null {
  if (!value) return null;
  const match = value.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return null;
  return Number(match[1] || 0) * 3600
    + Number(match[2] || 0) * 60
    + Number(match[3] || 0);
}

async function youtube(path: string, params: Record<string, string>) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("متغير YOUTUBE_API_KEY غير مضبوط في إعدادات الاستضافة.");
  const url = new URL(`${API}/${path}`);
  Object.entries({ ...params, key }).forEach(([k, v]) => url.searchParams.set(k, v));
  const response = await fetch(url, { cache: "no-store" });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.message || "تعذر الاتصال بيوتيوب.");
  return data;
}

export async function POST() {
  try {
    const { supabase } = await requireAdmin();
    const channel = await youtube("channels", {
      part: "contentDetails", id: CHANNEL_ID,
    });
    const uploadsId = channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsId) throw new Error("لم يتم العثور على قائمة فيديوهات القناة.");

    let pageToken = "";
    let scanned = 0;
    let inserted = 0;
    let updated = 0;

    do {
      const page = await youtube("playlistItems", {
        part: "contentDetails,snippet", playlistId: uploadsId,
        maxResults: "50", ...(pageToken ? { pageToken } : {}),
      });
      const ids = (page.items ?? []).map((item: any) => item.contentDetails?.videoId).filter(Boolean);
      if (ids.length) {
        const details = await youtube("videos", {
          part: "snippet,contentDetails", id: ids.join(","),
        });
        for (const item of details.items ?? []) {
          const videoId = item.id as string;
          const snippet = item.snippet ?? {};
          const thumbnail = snippet.thumbnails?.maxres?.url
            || snippet.thumbnails?.high?.url
            || snippet.thumbnails?.medium?.url
            || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
          const row = {
            title: String(snippet.title ?? "درس بدون عنوان").slice(0, 200),
            description: String(snippet.description ?? "").slice(0, 5000),
            category: "tajweed",
            provider_video_id: videoId,
            thumbnail_url: thumbnail,
            duration_seconds: durationToSeconds(item.contentDetails?.duration),
            source: "youtube",
            youtube_published_at: snippet.publishedAt ?? null,
          };
          const { data: existing, error: findError } = await supabase
            .from("videos").select("id").eq("provider_video_id", videoId).maybeSingle();
          if (findError) throw findError;
          if (existing) {
            const { error } = await supabase.from("videos").update(row).eq("id", existing.id);
            if (error) throw error;
            updated++;
          } else {
            const { error } = await supabase.from("videos").insert({ ...row, published: false });
            if (error) throw error;
            inserted++;
          }
          scanned++;
        }
      }
      pageToken = page.nextPageToken ?? "";
    } while (pageToken);

    return NextResponse.json({
      success: true, scanned, inserted, updated,
      message: `تمت مراجعة ${scanned} فيديو. الجديد: ${inserted} مسودة، والمحدّث: ${updated}.`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "حدث خطأ أثناء الاستيراد.";
    const status = /admin|unauthorized|auth|تسجيل|صلاحية/i.test(message) ? 403 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
