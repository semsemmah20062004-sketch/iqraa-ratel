import test from "node:test";
import assert from "node:assert/strict";
import { parseYoutubeId, durationToSeconds } from "../lib/youtube.ts";

test("parseYoutubeId: صيغ روابط يوتيوب الشائعة", () => {
  assert.equal(parseYoutubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("https://youtu.be/dQw4w9WgXcQ?t=30"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("https://m.youtube.com/watch?v=dQw4w9WgXcQ&list=PL123"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("https://www.youtube.com/embed/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("https://www.youtube.com/shorts/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"), "dQw4w9WgXcQ");
  assert.equal(parseYoutubeId("dQw4w9WgXcQ"), "dQw4w9WgXcQ");
});

test("parseYoutubeId: يرفض المدخلات غير الصحيحة", () => {
  assert.equal(parseYoutubeId(""), "");
  assert.equal(parseYoutubeId(null), "");
  assert.equal(parseYoutubeId("https://vimeo.com/12345"), "");
  assert.equal(parseYoutubeId("https://www.youtube.com/watch?v=short"), "");
  assert.equal(parseYoutubeId("not a url"), "");
});

test("durationToSeconds: يقرأ مدد يوتيوب الحقيقية", () => {
  assert.equal(durationToSeconds("PT1H2M3S"), 3723);
  assert.equal(durationToSeconds("PT45S"), 45);
  assert.equal(durationToSeconds("PT30M"), 1800);
  assert.equal(durationToSeconds("PT0S"), 0);
  assert.equal(durationToSeconds("P1DT1H"), 90000);
  assert.equal(durationToSeconds("P0D"), 0);
});

test("durationToSeconds: يرفض المدخلات غير الصحيحة", () => {
  assert.equal(durationToSeconds(undefined), null);
  assert.equal(durationToSeconds(null), null);
  assert.equal(durationToSeconds(""), null);
  assert.equal(durationToSeconds("1H2M3S"), null);
  assert.equal(durationToSeconds("PT1H2M3"), null);
});
