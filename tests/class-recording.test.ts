import { expect, test } from "vitest";
import { baseVideoMime, downloadName, endingOf, fileOf, fmtLength, fmtSize, FORMATS, holdOf, inParts, noteOf, parseUploadedRange, pickFormat, placeIn, readSaved, recordPlan, SHAPE, toGoOn, type Saved, YOUTUBE_UPLOAD_PREFIX, youtubeTitle } from "@/lib/class-recording";
import { PLAIN, readTaste } from "@/lib/live-fit";
import { mayRecord, ROLES } from "@/lib/rbac";

const HD = { width: 2560, height: 1440 };
test("only the Architect records, and only in a class they teach", () => {
  expect(ROLES.filter((role) => mayRecord({ role }, true))).toEqual(["admin"]);
  expect(ROLES.filter((role) => mayRecord({ role }, false))).toEqual([]);
});
test("the video always has the shape of YouTube's player", () => {
  for (const light of [true, false]) for (const moving of [true, false]) { const p = recordPlan({ light, moving }); expect(p.width / p.height).toBeCloseTo(SHAPE, 5); expect(p.width % 2 + p.height % 2).toBe(0); }
});
test("a laptop's screen fills the video from edge to edge", () => {
  // MacBook Air, 16:10 Windows, 16:9, and a MacBook's screen without its menu bar.
  for (const [w, h] of [[2560, 1664], [2560, 1600], [1920, 1080], [2940, 1846]] as const) expect(placeIn(w, h, HD, true)).toEqual({ x: 0, y: 0, ...HD });
});
test("nothing is cut off or pulled out of shape when a window is too narrow, or when the true shape is wanted", () => {
  for (const [w, h, fill] of [[800, 1400, true], [1024, 768, true], [2560, 1664, false], [3440, 1440, false], [3840, 1080, true]] as const) {
    const p = placeIn(w, h, HD, fill);
    expect(p.x).toBeGreaterThanOrEqual(0); expect(p.y).toBeGreaterThanOrEqual(0); expect(p.x + p.width).toBeLessThanOrEqual(HD.width); expect(p.y + p.height).toBeLessThanOrEqual(HD.height);
    expect(p.width / p.height).toBeCloseTo(w / h, 1); expect(p.width === HD.width || p.height === HD.height).toBe(true);
  }
  expect(placeIn(0, 0, HD, true)).toEqual({ x: 0, y: 0, ...HD });
});
test("the recording waits whenever the class can't see the screen, and says why", () => {
  const fine = { wanted: true, screen: true, call: "on", online: true } as const;
  expect(holdOf(fine)).toBe(""); expect(holdOf({ ...fine, screen: false })).toBe("share"); expect(holdOf({ ...fine, wanted: false })).toBe("off");
  for (const call of ["connecting", "again", "off"] as const) expect(holdOf({ ...fine, call })).toBe("net");
  expect(holdOf({ ...fine, online: false })).toBe("net"); expect(holdOf({ ...fine, screen: false, online: false })).toBe("share");
});
test("MP4 comes first, and a browser without it still gets a video", () => {
  expect(pickFormat(() => true)).toBe(FORMATS[0]); expect(endingOf(FORMATS[0])).toBe("mp4");
  expect(endingOf(pickFormat((t) => t.startsWith("video/webm"))!)).toBe("webm"); expect(pickFormat(() => false)).toBeUndefined();
});
test("what a recording says about itself survives anything written in its place", () => {
  const s = { id: "a-1", classId: "c", sessionId: "s", className: "Batch: 7/8 AM", at: Date.parse("2026-12-29T20:00:00Z"), seconds: 65, type: FORMATS[0], done: true };
  for (const bad of ["", "{", "{}", "[1]", "null", JSON.stringify({ ...s, id: "../x" }), JSON.stringify({ ...s, at: "x" })]) expect(readSaved(bad)).toBeNull();
  expect(readSaved(JSON.stringify(s))).toEqual(s); expect([fileOf(s), noteOf(s.id)]).toEqual(["a-1.mp4", "a-1.json"]);
  // Half past one at night in India is the next day there.
  expect(downloadName({ ...s, part: 2 })).toBe("2026-12-30 Batch 7 8 AM part 2.mp4"); expect(downloadName({ ...s, className: "///", part: 1 })).toBe("2026-12-30 Class.mp4"); expect(downloadName({ ...s, className: "हिन्दी बैच", part: 1 })).toBe("2026-12-30 हिन्दी बैच.mp4");
});
test("parts of one class are counted as they were made, and the newest comes first", () => {
  expect(inParts([{ sessionId: "mon", at: 3 }, { sessionId: "tue", at: 9 }, { sessionId: "mon", at: 1 }]).map((s) => [s.sessionId, s.part])).toEqual([["tue", 1], ["mon", 2], ["mon", 1]]);
});
test("length and size read well", () => {
  expect([0, 65, 3847].map(fmtLength)).toEqual(["0:00", "1:05", "1:04:07"]); expect([1000, 640e6, 1.84e9].map(fmtSize)).toEqual(["1 MB", "640 MB", "1.8 GB"]);
});
test("recording and filling are on until someone turns them off", () => {
  expect(PLAIN).toMatchObject({ record: true, fill: true }); expect(readTaste('{"record":false}')).toMatchObject({ record: false, fill: true });
});
test("YouTube upload metadata is validated safely and titles/ranges parse cleanly", () => {
  const base = { id: "a-1", classId: "c", sessionId: "s", className: "SQL <Evening>", at: Date.parse("2026-12-29T13:00:00Z"), seconds: 90, type: FORMATS[0], done: true };
  const validUrl = `${YOUTUBE_UPLOAD_PREFIX}?uploadType=resumable&upload_id=abc123`;
  const validLectureId = "6b335648e9ce55b30df051f9";
  expect(readSaved(JSON.stringify({ ...base, title: "SQL Joins Deep Dive", uploadUrl: validUrl, videoId: "dQw4w9WgXcQ", lectureId: validLectureId }))).toMatchObject({
    title: "SQL Joins Deep Dive",
    uploadUrl: validUrl,
    videoId: "dQw4w9WgXcQ",
    lectureId: validLectureId,
  });
  // Untrusted upload URLs or malformed videoIds/lectureIds are stripped
  const stripped = readSaved(JSON.stringify({ ...base, uploadUrl: "https://evil.example/upload", videoId: "../bad", lectureId: "not-an-object-id" }))!;
  expect(stripped.uploadUrl).toBeUndefined();
  expect(stripped.videoId).toBeUndefined();
  expect(stripped.lectureId).toBeUndefined();

  expect(youtubeTitle({ ...base, part: 1 })).toBe("SQL Evening, 29 Dec 2026");
  expect(youtubeTitle({ ...base, title: "Custom <Lecture> Title", part: 1 })).toBe("Custom Lecture Title");
  expect(youtubeTitle({ ...base, part: 2 })).toBe("SQL Evening, 29 Dec 2026 (Part 2)");
  expect(youtubeTitle({ ...base, className: "A".repeat(140), part: 3 }).length).toBeLessThanOrEqual(100);
  expect(parseUploadedRange("bytes=0-8388607")).toBe(8388608);
  expect(parseUploadedRange(null)).toBe(0);
  expect(parseUploadedRange("invalid")).toBe(0);
  expect(baseVideoMime("video/mp4;codecs=avc1.640033,mp4a.40.2")).toBe("video/mp4");
  expect(baseVideoMime("video/webm;codecs=vp9,opus")).toBe("video/webm");
});
test("after a reload a class goes on in the video it was being recorded into, and in no other", () => {
  const one = (over: Partial<Saved>): Saved => ({ id: "a", classId: "c", sessionId: "today", className: "Batch", at: 1000, seconds: 60, type: FORMATS[0], done: false, ...over }), find = (...all: Saved[]) => toGoOn(all, "today", FORMATS[0])?.id;
  expect(find(one({}))).toBe("a"); expect(find()).toBeUndefined();
  // Finished, on its way to YouTube, another class, or another kind of file.
  for (const no of [{ done: true }, { videoId: "abcdef123" }, { uploadUrl: `${YOUTUBE_UPLOAD_PREFIX}?x` }, { sessionId: "yesterday" }, { type: "video/webm" }]) expect(find(one(no))).toBeUndefined();
  expect(toGoOn([one({ type: "video/webm" })], "today", "video/webm")).toBeUndefined();
  expect(find(one({}), one({ id: "b", at: 2000 }))).toBe("b");
});
test("a recording remembers the size it was begun with", () => {
  const s = { id: "a-1", classId: "c", sessionId: "s", className: "Batch", at: 1, seconds: 65, type: FORMATS[0], done: false }, plan = recordPlan({ light: false, moving: false });
  expect(readSaved(JSON.stringify({ ...s, plan }))?.plan).toEqual(plan);
  for (const bad of [null, 5, {}, { ...plan, width: 0 }, { ...plan, height: 99999 }, { ...plan, fps: "15" }, { ...plan, bitrate: -1 }]) expect(readSaved(JSON.stringify({ ...s, plan: bad }))?.plan).toBeUndefined();
});
