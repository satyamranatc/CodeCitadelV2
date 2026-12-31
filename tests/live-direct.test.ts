import { expect, test } from "vitest";
import { cut, DIRECT_MOST, directPlan, isVideoTab, joiner, pace, readDown, readShow, readUp, STEPS } from "@/lib/live-direct";

const plain = { light: false, moving: false }, buf = (p: Uint8Array<ArrayBuffer>) => p.buffer;
test("a picture of any size arrives as it was sent", () => {
  const join = joiner();
  for (const size of [0, 1, 59_999, 60_000, 60_001, 400_000]) {
    const from = Uint8Array.from({ length: size }, (_, i) => (i * 31) % 251), all = cut(from, size % 2 === 0);
    const got = all.map((p) => join(buf(p)));
    expect(got.slice(0, -1).every((x) => x === null)).toBe(true);
    expect(got.at(-1)!.key).toBe(size % 2 === 0); expect(Buffer.compare(Buffer.from(got.at(-1)!.data), Buffer.from(from))).toBe(0);
  }
});
test("pieces without a beginning, and pictures without an end, are let go", () => {
  const join = joiner(), all = cut(new Uint8Array(150_000), true);
  expect(join(buf(all[1]!))).toBeNull(); expect(join(buf(all[2]!))).toBeNull();
  join(buf(all[0]!)); expect(join(buf(cut(new Uint8Array(3), false)[0]!))!.data.length).toBe(3);
  const middle = new Uint8Array(60_001); join(buf(all[0]!)); for (let i = 0; i < 200; i++) expect(join(buf(middle))).toBeNull();
  expect(join(new ArrayBuffer(0))).toBeNull();
});
test("more people, or a slower connection, never ask for more than the internet can send", () => {
  let last = Infinity;
  for (let n = 1; n <= 30; n++) for (let step = 0; step <= STEPS; step++) {
    const p = directPlan(n, plain, step); expect(p.bitrate * n).toBeLessThanOrEqual(18_000_030); expect(p.fps).toBeGreaterThanOrEqual(8); expect(p.width).toBeGreaterThanOrEqual(1600);
    if (!step) { expect(p.bitrate).toBeLessThanOrEqual(last); last = p.bitrate; }
  }
  expect(directPlan(12, plain)).toMatchObject({ width: 2560, height: 1440 }); expect(directPlan(12, { light: true, moving: false }).width).toBe(1920);
});
test("one slow student changes nothing for the class, a slow teacher does, and it comes back", () => {
  let s = { step: 0, bad: 0, good: 0 }; for (let i = 0; i < 20; i++) s = pace(s, 1, 12); expect(s.step).toBe(0);
  s = pace(s, 6, 12); expect(s.step).toBe(0); s = pace(s, 7, 12); expect(s.step).toBe(1);
  for (let i = 0; i < 40; i++) s = pace(s, 12, 12); expect(s.step).toBe(STEPS);
  for (let i = 0; i < 15; i++) s = pace(s, 0, 12); expect(s.step).toBe(STEPS - 1);
  expect(pace({ step: 0, bad: 5, good: 0 }, 0, 0).step).toBe(0);
});
test("what another browser says is only used when ours could have said it", () => {
  const up = (x: unknown) => readUp(JSON.stringify(x)), down = (x: unknown) => readDown(JSON.stringify(x)), show = (x: unknown) => readShow(JSON.stringify(x));
  expect(up({ t: "hand", on: true, x: 1 })).toEqual({ t: "hand", on: true }); expect(up({ t: "key" })).toEqual({ t: "key" }); expect(up({ t: "mute", id: "" })).toEqual({ t: "mute", id: "" });
  for (const bad of [null, 1, [], {}, { t: "hand" }, { t: "mic", on: 1 }, { t: "lower" }, { t: "lower", id: "a".repeat(41) }, { t: "all", people: [] }]) expect(up(bad)).toBeNull();
  expect(readUp("{")).toBeNull(); expect(readUp(new ArrayBuffer(2))).toBeNull(); expect(readUp(`{"t":"key","x":"${"a".repeat(400)}"}`)).toBeNull();
  expect(down({ t: "all", people: [null, { id: 1, name: "a" }, { id: "a", name: "A".repeat(200), teacher: "yes", hand: 2 }] })).toEqual({ t: "all", people: [{ id: "a", name: "A".repeat(80), teacher: false, mic: false, speaking: false, hand: 2 }] });
  for (const bad of [null, {}, { t: "all" }, { t: "all", people: {} }, { t: "all", people: Array(201).fill(null) }, { t: "hand", on: true }]) expect(down(bad)).toBeNull();
  expect(show({ codec: "vp8", w: 1920, h: 1080 })).toEqual({ codec: "vp8", w: 1920, h: 1080 }); expect(show({ off: true })).toEqual({ off: true });
  for (const bad of [null, {}, { codec: "vp8", w: 0, h: 9 }, { codec: "vp8", w: 99_999, h: 9 }, { codec: 1, w: 9, h: 9 }]) expect(show(bad)).toBeNull();
});
test("a video's tab is told apart from the lab's, whoever it belongs to", () => { expect(isVideoTab("6b2ad695801b952135793752.v-1234")).toBe(true); expect(isVideoTab("6b2ad695801b952135793752.1234-v-5")).toBe(false); });

