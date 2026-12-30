import test from "node:test";
import assert from "node:assert/strict";
import { createSign, createVerify, generateKeyPairSync } from "node:crypto";
import {
  buildJaasClaims,
  normalizeJaasAppId,
  normalizeJaasKeyId,
  parseJaasRoom,
} from "../lib/jaas-token.ts";

const APP_ID = "vpaas-magic-cookie-557f91f9745744218d9a842558394306";
const ROOM = "iqraa-ratel-9f3c2b7d4e5a41c0b8d6f1e2a3b4c5d6";
const MEETING_URL = `https://8x8.vc/${APP_ID}/${ROOM}`;

function decode(segment) {
  return JSON.parse(Buffer.from(segment, "base64url").toString("utf8"));
}

test("parseJaasRoom: يفصل اسم الغرفة عن بادئة التطبيق", () => {
  const { roomName, roomClaim } = parseJaasRoom(MEETING_URL, APP_ID);
  assert.equal(roomName, `${APP_ID}/${ROOM}`);
  assert.equal(roomClaim, ROOM);
});

test("parseJaasRoom: claim الغرفة لا يحمل بادئة التطبيق ولا شرطة مائلة", () => {
  const { roomClaim } = parseJaasRoom(MEETING_URL, APP_ID);
  assert.equal(roomClaim.includes("/"), false);
  assert.equal(roomClaim.startsWith(APP_ID), false);
});

test("parseJaasRoom: يرفض الروابط غير الصالحة", () => {
  assert.throws(() => parseJaasRoom(`http://8x8.vc/${APP_ID}/${ROOM}`, APP_ID));
  assert.throws(() => parseJaasRoom(`https://evil.example/${APP_ID}/${ROOM}`, APP_ID));
  assert.throws(() => parseJaasRoom(`https://8x8.vc/${APP_ID}`, APP_ID));
  assert.throws(() => parseJaasRoom(`https://8x8.vc/${APP_ID}/${ROOM}/extra`, APP_ID));
  assert.throws(() => parseJaasRoom(`https://8x8.vc/other-app/${ROOM}`, APP_ID));
});

test("buildJaasClaims: يضع اسم الغرفة وحده في الـ claim", () => {
  const { roomClaim } = parseJaasRoom(MEETING_URL, APP_ID);
  const { payload } = buildJaasClaims({
    appId: APP_ID,
    apiKeyId: "0d885c",
    roomClaim,
    user: { id: "u-1", name: "سما محمود", email: "s@example.com", moderator: true },
    nowSeconds: 1_800_000_000,
    lifetimeSeconds: 5400,
  });
  assert.equal(payload.room, ROOM);
  assert.notEqual(payload.room, `${APP_ID}/${ROOM}`);
});

test("buildJaasClaims: القيم الثابتة التي تشترطها 8x8", () => {
  const { header, payload } = buildJaasClaims({
    appId: APP_ID,
    apiKeyId: "0d885c",
    roomClaim: ROOM,
    user: { id: "u-1", name: "سما", email: "s@example.com", moderator: false },
    nowSeconds: 1_800_000_000,
    lifetimeSeconds: 3600,
  });
  assert.equal(header.alg, "RS256");
  assert.equal(header.typ, "JWT");
  assert.equal(header.kid, `${APP_ID}/0d885c`);
  assert.equal(payload.aud, "jitsi");
  assert.equal(payload.iss, "chat");
  assert.equal(payload.sub, APP_ID);
  assert.equal(payload.nbf, 1_800_000_000 - 10);
  assert.equal(payload.exp, 1_800_000_000 + 3600);
  assert.equal(payload.context.room.regex, false);
  assert.deepEqual(Object.keys(payload.context.features).sort(), [
    "livestreaming",
    "outbound-call",
    "recording",
    "transcription",
  ]);
});

test("buildJaasClaims: المشرف نص \"true\" لا قيمة منطقية", () => {
  const base = {
    appId: APP_ID,
    apiKeyId: "0d885c",
    roomClaim: ROOM,
    nowSeconds: 1_800_000_000,
    lifetimeSeconds: 600,
  };
  const admin = buildJaasClaims({ ...base, user: { id: "a", name: "أ", email: "", moderator: true } });
  const student = buildJaasClaims({ ...base, user: { id: "s", name: "س", email: "", moderator: false } });
  assert.equal(admin.payload.context.user.moderator, "true");
  assert.equal(student.payload.context.user.moderator, "false");
  assert.equal(typeof admin.payload.context.user.moderator, "string");
});

