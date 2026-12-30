
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { normalizeJaasAppId, normalizeJaasKeyId } from "@/lib/jaas-token";
import { parseYoutubeId } from "@/lib/youtube";
import { isUuid } from "@/lib/validation";

const CATS = ["recitation_individual", "recitation_group", "tajweed_recorded", "tajweed_live", "course"];

const num = (v: FormDataEntryValue | null) =>
  v === null || String(v).trim() === "" ? null : Number(v);

export async function savePackageAction(fd: FormData) {
  const { supabase } = await requireAdmin();

  const id = String(fd.get("id") ?? "");
  const price = Number(fd.get("price_egp"));
  const category = String(fd.get("category") ?? "");
  const name = String(fd.get("name") ?? "").trim();

  if (!name || !(price >= 0) || !CATS.includes(category)) return;

  const sessions = num(fd.get("sessions"));

  const row = {
    name,
    category,
    price_egp: price,
    sessions: sessions && sessions > 0 ? Math.floor(sessions) : null,
    session_minutes: num(fd.get("session_minutes")),
    description: String(fd.get("description") ?? "").trim(),
    active: fd.get("active") === "on",
    sort_order: Number(fd.get("sort_order") ?? 0) || 0,
  };

  if (id) {
    await supabase.from("packages").update(row).eq("id", id);
  } else {
    await supabase.from("packages").insert(row);
  }

  revalidatePath("/", "layout");
}

