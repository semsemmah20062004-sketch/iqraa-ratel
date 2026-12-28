export const SITE = {
  nameAr: "اقرأ ورتّل",
  nameEn: "Iqraa & Ratel",
  teacherAr: "ريهام السنباطي",
  teacherEn: "Reham El-Sonbaty",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "",
  description:
    "منصة اقرأ ورتّل لتعليم تلاوة القرآن الكريم وأحكام التجويد أونلاين مع المعلمة ريهام السنباطي: حصص فردية وجماعية، وتجويد مباشر ومسجّل.",
};

/**
 * يحوّل رقم واتساب إلى صيغة دولية صالحة لرابط wa.me.
 * كان الرابط يضيف "2" دائماً، فيتضاعف كود مصر إذا أُدخل الرقم بصيغة 201xxxxxxxxx.
 */
export function whatsappNumber(raw: string | null | undefined): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("0")) return `20${digits.slice(1)}`;
  if (digits.length === 10 && digits.startsWith("1")) return `20${digits}`;
  return digits;
}

export const NAV = [
  { href: "/", label: "الرئيسية" },
  { href: "/about", label: "من نحن" },
  { href: "/teacher", label: "المعلمة" },
  { href: "/recitation", label: "برامج التلاوة" },
  { href: "/tajweed", label: "برامج التجويد" },
  { href: "/packages", label: "الباقات والأسعار" },
  { href: "/courses", label: "الكورسات المسجّلة" },
];
