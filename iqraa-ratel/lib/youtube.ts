/**
 * أدوات مشتركة لقراءة روابط يوتيوب ومدد الفيديوهات.
 * كانت هذه المنطق مكرراً في ثلاثة ملفات، وبعض النسخ كان يحتوي خطأ في التعابير
 * النمطية يجعل المدة لا تُقرأ أبداً.
 */

const YOUTUBE_HOSTS = [
  "youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
];

const VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

/** يستخرج معرّف الفيديو من روابط watch / youtu.be / embed / shorts / live، أو من معرّف خام. */
export function parseYoutubeId(value: string | null | undefined): string {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (VIDEO_ID_RE.test(raw)) return raw;

  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "");
    let id = "";

    if (host === "youtu.be") {
      id = url.pathname.split("/").filter(Boolean)[0] ?? "";
    } else if (YOUTUBE_HOSTS.includes(host)) {
      id =
        url.searchParams.get("v") ??
        url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/)?.[1] ??
        "";
    }

    return VIDEO_ID_RE.test(id) ? id : "";
  } catch {
    return "";
  }
}

/** يحوّل مدة يوتيوب بصيغة ISO 8601 (مثل PT1H2M3S أو P1DT2H) إلى ثوانٍ. */
export function durationToSeconds(value: string | null | undefined): number | null {
  if (!value) return null;
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(String(value).trim());
  if (!match || match[0] === "P") return null;

  const [, days, hours, minutes, seconds] = match;
  const total =
    Number(days ?? 0) * 86400 +
    Number(hours ?? 0) * 3600 +
    Number(minutes ?? 0) * 60 +
    Number(seconds ?? 0);

  return Number.isFinite(total) ? total : null;
}