export async function reviewPaymentAction(fd: FormData) {
  const { supabase } = await requireAdmin();

  const id = String(fd.get("id") ?? "");
  const decision = String(fd.get("decision") ?? "");

  if (!isUuid(id)) {
    throw new Error("رقم طلب الدفع غير صالح.");
  }

  if (!["approved", "rejected"].includes(decision)) {
    throw new Error("قرار المراجعة غير صالح.");
  }

  const note = String(fd.get("note") ?? "").trim() || null;

  const { data, error } = await supabase
    .from("payments")
    .update({
      status: decision,
      admin_note: note,
    })
    .eq("id", id)
    .eq("status", "pending")
    .select("id, status");

  if (error) {
    throw new Error(`فشل تحديث الدفع: ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new Error("لم يتم تعديل الطلب. راجع حالة الطلب وصلاحيات الحساب.");
  }

  revalidatePath("/admin/payments");
  revalidatePath("/admin");
  revalidatePath("/subscriptions");
}

export async function saveSubscriptionAction(fd: FormData) {
  const { supabase } = await requireAdmin();

  const id = String(fd.get("id") ?? "");
  if (!id) return;

  const total = num(fd.get("sessions_total"));
  const used = Number(fd.get("sessions_used") ?? 0);

  await supabase
    .from("subscriptions")
    .update({
      active: fd.get("active") === "on",
      sessions_total: total && total > 0 ? Math.floor(total) : null,
      sessions_used: used >= 0 ? Math.floor(used) : 0,
    })
    .eq("id", id);

  revalidatePath("/admin/students");
}

export async function saveSettingsAction(fd: FormData) {
  const { supabase } = await requireAdmin();

  const rows = ["instapay", "instapay_name", "whatsapp"].map((key) => ({
    key,
    value: String(fd.get(key) ?? "").trim().slice(0, 200),
  }));

  await supabase.from("settings").upsert(rows);

  revalidatePath("/", "layout");
}

export async function saveVideoAction(fd: FormData) {
  const { supabase } = await requireAdmin();

  const title = String(fd.get("title") ?? "").trim();
  const description = String(fd.get("description") ?? "").trim();
  const youtubeUrl = String(fd.get("youtube_url") ?? "").trim();
  const thumbnailUrl = String(fd.get("thumbnail_url") ?? "").trim();
  const packageIds = [...new Set(fd.getAll("package_ids").map(String))];

  if (!title || !youtubeUrl || !packageIds.length) {
    throw new Error("أكمل بيانات الدرس واختر الباقة.");
  }

  const videoId = parseYoutubeId(youtubeUrl);

  if (!videoId) {
    throw new Error("تأكد من إدخال رابط فيديو يوتيوب صحيح.");
  }

  if (thumbnailUrl && !/^https:\/\//i.test(thumbnailUrl)) {
    throw new Error("رابط الصورة يجب أن يبدأ بـ https://");
  }

  const { data: allowedPackages, error: packageError } = await supabase
    .from("packages")
    .select("id")
    .in("id", packageIds)
    .eq("active", true)
    .in("category", ["tajweed_recorded", "course"]);

  if (packageError) throw packageError;

  if (!allowedPackages || allowedPackages.length !== packageIds.length) {
    throw new Error("اختيار الباقات غير صحيح.");
  }

  const { data: video, error } = await supabase
    .from("videos")
    .insert({
      title,
      description,
      category: "tajweed",
      provider_video_id: videoId,
      thumbnail_url:
        thumbnailUrl || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
      published: fd.get("published") === "on",
    })
    .select("id")
    .single();

  if (error) throw error;

  const { error: linkError } = await supabase
    .from("video_packages")
    .insert(
      packageIds.map((package_id) => ({
        video_id: video.id,
        package_id,
      }))
    );

  if (linkError) {
    await supabase.from("videos").delete().eq("id", video.id);
    throw linkError;
  }

  revalidatePath("/admin/lessons");
  revalidatePath("/tajweed");
}

export async function saveLiveSessionAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  try {
    const title = String(fd.get("title") ?? "").trim();
    const description = String(fd.get("description") ?? "").trim();
    const startsAt = String(fd.get("starts_at") ?? "");
    const duration = Number(fd.get("duration_minutes"));
    const accessType = String(fd.get("access_type") ?? "group");
    const studentId = String(fd.get("student_id") ?? "");
    const packageIds = [...new Set(fd.getAll("package_ids").map(String))];
    const timezoneOffset = Number(fd.get("timezone_offset"));

    if (!title || !startsAt) throw new Error("اكتب عنوان الحصة وحدد موعدها.");
    if (!Number.isInteger(duration) || duration < 1 || duration > 300) {
      throw new Error("اختر مدة صحيحة للحصة.");
    }
    if (!Number.isInteger(timezoneOffset) || Math.abs(timezoneOffset) > 840) {
      throw new Error("تعذّر قراءة توقيت الجهاز. حدّث الصفحة وحاول مرة أخرى.");
    }

    // datetime-local contains the browser's wall-clock time without a timezone.
    // Convert it using the offset submitted by that browser, not a fixed Egypt offset.
    const date = new Date(`${startsAt}:00Z`);
    date.setMinutes(date.getMinutes() + timezoneOffset);
    if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
      throw new Error("موعد الحصة لازم يكون في المستقبل. اختر وقتًا لاحقًا للوقت الحالي.");
    }

    if (accessType === "individual") {
      if (!isUuid(studentId)) {
        throw new Error("اختر الطالب صاحب الحصة الفردية.");
      }
      const { data: activeSubs, error: subsError } = await supabase
        .from("subscriptions").select("package_id").eq("student_id", studentId).eq("active", true);
      if (subsError) throw subsError;
      const ids = [...new Set((activeSubs ?? []).map((s) => s.package_id))];
      const { data: eligible, error: eligibleError } = ids.length
        ? await supabase.from("packages").select("id").in("id", ids).eq("active", true).eq("category", "recitation_individual")
        : { data: [], error: null };
      if (eligibleError) throw eligibleError;
      if (!eligible?.length) throw new Error("هذا الطالب لا يملك اشتراك تلاوة فردي فعالًا.");
    } else if (accessType === "group") {
      if (!packageIds.length) throw new Error("اختر باقة واحدة على الأقل للحصة الجماعية.");
      const { data: allowedPackages, error: packageError } = await supabase
        .from("packages").select("id").in("id", packageIds).eq("active", true)
        .in("category", ["recitation_group", "tajweed_live"]);
      if (packageError) throw packageError;
      if (!allowedPackages || allowedPackages.length !== packageIds.length) {
        throw new Error("اختيار الباقات غير صحيح. حدّث الصفحة وحاول مرة أخرى.");
      }
    } else {
      throw new Error("اختر نوع الحصة.");
    }

    const jaasAppId = normalizeJaasAppId(process.env.JAAS_APP_ID);
    const jaasApiKeyId = normalizeJaasKeyId(jaasAppId, process.env.JAAS_API_KEY_ID);
    const jaasPrivateKey = process.env.JAAS_PRIVATE_KEY?.trim();
    if (!jaasAppId || !/^vpaas-magic-cookie-[a-z0-9-]+$/i.test(jaasAppId) || !jaasApiKeyId || !jaasPrivateKey) {
      throw new Error("إعداد غرفة الحصص غير مكتمل. يلزم ضبط JAAS_APP_ID وJAAS_API_KEY_ID وJAAS_PRIVATE_KEY في Vercel قبل إنشاء الحصص.");
    }
    const roomName = `iqraa-ratel-${crypto.randomUUID().replace(/-/g, "")}`;
    const meetingUrl = `https://8x8.vc/${jaasAppId}/${roomName}`;

    const { data: session, error } = await supabase.from("live_sessions").insert({
      title, description, starts_at: date.toISOString(), duration_minutes: duration,
      published: fd.get("published") === "on",
    }).select("id").single();
    if (error) throw error;

    const { error: linkError } = await supabase.from("live_session_links")
      .insert({ session_id: session.id, url: meetingUrl });
    if (linkError) {
      await supabase.from("live_sessions").delete().eq("id", session.id);
      throw linkError;
    }

    if (accessType === "individual") {
      const { error: studentError } = await supabase.from("live_session_students")
        .insert({ session_id: session.id, student_id: studentId });
      if (studentError) {
        await supabase.from("live_sessions").delete().eq("id", session.id);
        throw studentError;
      }
    } else {
      const { error: packagesError } = await supabase.from("live_session_packages")
        .insert(packageIds.map((package_id) => ({ session_id: session.id, package_id })));
      if (packagesError) {
        await supabase.from("live_sessions").delete().eq("id", session.id);
        throw packagesError;
      }
    }
  } catch (error) {
    console.error("saveLiveSessionAction failed:", error);
    const message = error instanceof Error ? error.message : "";
    const known = /^(اكتب|اختر|موعد الحصة|تعذّر قراءة|هذا الطالب|اختيار الباقات|إعداد غرفة)/.test(message);
    const friendly = known ? message : "حصلت مشكلة أثناء حفظ الحصة. لم يتم تأكيد الحفظ؛ راجع البيانات وحاول مرة أخرى.";
    redirect(`/admin/lessons/live/new?error=${encodeURIComponent(friendly)}`);
  }

  revalidatePath("/admin/lessons");
  revalidatePath("/admin/lessons/live");
  revalidatePath("/live");
  revalidatePath("/dashboard");
  redirect("/admin/lessons/live?created=1");
}


export async function cancelLiveSessionAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 500) || null;
  if (!isUuid(id)) {
    throw new Error("رقم الحصة غير صالح.");
  }

  const { data, error } = await supabase
    .from("live_sessions")
    .update({ status: "cancelled", cancelled_at: new Date().toISOString(), cancel_reason: reason })
    .eq("id", id)
    .eq("status", "scheduled")
    .select("id")
    .maybeSingle();

  if (error) throw new Error("تعذّر إلغاء الحصة. حدّث الصفحة وحاول مرة أخرى.");
  if (!data) throw new Error("الحصة ملغاة بالفعل أو لم تعد مجدولة.");

  revalidatePath("/admin/lessons/live");
  revalidatePath("/live");
  revalidatePath(`/live/${id}`);
  revalidatePath("/dashboard");
}


