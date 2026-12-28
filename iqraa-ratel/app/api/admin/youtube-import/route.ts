import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { durationToSeconds } from "@/lib/youtube";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CHANNEL_ID = "UCF_m3iEic6-6YQszmu01T6g";
const API = "https://www.googleapis.com/youtube/v3";

/**
 * تحقّق صريح من صلاحية المعلمة.
 * requireAdmin() الخاصة بالصفحات تستخدم notFound() وهي غير مناسبة لمعالج API:
 * كانت الاستجابة تعود 500 برسالة داخلية بدل 401/403.
 */
async function requireAdminApi() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return { error: NextResponse.json({ error: "سجّل الدخول أولاً." }, { status: 401 }) };
  }
  const { data: profile } = await supabase
    .from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") {
    return { error: NextResponse.json({ error: "هذه العملية متاحة للمعلمة فقط." }, { status: 403 }) };
  }
  return { supabase };
}

async function youtube(path: string, params: Record<string, string>) {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("متغير YOUTUBE_API_KEY غير مضبوط في إعدادات الاستضافة.");
  const url = new URL(`${API}/${path}`);
  Object.entries({ ...params, key }).forEach(([k, v]) => url.searchParams.set(k, v));
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.message || "تعذر الاتصال بيوتيوب.");
  return data;
}

// Each request handles one YouTube page (up to 50 videos) to avoid serverless timeouts.
export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if ("error" in auth) return auth.error;
  const { supabase } = auth;

  try {
    let pageToken = "";
    try {
      const body = await request.json();
      pageToken = typeof body?.pageToken === "string" ? body.pageToken : "";
    } catch {
      // First page: an empty request body is valid.
    }

    const channel = await youtube("channels", {
      part: "contentDetails", id: CHANNEL_ID,
    });
    const uploadsId = channel.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsId) throw new Error("لم يتم العثور على قائمة فيديوهات القناة.");

    const page = await youtube("playlistItems", {
      part: "contentDetails,snippet", playlistId: uploadsId,
      maxResults: "50", ...(pageToken ? { pageToken } : {}),
    });
    const ids = (page.items ?? [])
      .map((item: any) => item.contentDetails?.videoId)
      .filter(Boolean) as string[];

    if (!ids.length) {
      return NextResponse.json({ success: true, scanned: 0, inserted: 0, updated: 0, nextPageToken: page.nextPageToken ?? null });
    }

    const details = await youtube("videos", {
      part: "snippet,contentDetails", id: ids.join(","),
    });
    const rows = (details.items ?? []).map((item: any) => {
      const videoId = item.id as string;
      const snippet = item.snippet ?? {};
      const thumbnail = snippet.thumbnails?.maxres?.url
        || snippet.thumbnails?.high?.url
        || snippet.thumbnails?.medium?.url
        || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
      return {
        title: String(snippet.title ?? "درس بدون عنوان").slice(0, 200),
        description: String(snippet.description ?? "").slice(0, 5000),
        category: "tajweed",
        provider_video_id: videoId,
        thumbnail_url: thumbnail,
        duration_seconds: durationToSeconds(item.contentDetails?.duration),
        source: "youtube",
        youtube_published_at: snippet.publishedAt ?? null,
      };
    });

    const { data: existingRows, error: findError } = await supabase
      .from("videos")
      .select("id,provider_video_id")
      .in("provider_video_id", rows.map((row: any) => row.provider_video_id));
    if (findError) throw findError;

    const existingByVideoId = new Map(
      (existingRows ?? []).map((row: any) => [row.provider_video_id, row.id])
    );
    const newRows = rows.filter((row: any) => !existingByVideoId.has(row.provider_video_id));
    const oldRows = rows.filter((row: any) => existingByVideoId.has(row.provider_video_id));

    if (newRows.length) {
      const { error } = await supabase.from("videos")
        .insert(newRows.map((row: any) => ({ ...row, published: false })));
      if (error) throw error;
    }

    const updateResults = await Promise.all(oldRows.map((row: any) =>
      supabase.from("videos").update(row)
        .eq("id", existingByVideoId.get(row.provider_video_id))
    ));
    const updateError = updateResults.find((result: any) => result.error)?.error;
    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      scanned: rows.length,
      inserted: newRows.length,
      updated: oldRows.length,
      nextPageToken: page.nextPageToken ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "حدث خطأ أثناء الاستيراد.";
    console.error("youtube-import failed:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
