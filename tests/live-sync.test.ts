import { expect, test } from "vitest";
import { applyPatch, classSign, makePatch, newer, readWire } from "@/lib/live-sync";
const one = (content: string) => [{ name: "main.py", content }], two = (a: string, b: string) => [{ name: "a", content: a }, { name: "b", content: b }];

test("any edit to one file survives being sent as a patch", () => {
  const words = ["", "a", "aa", "aaa", "aba", "print(1)\n", "print(1)\nprint(2)\n", "print(2)\n", "नमस्ते", "नमस्त", "🙂🙂", "🙂"];
  for (const a of words) for (const b of words) {
    const p = makePatch(one(a), one(b));
    if (a === b) expect(p).toBeNull(); else expect(applyPatch(one(a), p!)).toEqual(one(b));
  }
  expect(applyPatch(two("x", "y"), makePatch(two("x", "y"), two("x", "yz"))!)).toEqual(two("x", "yz"));
});
test("what a patch can't say is sent whole", () => {
  expect(makePatch(one("a"), two("a", "b"))).toBeUndefined();
  expect(makePatch(two("a", "b"), two("c", "d"))).toBeUndefined();
  expect(makePatch(one("a"), [{ name: "other.py", content: "a" }])).toBeUndefined();
});
test("a slower copy never undoes a newer one, but a later device does", () => {
  expect(newer({ at: 5000, rev: 1 }, { at: 4000, rev: 2 })).toBe(false);
  expect(newer({ at: 5000, rev: 3 }, { at: 6000, rev: 2 })).toBe(true);
  expect(newer({ at: 60_000, rev: 1 }, { at: 4000, rev: 2 })).toBe(true);
  expect(newer({ at: 5 }, undefined) && newer({ at: 5 }, { at: 5 }) && !newer({ at: 4 }, { at: 5 })).toBe(true);
});
test("a message from another browser is only used when ours could have sent it", () => {
  const good = { t: "code", key: "k", rev: 5, files: one("a"), out: "" }, patch = { t: "patch", key: "k", rev: 6, from: 5, p: { f: 0, s: 1, d: 0, i: "b" } }, read = (x: unknown) => readWire(JSON.stringify(x));
  expect(read(good)).toEqual(good); expect(read(patch)).toEqual(patch); expect(read({ t: "nudge", extra: 1 })).toEqual({ t: "nudge" });
  for (const bad of [null, 3, "x", [], {}, { t: "code" }, { ...good, files: null }, { ...good, files: [] }, { ...good, files: [null] }, { ...good, files: [{ name: 1, content: "a" }] }, { ...good, out: {} }, { ...good, rev: "5" }, { ...good, files: Array(21).fill(one("a")[0]) }, { ...good, files: two("a".repeat(150_000), "b".repeat(150_000)) }, { ...patch, p: null }, { ...patch, p: { f: 0, s: -1, d: 0, i: "" } }, { ...patch, p: { f: 0, s: 0, d: 0, i: 7 } }]) expect(read(bad)).toBeNull();
  expect(readWire("{")).toBeNull(); expect(readWire(new ArrayBuffer(4))).toBeNull();
});
test("students are told to look again when what they see changes, not at every vote", () => {
  const open = { id: "q", open: true, responses: 1 }, d = { live: true, id: "s", title: "T", host: "t", presentCount: 3, lab: null, messages: [{ id: "m" }], activities: [open] };
  expect(classSign({ ...d, presentCount: 4, activities: [{ ...open, responses: 2 }] } as typeof d)).toBe(classSign(d));
  for (const next of [{ messages: [] }, { lab: { key: "k" } }, { activities: [{ ...open, open: false }] }, { activities: [] }, { host: "u" }, { live: false }]) expect(classSign({ ...d, ...next })).not.toBe(classSign(d));
  // A teacher who takes attendance: when it starts and stops, not each tap.
  const roll = { key: "r", open: true }; expect(new Set([d, { ...d, roll }, { ...d, roll: { ...roll, open: false } }, { ...d, roll: { ...roll, key: "r2" } }].map((x) => classSign(x))).size).toBe(4); expect(classSign({ ...d, roll, roster: [{ id: "a", marked: 1 }] } as typeof d)).toBe(classSign({ ...d, roll } as typeof d));
  const shut = { ...open, open: false }; expect(classSign({ ...d, activities: [{ ...shut, responses: 2 }] } as typeof d)).not.toBe(classSign({ ...d, activities: [shut] }));
});
