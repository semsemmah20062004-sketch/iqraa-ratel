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

export const NAV = [
  { href: "/", label: "الرئيسية" },
  { href: "/about", label: "من نحن" },
  { href: "/teacher", label: "المعلمة" },
  { href: "/recitation", label: "برامج التلاوة" },
  { href: "/tajweed", label: "برامج التجويد" },
  { href: "/packages", label: "الباقات والأسعار" },
  { href: "/courses", label: "الكورسات المسجّلة" },
];
