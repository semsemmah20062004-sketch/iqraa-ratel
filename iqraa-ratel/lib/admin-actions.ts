"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";

const CATS = ["recitation_individual", "recitation_group", "tajweed_recorded", "tajweed_live"];
const num = (v: FormDataEntryValue | null) => (v === null || String(v).trim() === "" ? null : Number(v));

export async function savePackageAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const price = Number(fd.get("price_egp"));
  const category = String(fd.get("category") ?? "");
  const name = String(fd.get("name") ?? "").trim();
  if (!name || !(price >= 0) || !CATS.includes(category)) return;
  const sessions = num(fd.get("sessions"));
  const row = {
    name, category, price_egp: price,
    sessions: sessions && sessions > 0 ? Math.floor(sessions) : null,
    session_minutes: num(fd.get("session_minutes")),
    description: String(fd.get("description") ?? "").trim(),
    active: fd.get("active") === "on",
    sort_order: Number(fd.get("sort_order") ?? 0) || 0,
  };
  if (id) await supabase.from("packages").update(row).eq("id", id);
  else await supabase.from("packages").insert(row);
  revalidatePath("/", "layout");
}

export async function reviewPaymentAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const decision = String(fd.get("decision") ?? "");
  if (!id || !["approved", "rejected"].includes(decision)) return;
  const note = String(fd.get("note") ?? "").trim() || null;
  await supabase.from("payments").update({ status: decision, admin_note: note }).eq("id", id).eq("status", "pending");
  revalidatePath("/admin/payments");
  revalidatePath("/admin");
}

export async function saveSubscriptionAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  if (!id) return;
  const total = num(fd.get("sessions_total"));
  const used = Number(fd.get("sessions_used") ?? 0);
  await supabase.from("subscriptions").update({
    active: fd.get("active") === "on",
    sessions_total: total && total > 0 ? Math.floor(total) : null,
    sessions_used: used >= 0 ? Math.floor(used) : 0,
  }).eq("id", id);
  revalidatePath("/admin/students");
}

export async function saveSettingsAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  const rows = ["instapay", "instapay_name", "whatsapp"].map((key) => ({
    key, value: String(fd.get(key) ?? "").trim().slice(0, 200),
  }));
  await supabase.from("settings").upsert(rows);
  revalidatePath("/", "layout");
}
