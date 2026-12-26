import { expect, test } from "vitest";
import { mayNudge, NOT_YET, nudged, nudgeWords, sentOff, thanksFor, wrote, type Liked } from "@/lib/nudge";
import type { PostKind } from "@/lib/types";

const DAY = "2026-12-26", NEXT = "2026-12-27", MIN = 60_000, T = 1_800_000_000_000;
test("ten likes in a row bring her out once, and she comes a few times a day at most", () => {
  let m = NOT_YET; expect(mayNudge(m, T, DAY)).toBe(true); m = nudged(m, T, DAY);
  for (let i = 1; i < 10; i++) expect(mayNudge(m, T + i * 3000, DAY)).toBe(false);
  expect(mayNudge(m, T + MIN, DAY)).toBe(true);
  let came = 1; for (let i = 2; i < 40; i++) if (mayNudge(m, T + i * MIN, DAY)) { came++; m = wrote(nudged(m, T + i * MIN, DAY)); }
  expect(came).toBe(6); expect(mayNudge(m, T + 1440 * MIN, NEXT)).toBe(true);
});
test("three times without an answer is an answer, and so is the cross, until tomorrow", () => {
  let m = NOT_YET; for (let i = 0; i < 3; i++) { expect(mayNudge(m, T + i * MIN, DAY)).toBe(true); m = nudged(m, T + i * MIN, DAY); }
  expect(mayNudge(m, T + 60 * MIN, DAY)).toBe(false); expect(mayNudge(wrote(m), T + 60 * MIN, DAY)).toBe(true); expect(mayNudge(m, T + 1440 * MIN, NEXT)).toBe(true);
  const off = sentOff(nudged(NOT_YET, T, DAY), DAY); expect(mayNudge(off, T + 60 * MIN, DAY)).toBe(false); expect(mayNudge(off, T + 1440 * MIN, NEXT)).toBe(true);
  // A clock that was set back doesn't keep her away.
  expect(mayNudge(nudged(NOT_YET, T + 900 * MIN, DAY), T, DAY)).toBe(true);
});
const KINDS: PostKind[] = ["talk", "win", "built", "found", "help", "pick", "placement"], post = (x: Partial<Liked> = {}): Liked => ({ kind: "talk", name: "Aarav", by: "learner", comments: 0, ...x }), all = (p: Liked, ji: string) => Array.from({ length: 12 }, (_, n) => nudgeWords(p, ji, n)[1]);
test("her words change, fit in two or three short lines and suit the post", () => {
  for (const kind of KINDS) for (const by of ["learner", "teacher", "aethria"] as const) for (const ji of ["", "Kavita ji"]) for (const w of all(post({ kind, by }), ji)) expect(w.length, w).toBeLessThanOrEqual(80);
  expect(new Set(all(post(), "")).size).toBeGreaterThanOrEqual(5); expect(all(post(), "").join()).toContain("go first"); expect(all(post({ comments: 3 }), "").join()).not.toContain("go first");
  expect(all(post({ kind: "help" }), "").join()).toContain("Aarav is stuck"); expect(all(post({ kind: "help", by: "teacher", name: "Kavita ji" }), "").join()).not.toContain("stuck");
});
test("a teacher is asked politely: by name with ji, without a joke, a cheer or a judgement", () => {
  for (const kind of KINDS) for (const by of ["learner", "teacher", "aethria"] as const) { const p = post({ kind, by });
    for (const w of [...all(p, "Kavita ji"), thanksFor(p, "Kavita ji", 0)[1]]) { expect(w).toContain("Kavita ji"); expect(w).not.toMatch(/!|psst|hug|yay|great|good job|well done|you should/i); } }
});