export async function restoreLiveSessionAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  if (!isUuid(id)) {
    throw new Error("رقم الحصة غير صالح.");
  }

  const { data, error } = await supabase
    .from("live_sessions")
    .update({ status: "scheduled", cancelled_at: null, cancel_reason: null })
    .eq("id", id)
    .eq("status", "cancelled")
    .select("id")
    .maybeSingle();

  if (error) throw new Error("تعذّرت إعادة تفعيل الحصة. حاول مرة أخرى.");
  if (!data) throw new Error("الحصة ليست ملغاة أو تم تعديل حالتها بالفعل.");

  revalidatePath("/admin/lessons/live");
  revalidatePath("/live");
  revalidatePath(`/live/${id}`);
  revalidatePath("/dashboard");
}


/** إغلاق حصة مباشرة انتهى وقتها وتسجيلها كمكتملة. لا يعمل قبل انتهاء وقت الحصة. */
export async function completeLiveSessionAction(fd: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(fd.get("id") ?? "");
  if (!isUuid(id)) {
    throw new Error("رقم الحصة غير صالح.");
  }

  const { data: session, error: readError } = await supabase
    .from("live_sessions")
    .select("id,starts_at,duration_minutes,status")
    .eq("id", id)
    .maybeSingle();

  if (readError) throw new Error("تعذّر قراءة بيانات الحصة. حدّث الصفحة وحاول مرة أخرى.");
  if (!session) throw new Error("هذه الحصة غير موجودة.");
  if (session.status !== "scheduled") throw new Error("هذه الحصة ليست مجدولة، فقد أُغلقت أو أُلغيت من قبل.");

  const endsAt = new Date(session.starts_at).getTime() + Number(session.duration_minutes ?? 0) * 60_000;
  if (Date.now() < endsAt) throw new Error("لا يمكن إغلاق حصة لم ينتهِ وقتها بعد.");

  const { data, error } = await supabase
    .from("live_sessions")
    .update({ status: "completed" })
    .eq("id", id)
    .eq("status", "scheduled")
    .select("id")
    .maybeSingle();

  if (error) throw new Error("تعذّر إغلاق الحصة. حدّث الصفحة وحاول مرة أخرى.");
  if (!data) throw new Error("تغيّرت حالة الحصة بالفعل. حدّث الصفحة.");

  revalidatePath("/admin");
  revalidatePath("/admin/lessons");
  revalidatePath("/admin/lessons/live");
  revalidatePath("/live");
  revalidatePath(`/live/${id}`);
  revalidatePath("/dashboard");
}
