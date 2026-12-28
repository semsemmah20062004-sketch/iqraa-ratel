import test from "node:test";
import assert from "node:assert/strict";
import { isUuid } from "../lib/validation.ts";

test("isUuid: يقبل الشكل القانوني", () => {
  assert.equal(isUuid("2f8c1a4e-9b3d-4c5f-8a71-0d6e2b9c4f10"), true);
  assert.equal(isUuid("2F8C1A4E-9B3D-4C5F-8A71-0D6E2B9C4F10"), true);
  assert.equal(isUuid("00000000-0000-0000-0000-000000000000"), true);
});

test("isUuid: يرفض ما كان التعبير القديم يقبله بالخطأ", () => {
  const bad = [
    "------------------------------------",
    "000000000000000000000000000000000000",
    "2f8c1a4e-9b3d-4c5f-8a71-0d6e2b9c4f1",       // 35 محرفاً
    "2f8c1a4e-9b3d-4c5f-8a71-0d6e2b9c4f100",     // 37 محرفاً
    "2f8c1a4e9b3d4c5f8a710d6e2b9c4f10",          // بلا شرطات
    "2f8c1a4e-9b3d-4c5f-8a71-0d6e2b9c4f1g",      // محرف غير ست عشري
    " 2f8c1a4e-9b3d-4c5f-8a71-0d6e2b9c4f10",
    "2f8c1a4e-9b3d-4c5f-8a71-0d6e2b9c4f10 ",
  ];
  for (const value of bad) assert.equal(isUuid(value), false, `لم يُرفض: ${JSON.stringify(value)}`);
});

test("isUuid: يرفض غير النصوص", () => {
  assert.equal(isUuid(null), false);
  assert.equal(isUuid(undefined), false);
  assert.equal(isUuid(42), false);
});
