import test from "node:test";
import assert from "node:assert/strict";
import { buildRecoveryLink } from "../lib/reset-link.ts";

const TOKEN = "abc123def456";

test("buildRecoveryLink: يبني رابط صفحة التأكيد الموجودة", () => {
  const link = buildRecoveryLink("https://iqraa-ratel.vercel.app", TOKEN);
  const url = new URL(link);

  assert.equal(url.origin, "https://iqraa-ratel.vercel.app");
  assert.equal(url.pathname, "/auth/confirm");
  assert.equal(url.searchParams.get("token_hash"), TOKEN);
  assert.equal(url.searchParams.get("type"), "recovery");
  assert.equal(url.searchParams.get("next"), "/reset-password");
});

test("buildRecoveryLink: يزيل الشرطة المائلة الأخيرة من العنوان", () => {
  assert.equal(
    buildRecoveryLink("https://example.com/", TOKEN),
    buildRecoveryLink("https://example.com", TOKEN)
  );
  assert.equal(
    buildRecoveryLink("https://example.com///", TOKEN),
    "https://example.com/auth/confirm?token_hash=abc123def456&type=recovery&next=%2Freset-password"
  );
});

test("buildRecoveryLink: يرمّز الرمز ولا يتركه خامًا", () => {
  const link = buildRecoveryLink("https://example.com", "a+b/c=d&e");
  const url = new URL(link);

  assert.equal(url.searchParams.get("token_hash"), "a+b/c=d&e");
  assert.ok(!link.includes("a+b/c=d&e"), "يجب ترميز الرمز داخل الرابط");
  assert.equal(url.searchParams.get("next"), "/reset-password");
});

test("buildRecoveryLink: يتجاهل المسافات حول القيم", () => {
  const link = buildRecoveryLink("  https://example.com  ", `  ${TOKEN}  `);
  assert.equal(new URL(link).searchParams.get("token_hash"), TOKEN);
});

test("buildRecoveryLink: يرفض القيم الناقصة", () => {
  assert.throws(() => buildRecoveryLink("", TOKEN));
  assert.throws(() => buildRecoveryLink("https://example.com", ""));
  assert.throws(() => buildRecoveryLink("https://example.com", "   "));
});
