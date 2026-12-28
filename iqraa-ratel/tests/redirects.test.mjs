import test from "node:test";
import assert from "node:assert/strict";
import { safeNextPath } from "../lib/redirects.ts";

test("safeNextPath: يسمح بالمسارات الداخلية", () => {
  assert.equal(safeNextPath("/dashboard"), "/dashboard");
  assert.equal(safeNextPath("/reset-password"), "/reset-password");
  assert.equal(safeNextPath("/live/abc?x=1#top"), "/live/abc?x=1#top");
  assert.equal(safeNextPath("/admin/payments"), "/admin/payments");
});

test("safeNextPath: يرفض إعادة التوجيه إلى نطاق خارجي", () => {
  const bad = [
    "//evil.example",
    "///evil.example",
    "/\\evil.example",
    "\\\\evil.example",
    "https://evil.example",
    "http://evil.example",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "/%2F%2Fevil.example",
    "/%5Cevil.example",
    "/%252F%252Fevil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\u0000evil.example",
    "evil.example",
  ];
  for (const value of bad) {
    assert.equal(safeNextPath(value), "/dashboard", `لم يُرفض: ${JSON.stringify(value)}`);
  }
});

test("safeNextPath: يستخدم المسار البديل المطلوب", () => {
  assert.equal(safeNextPath(null, "/reset-password"), "/reset-password");
  assert.equal(safeNextPath(undefined, "/reset-password"), "/reset-password");
  assert.equal(safeNextPath("//evil.example", "/reset-password"), "/reset-password");
  assert.equal(safeNextPath("", "/reset-password"), "/reset-password");
});

test("safeNextPath: يرفض القيم الطويلة وغير النصية", () => {
  assert.equal(safeNextPath("/" + "a".repeat(600)), "/dashboard");
  assert.equal(safeNextPath(123), "/dashboard");
  assert.equal(safeNextPath({ next: "/admin" }), "/dashboard");
});
