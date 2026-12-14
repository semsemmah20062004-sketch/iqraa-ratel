// الأسعار المبدئية. في المرحلة التالية تُقرأ من قاعدة البيانات وتُعدَّل من لوحة المعلمة.
export type PackageItem = { name: string; detail?: string; price: number };
export type PackageGroup = { id: string; title: string; note?: string; items: PackageItem[] };

export const PACKAGE_GROUPS: PackageGroup[] = [
  {
    id: "recitation-individual",
    title: "التلاوة الفردية",
    note: "مدة الحصة الفردية 30 دقيقة",
    items: [
      { name: "حصة واحدة", price: 80 },
      { name: "4 حصص", price: 280 },
      { name: "8 حصص", price: 480 },
    ],
  },
  {
    id: "recitation-group",
    title: "التلاوة الجماعية",
    items: [{ name: "الحصة", price: 50 }],
  },
  {
    id: "tajweed",
    title: "التجويد",
    items: [
      { name: "التجويد المسجّل", price: 50 },
      { name: "التجويد المباشر", price: 80 },
    ],
  },
];
