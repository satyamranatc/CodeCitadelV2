import { expect, test } from "vitest";
import { applyPatch, makePatch, newer } from "@/lib/live-sync";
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
