import { createPrivateKey, type KeyObject } from "node:crypto";

/**
 * لماذا لا يصلح مفتاح JaaS الخاص؟ القيم هنا آمنة للعرض في السجل ولا تحتوي أي
 * جزء من المفتاح نفسه.
 */
export type JaasKeyProblem =
  | "missing"
  | "not_a_pem"
  | "not_a_private_key"
  | "not_rsa"
  | "encrypted"
  | "truncated"
  | "unparseable";

export type JaasPrivateKeyResult =
  | { ok: true; pem: string; key: KeyObject; detail: string }
  | { ok: false; problem: JaasKeyProblem; detail: string };

const PEM_BLOCK = /-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)(?:-----END ([A-Z0-9 ]+)-----|$)/;

/**
 * متغيّرات البيئة في لوحات التحكم تصل بأشكال مختلفة: أسطر حقيقية، أو `\n`
 * مكتوبة كنص، أو علامات اقتباس حول القيمة، أو سطر واحد بلا فواصل. نُعيد القيمة
 * إلى نص PEM عادي قبل أي محاولة لفكّها.
 */
export function normalizePrivateKeyText(raw: string | undefined | null): string {
  let value = (raw ?? "").replace(/^\uFEFF/, "");
  value = value.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").replace(/\\r/g, "\n");
  value = value.trim();
  const quoted = /^(['"`])([\s\S]*)\1$/;
  while (quoted.test(value)) {
    value = value.replace(quoted, "$2").trim();
  }
  return value;
}

function canonicalLabel(label: string): string {
  const squashed = label.toUpperCase().replace(/[^A-Z]/g, "");
  if (squashed === "PRIVATEKEY") return "PRIVATE KEY";
  if (squashed === "RSAPRIVATEKEY") return "RSA PRIVATE KEY";
  if (squashed === "ENCRYPTEDPRIVATEKEY") return "ENCRYPTED PRIVATE KEY";
  if (squashed === "PUBLICKEY") return "PUBLIC KEY";
  return label.toUpperCase().trim();
}

/**
 * إذا التصقت سطور PEM ببعضها (لوحة تحكم أزالت كل الأسطر) نُعيد الفواصل حول
 * سطرَي BEGIN/END حتى يعود النص صالحًا.
 */
function repairPemMarkers(value: string): string {
  return value
    .replace(/-----\s*BEGIN\s*([A-Za-z0-9 ]*?)\s*-----/g, (_m, label: string) => `-----BEGIN ${canonicalLabel(label)}-----`)
    .replace(/-----\s*END\s*([A-Za-z0-9 ]*?)\s*-----/g, (_m, label: string) => `-----END ${canonicalLabel(label)}-----`);
}

function pemBlock(label: string, body: string): string {
  const lines = body.replace(/\s+/g, "").match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join("\n")}\n-----END ${label}-----\n`;
}

function describeKey(key: KeyObject): string {
  const bits = key.asymmetricKeyDetails?.modulusLength;
  return `RSA${bits ? ` ${bits}` : ""} private key`;
}

/**
 * يقرأ قيمة JAAS_PRIVATE_KEY كما وصلت من Vercel ويُرجع مفتاحًا صالحًا للتوقيع،
 * أو سببًا واضحًا للفشل. يتقبّل PKCS#8 (PRIVATE KEY) وPKCS#1 (RSA PRIVATE KEY).
 */
export function loadJaasPrivateKey(raw: string | undefined | null): JaasPrivateKeyResult {
  const value = repairPemMarkers(normalizePrivateKeyText(raw));
  if (!value) {
    return { ok: false, problem: "missing", detail: "JAAS_PRIVATE_KEY is empty" };
  }

  const candidates: { label: string; pem: string }[] = [];
  const block = value.match(PEM_BLOCK);

  if (block) {
    const label = block[1];
    const endLabel = block[3];
    const body = (block[2] ?? "").replace(/\s+/g, "");
    if (label.includes("ENCRYPTED")) {
      return { ok: false, problem: "encrypted", detail: `${label} block needs a passphrase` };
    }
    if (endLabel && endLabel !== label) {
      return { ok: false, problem: "truncated", detail: `BEGIN ${label} is closed by END ${endLabel}` };
    }
    if (!body) {
      return { ok: false, problem: "truncated", detail: `${label} block has no body` };
    }
    if (label !== "PRIVATE KEY" && label !== "RSA PRIVATE KEY") {
      return { ok: false, problem: "not_a_private_key", detail: `${label} block is not a private key` };
    }
    candidates.push({ label, pem: pemBlock(label, body) });
  } else {
    const body = value.replace(/\s+/g, "");
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(body)) {
      return { ok: false, problem: "not_a_pem", detail: "no PEM header and the value is not base64" };
    }
    // فُقد سطرا BEGIN/END أثناء النسخ: نجرّب الشكلين المعتادين.
    candidates.push({ label: "PRIVATE KEY", pem: pemBlock("PRIVATE KEY", body) });
    candidates.push({ label: "RSA PRIVATE KEY", pem: pemBlock("RSA PRIVATE KEY", body) });
  }

  let lastError = "";
  for (const candidate of candidates) {
    try {
      const key = createPrivateKey({ key: candidate.pem, format: "pem" });
      if (key.asymmetricKeyType !== "rsa") {
        return { ok: false, problem: "not_rsa", detail: `${candidate.label} is ${key.asymmetricKeyType ?? "unknown"}` };
      }
      return { ok: true, pem: candidate.pem, key, detail: `${candidate.label} → ${describeKey(key)}` };
    } catch (error) {
      lastError = error instanceof Error ? error.message : "unknown error";
    }
  }

  const problem: JaasKeyProblem = /bad base64|DECODER|asn1|too long|short/i.test(lastError)
    ? "truncated"
    : "unparseable";
  return { ok: false, problem, detail: `could not parse: ${lastError}` };
}
