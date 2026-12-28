#!/usr/bin/env node
/**
 * اختبارات دخان (قراءة فقط) للموقع: تتحقق من حماية الصفحات، وصلاحيات واجهات API،
 * وترويسات الأمان. لا تُنشئ حسابات ولا تعدّل أي بيانات.
 *
 * الاستخدام:
 *   node scripts/smoke-test.mjs https://iqraa-ratel.vercel.app
 *   node scripts/smoke-test.mjs http://127.0.0.1:3100
 */

const BASE = (process.argv[2] || process.env.BASE_URL || "http://127.0.0.1:3100").replace(/\/$/, "");
const FAKE_ID = "00000000-0000-0000-0000-000000000000";

const results = [];
function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function request(path, init = {}) {
  const response = await fetch(`${BASE}${path}`, { redirect: "manual", ...init });
  const body = await response.text();
  return { status: response.status, headers: response.headers, body };
}

function locationOf(headers) {
  const raw = headers.get("location") || "";
  try {
    return new URL(raw, BASE).pathname + new URL(raw, BASE).search;
  } catch {
    return raw;
  }
}

async function expectPage(path, mustContain = "") {
  const { status, body } = await request(path);
  const ok = status === 200 && (!mustContain || body.includes(mustContain));
  record(`GET ${path} → 200`, ok, `status ${status}`);
}

async function expectLoginRedirect(path) {
  const { status, headers } = await request(path);
  const location = locationOf(headers);
  const ok = status >= 300 && status < 400 && location.startsWith("/login");
  record(`GET ${path} → تحويل إلى /login`, ok, `status ${status}, location ${location || "(none)"}`);
}

async function main() {
  console.log(`# اختبار الدخان على ${BASE}\n`);

  // 1) صفحات عامة
  await expectPage("/", "اقرأ ورتّل");
  await expectPage("/packages");
  await expectPage("/courses");
  await expectPage("/tajweed");
  await expectPage("/login");
  await expectPage("/signup");
  await expectPage("/forgot-password");
  await expectPage("/reset-password", "يجب فتح رابط الاستعادة");

  // 2) صفحات تتطلب تسجيل الدخول
  for (const path of ["/dashboard", "/subscriptions", "/my-courses", "/account", "/live", "/payment", "/admin"]) {
    await expectLoginRedirect(path);
  }

  // 3) واجهات API
  {
    const { status, body } = await request(`/api/live/${FAKE_ID}/token`);
    record("GET /api/live/[id]/token بلا تسجيل دخول → 401", status === 401, `status ${status}: ${body.slice(0, 80)}`);
  }
  {
    const { status, body } = await request("/api/admin/youtube-import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    record(
      "POST /api/admin/youtube-import بلا صلاحية معلمة → 401/403",
      status === 401 || status === 403,
      `status ${status}: ${body.slice(0, 80)}`
    );
  }

  // 4) مسار رابط الاستعادة
  {
    const { status, headers } = await request("/auth/callback?code=bogus&next=/reset-password");
    const location = locationOf(headers);
    record(
      "GET /auth/callback برمز غير صالح → /forgot-password?error=link",
      status >= 300 && status < 400 && location.startsWith("/forgot-password"),
      `status ${status}, location ${location || "(none)"}`
    );
  }
  {
    const { status, body } = await request("/auth/confirm?token_hash=invalid&type=recovery&next=/reset-password");
    record(
      "GET /auth/confirm (صفحة تأكيد الرابط) → 200",
      status === 200 && body.includes("متابعة"),
      `status ${status}`
    );
  }

  // 5) ترويسات الأمان
  {
    const { headers } = await request("/");
    const checks = [
      ["x-content-type-options", (v) => v === "nosniff"],
      ["x-frame-options", (v) => v === "SAMEORIGIN"],
      ["referrer-policy", (v) => Boolean(v)],
      ["permissions-policy", (v) => Boolean(v)],
      ["content-security-policy", (v) => /frame-ancestors 'self'/.test(v || "")],
    ];
    for (const [header, valid] of checks) {
      const value = headers.get(header);
      record(`ترويسة ${header}`, Boolean(value) && valid(value), String(value).slice(0, 90));
    }
  }

  // 6) robots و 404
  {
    const { status, body } = await request("/robots.txt");
    record("GET /robots.txt يمنع /admin", status === 200 && body.includes("Disallow: /admin"), `status ${status}`);
  }
  {
    const { status } = await request("/definitely-not-a-real-page");
    record("GET /definitely-not-a-real-page → 404", status === 404, `status ${status}`);
  }

  const failed = results.filter((item) => !item.ok);
  console.log(`\n# النتيجة: ${results.length - failed.length}/${results.length} ناجح، ${failed.length} فاشل`);
  if (failed.length) {
    console.log("# الاختبارات الفاشلة:");
    failed.forEach((item) => console.log(`  - ${item.name} (${item.detail})`));
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("تعذّر تشغيل الاختبارات:", error);
  process.exitCode = 2;
});
