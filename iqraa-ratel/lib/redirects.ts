/**
 * تحقق موحّد من مسارات إعادة التوجيه الداخلية.
 *
 * الغرض: منع إعادة التوجيه المفتوحة (open redirect) في كل مكان يقرأ فيه
 * الموقع معامل next. كانت النسخ السابقة تكتفي بشرط startsWith("/")، وهو
 * لا يكفي: المتصفح يعامل "/\\evil.com" كرابط خارجي، وكذلك "/%2F%2Fevil.com"
 * بعد فك الترميز، ومحارف التحكم مثل "\t" و"\n" تُحذف فتصبح "//evil.com".
 *
 * القاعدة: نقبل مساراً داخلياً فقط، بعد رفض محارف التحكم والشرطة المائلة
 * العكسية، ثم نتحقق من أن الرابط النهائي بعد التطبيع يبقى على أصل ثابت.
 */

const INTERNAL_ORIGIN = "https://internal.invalid";
const MAX_LENGTH = 512;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

function isUnsafe(value: string): boolean {
  return (
    !value ||
    value.length > MAX_LENGTH ||
    CONTROL_CHARS.test(value) ||
    value.includes("\\") ||
    !value.startsWith("/") ||
    value.startsWith("//")
  );
}

/** يعيد مساراً داخلياً آمناً، أو fallback عند أي شك. */
export function safeNextPath(value: unknown, fallback = "/dashboard"): string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (isUnsafe(raw)) return fallback;

  // نرفض أيضاً الصيغ المرمّزة التي تتحول إلى رابط خارجي بعد فك الترميز.
  let decoded = raw;
  for (let pass = 0; pass < 2; pass += 1) {
    try {
      decoded = decodeURIComponent(decoded);
    } catch {
      return fallback;
    }
    if (isUnsafe(decoded)) return fallback;
  }

  let url: URL;
  try {
    url = new URL(raw, INTERNAL_ORIGIN);
  } catch {
    return fallback;
  }
  // التحقق النهائي: لا نخرج عن أصل الموقع مهما كان شكل المدخل.
  if (url.origin !== INTERNAL_ORIGIN) return fallback;

  const path = `${url.pathname}${url.search}${url.hash}`;
  return path.startsWith("/") && !path.startsWith("//") ? path : fallback;
}