test("buildJaasClaims: لا يضاعف بادئة kid إذا كانت مكتوبة كاملة", () => {
  const { header } = buildJaasClaims({
    appId: APP_ID,
    apiKeyId: `${APP_ID}/0d885c`,
    roomClaim: ROOM,
    user: { id: "u", name: "ن", email: "", moderator: false },
    nowSeconds: 1_800_000_000,
    lifetimeSeconds: 600,
  });
  assert.equal(header.kid, `${APP_ID}/0d885c`);
});

test("التصريح الموقّع: يُتحقق بمفتاح عام وترويسة kid صحيحة والغرفة بلا بادئة", () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const { roomClaim } = parseJaasRoom(MEETING_URL, APP_ID);
  const { header, payload } = buildJaasClaims({
    appId: APP_ID,
    apiKeyId: "0d885c",
    roomClaim,
    user: { id: "u-1", name: "سما محمود", email: "s@example.com", moderator: true },
    nowSeconds: 1_800_000_000,
    lifetimeSeconds: 3600,
  });

  const unsigned = `${Buffer.from(JSON.stringify(header)).toString("base64url")}.${Buffer.from(JSON.stringify(payload)).toString("base64url")}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const jwt = `${unsigned}.${signer.sign(pem).toString("base64url")}`;

  const [rawHeader, rawPayload, signature] = jwt.split(".");
  const verifier = createVerify("RSA-SHA256");
  verifier.update(`${rawHeader}.${rawPayload}`);
  verifier.end();
  assert.equal(verifier.verify(publicKey.export({ type: "spki", format: "pem" }).toString(), Buffer.from(signature, "base64url")), true);

  const decoded = decode(rawPayload);
  assert.equal(decoded.room, ROOM);
  assert.equal(decoded.sub, APP_ID);
  assert.equal(decode(rawHeader).kid, `${APP_ID}/0d885c`);
});

test("normalizeJaasAppId: يزيل الاقتباس والمسافات والشرطة الأخيرة", () => {
  assert.equal(normalizeJaasAppId(`  ${APP_ID}/  `), APP_ID);
  assert.equal(normalizeJaasAppId(`"${APP_ID}"`), APP_ID);
  assert.equal(normalizeJaasAppId(`'${APP_ID}'`), APP_ID);
  assert.equal(normalizeJaasAppId(undefined), "");
  assert.equal(normalizeJaasAppId(null), "");
});

test("normalizeJaasKeyId: يقبل كل أشكال القيمة المخزَّنة", () => {
  const cases = [
    "0d885c",
    ` 0d885c `,
    `"0d885c"`,
    `${APP_ID}/0d885c`,
    `${APP_ID}/${APP_ID}/0d885c`,
    `"${APP_ID}/0d885c"`,
    `vpaas-magic-cookie-00000000000000000000000000000000/0d885c`,
  ];
  for (const stored of cases) {
    assert.equal(normalizeJaasKeyId(APP_ID, stored), "0d885c", `stored: ${stored}`);
  }
  assert.equal(normalizeJaasKeyId(APP_ID, undefined), "");
});

test("buildJaasClaims: kid يبقى <AppID>/<keyId> أيًّا كان شكل القيمة المخزَّنة", () => {
  const stored = [
    "0d885c",
    `"0d885c"`,
    `${APP_ID}/0d885c`,
    `${APP_ID}/${APP_ID}/0d885c`,
    ` ${APP_ID}/0d885c `,
  ];
  for (const apiKeyId of stored) {
    const { header } = buildJaasClaims({
      appId: APP_ID,
      apiKeyId,
      roomClaim: ROOM,
      user: { id: "u", name: "ن", email: "", moderator: false },
      nowSeconds: 1_800_000_000,
      lifetimeSeconds: 600,
    });
    assert.equal(header.kid, `${APP_ID}/0d885c`, `stored: ${apiKeyId}`);
    assert.equal(header.kid.split("/").length, 2, `stored: ${apiKeyId}`);
  }
});

test("buildJaasClaims: معرّف تطبيق فيه شرطة أخيرة لا يفسد sub أو kid", () => {
  const { header, payload } = buildJaasClaims({
    appId: ` ${APP_ID}/ `,
    apiKeyId: `${APP_ID}/0d885c`,
    roomClaim: ROOM,
    user: { id: "u", name: "ن", email: "", moderator: false },
    nowSeconds: 1_800_000_000,
    lifetimeSeconds: 600,
  });
  assert.equal(payload.sub, APP_ID);
  assert.equal(header.kid, `${APP_ID}/0d885c`);
});

test("parseJaasRoom: يعمل ومعرّف التطبيق مخزَّن بشرطة أخيرة", () => {
  const { roomName, roomClaim } = parseJaasRoom(MEETING_URL, `${APP_ID}/`);
  assert.equal(roomName, `${APP_ID}/${ROOM}`);
  assert.equal(roomClaim, ROOM);
});
