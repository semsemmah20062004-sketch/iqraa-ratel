import test from "node:test";
import assert from "node:assert/strict";
import { createSign, createVerify, generateKeyPairSync } from "node:crypto";
import { loadJaasPrivateKey, normalizePrivateKeyText } from "../lib/jaas-key.ts";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const PKCS8 = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const PKCS1 = privateKey.export({ type: "pkcs1", format: "pem" }).toString();
const PUBLIC = publicKey.export({ type: "spki", format: "pem" }).toString();

function signAndVerify(pem) {
  const signer = createSign("RSA-SHA256");
  signer.update("header.payload");
  signer.end();
  const signature = signer.sign(pem);
  const verifier = createVerify("RSA-SHA256");
  verifier.update("header.payload");
  verifier.end();
  return verifier.verify(PUBLIC, signature);
}

test("loadJaasPrivateKey: يقبل PEM عاديًا بأسطر حقيقية", () => {
  const result = loadJaasPrivateKey(PKCS8);
  assert.equal(result.ok, true);
  assert.equal(result.key.asymmetricKeyType, "rsa");
  assert.equal(signAndVerify(result.pem), true);
});

test("loadJaasPrivateKey: يقبل PKCS#1 (RSA PRIVATE KEY)", () => {
  const result = loadJaasPrivateKey(PKCS1);
  assert.equal(result.ok, true);
  assert.equal(signAndVerify(result.pem), true);
});

test("loadJaasPrivateKey: يقبل أسطر \\n مكتوبة كنص", () => {
  const escaped = PKCS8.trim().replace(/\n/g, "\\n");
  const result = loadJaasPrivateKey(escaped);
  assert.equal(result.ok, true);
  assert.equal(signAndVerify(result.pem), true);
});

test("loadJaasPrivateKey: يقبل أسطر CRLF", () => {
  const result = loadJaasPrivateKey(PKCS8.trim().replace(/\n/g, "\r\n"));
  assert.equal(result.ok, true);
  assert.equal(signAndVerify(result.pem), true);
});

test("loadJaasPrivateKey: يقبل سطرًا واحدًا التصقت فيه كل الأسطر", () => {
  const collapsed = PKCS8.replace(/\s+/g, "");
  const result = loadJaasPrivateKey(collapsed);
  assert.equal(result.ok, true);
  assert.equal(signAndVerify(result.pem), true);
});

test("loadJaasPrivateKey: يقبل مسافات بدل الأسطر", () => {
  const result = loadJaasPrivateKey(PKCS8.trim().replace(/\n/g, " "));
  assert.equal(result.ok, true);
  assert.equal(signAndVerify(result.pem), true);
});

test("loadJaasPrivateKey: يقبل قيمة محاطة بعلامات اقتباس", () => {
  const result = loadJaasPrivateKey(`"${PKCS8.trim()}"`);
  assert.equal(result.ok, true);
  assert.equal(signAndVerify(result.pem), true);
});

test("loadJaasPrivateKey: يقبل جسم base64 وحده بعد فقد سطرَي BEGIN/END", () => {
  const body = PKCS8.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const result = loadJaasPrivateKey(body);
  assert.equal(result.ok, true);
  assert.equal(signAndVerify(result.pem), true);
});

test("loadJaasPrivateKey: يقبل جسم base64 وحده لصيغة PKCS#1", () => {
  const body = PKCS1.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const result = loadJaasPrivateKey(body);
  assert.equal(result.ok, true);
  assert.equal(signAndVerify(result.pem), true);
});

test("loadJaasPrivateKey: يقبل آخر سطر END ناقصًا متى كان الجسم كاملًا", () => {
  const withoutEnd = PKCS8.replace(/-----END PRIVATE KEY-----[\s\S]*$/, "");
  const result = loadJaasPrivateKey(withoutEnd);
  assert.equal(result.ok, true);
  assert.equal(signAndVerify(result.pem), true);
});

test("loadJaasPrivateKey: يرفض القيمة الفارغة بسبب missing", () => {
  for (const value of [undefined, null, "", "   ", "\\n\\n"]) {
    const result = loadJaasPrivateKey(value);
    assert.equal(result.ok, false);
    assert.equal(result.problem, "missing");
  }
});

test("loadJaasPrivateKey: يرفض المفتاح العام بوصفه not_a_private_key", () => {
  const result = loadJaasPrivateKey(PUBLIC);
  assert.equal(result.ok, false);
  assert.equal(result.problem, "not_a_private_key");
});

test("loadJaasPrivateKey: يرفض المفتاح المقطوع بلا استثناء", () => {
  const truncated = PKCS8.slice(0, 400) + "\n-----END PRIVATE KEY-----\n";
  const result = loadJaasPrivateKey(truncated);
  assert.equal(result.ok, false);
  assert.ok(["truncated", "unparseable"].includes(result.problem));
});

test("loadJaasPrivateKey: يرفض نصًا ليس مفتاحًا ولا base64", () => {
  const result = loadJaasPrivateKey("vpaas-magic-cookie-abc123/def456");
  assert.equal(result.ok, false);
  assert.equal(result.problem, "not_a_pem");
});

test("loadJaasPrivateKey: لا يُظهر أي جزء من المفتاح في التشخيص", () => {
  const result = loadJaasPrivateKey(PKCS8);
  const body = PKCS8.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  assert.equal(result.detail.includes(body.slice(0, 24)), false);
  const broken = loadJaasPrivateKey(PKCS8.slice(0, 400));
  assert.equal(broken.detail.includes(body.slice(0, 24)), false);
});

test("normalizePrivateKeyText: يزيل BOM والاقتباس والمسافات", () => {
  assert.equal(normalizePrivateKeyText('\uFEFF  "a\\nb"  '), "a\nb");
  assert.equal(normalizePrivateKeyText("``x``"), "x");
});
