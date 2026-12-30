import { createClient } from "@/lib/supabase/server";
import { PACKAGE_GROUPS } from "@/lib/packages";

export type DbPackage = {
  id: string | null;
  category: string;
  name: string;
  description: string;
  price_egp: number;
  sessions: number | null;
  session_minutes: number | null;
};

export const CATEGORY_TITLES: Record<string, string> = {
  recitation_individual: "التلاوة الفردية",
  recitation_group: "التلاوة الجماعية",
  tajweed_recorded: "التجويد المسجّل",
  tajweed_live: "التجويد المباشر",
  course: "قوائم تشغيل التجويد",
};

const STATIC_CATS = ["recitation_individual", "recitation_group", "tajweed_recorded", "tajweed_live", "course"];

function fallback(): DbPackage[] {
  const out: DbPackage[] = [];
  PACKAGE_GROUPS.forEach((g) =>
    g.items.forEach((i) =>
      out.push({
        id: null,
        category: g.id === "recitation-individual" ? "recitation_individual"
          : g.id === "recitation-group" ? "recitation_group"
          : i.name.includes("مباشر") ? "tajweed_live" : "tajweed_recorded",
        name: i.name, description: "", price_egp: i.price, sessions: null, session_minutes: null,
      })
    )
  );
  return out;
}

/** الباقات الفعّالة من قاعدة البيانات؛ وإن لم تتوفر الإعدادات تُعرض الأسعار المبدئية بدون روابط اشتراك. */
export async function getPackages(): Promise<DbPackage[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return fallback();
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("packages")
      .select("id, category, name, description, price_egp, sessions, session_minutes")
      .eq("active", true)
      .neq("category", "tajweed_recorded")
      .order("sort_order");
    if (error || !data || data.length === 0) return fallback();
    return data.map((p) => ({ ...p, price_egp: Number(p.price_egp) }));
  } catch {
    return fallback();
  }
}

export function groupPackages(list: DbPackage[]) {
  return STATIC_CATS.map((c) => ({
    category: c,
    title: CATEGORY_TITLES[c],
    items: list.filter((p) => p.category === c),
  })).filter((g) => g.items.length > 0);
}

/** صيغة عربية سليمة لعدد الدروس: درس واحد / درسان / 8 دروس / 15 درسًا. */
export function lessonsLabel(count: number): string {
  const n = Math.max(0, Math.round(count));
  if (n === 0) return "بدون دروس";
  if (n === 1) return "درس واحد";
  if (n === 2) return "درسان";
  if (n <= 10) return `${n} دروس`;
  return `${n} درسًا`;
}