test("claps and small words pass, anything else is dropped", () => {
  expect(readUp('{"t":"cheer","k":"clap"}')).toEqual({ t: "cheer", k: "clap" }); expect(readUp('{"t":"cheer","k":"question"}')).toEqual({ t: "cheer", k: "question" });
  for (const k of ["toString", "<b>", 3, null]) expect(readUp(JSON.stringify({ t: "cheer", k }))).toBeNull();
  expect(readDown(JSON.stringify({ t: "cheer", k: "heart", name: "x".repeat(200) }))).toEqual({ t: "cheer", k: "heart", name: "x".repeat(80) }); expect(readDown('{"t":"cheer","k":"heart"}')).toBeNull();
});
test("a class of forty still fits a teacher's internet", () => { const p = directPlan(DIRECT_MOST, { light: false, moving: false }); expect(p.bitrate * DIRECT_MOST).toBeLessThanOrEqual(18_000_030); expect(p.width).toBeGreaterThanOrEqual(1600); });
test("students hear that the class is recorded, and only a plain yes counts", () => {
  expect(readDown(JSON.stringify({ t: "all", people: [], film: true }))).toEqual({ t: "all", people: [], film: true });
  for (const film of [false, 1, "yes", null]) expect(readDown(JSON.stringify({ t: "all", people: [], film }))).toEqual({ t: "all", people: [] });
});
test("a call by name goes only the way it may, and says how often", () => {
  const up = (x: unknown) => readUp(JSON.stringify(x)), down = (x: unknown) => readDown(JSON.stringify(x));
  expect(up({ t: "call", id: "s1", n: 2 })).toEqual({ t: "call", id: "s1", n: 2 }); expect(up({ t: "here" })).toEqual({ t: "here" }); expect(down({ t: "call", n: 3, name: "x" })).toEqual({ t: "call", n: 3 }); expect(down({ t: "call", n: 5000 })).toEqual({ t: "call", n: 99 });
  for (const n of [0, -1, 1.5, "3", null, undefined]) { expect(down({ t: "call", n }), String(n)).toBeNull(); expect(up({ t: "call", id: "s1", n })).toBeNull(); }
  expect(up({ t: "call", n: 1 })).toBeNull(); expect(down({ t: "here", id: "s1", name: "x".repeat(200) })).toEqual({ t: "here", id: "s1", name: "x".repeat(80) }); expect(down({ t: "here" })).toBeNull();
});
