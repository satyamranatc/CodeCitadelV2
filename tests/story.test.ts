import { describe, expect, test } from "vitest";
import { grownAt, growTree, reaches } from "@/lib/cherry-tree";
import { climbing, createGlide, curve, opening, passing, saying, type Opening } from "@/lib/story-path";
import { createThreads, KNOTS } from "@/lib/threads";

const all = (o: Opening) => [o.ajar, o.out, o.rope, o.tree, o.wood, o.bloom, o.threads, o.flight, o.built, o.air, o.near, ...o.lines, o.words, o.skip, o.hint];

describe("the opening", () => {
  test("starts with one closed block and one line, and ends on the hero as it always was", () => {
    const a = opening(0), z = opening(1);
    expect(a).toMatchObject({ ajar: 0, out: 0, rope: 0, tree: 0, wood: 0, bloom: 0, flight: 0, built: 0, words: 0, lines: [1, 0, 0], skip: 1, hint: 1 });
    expect(z).toMatchObject({ ajar: 0, rope: 1, tree: 1, wood: 1, bloom: 1, threads: 0, flight: 1, built: 1, air: 1, near: 1, words: 1, lines: [0, 0, 0], skip: 0, hint: 0 });
  });
  test("changes little by little", () => { for (let i = 1; i <= 1000; i++) { const a = all(opening((i - 1) / 1000)), b = all(opening(i / 1000)); b.forEach((v, n) => { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); expect(Math.abs(v - a[n]!)).toBeLessThan(0.04); }); } });
  test("never says two things at once, and the bark is there before the threads go", () => { for (let i = 0; i <= 200; i++) { const o = opening(i / 200); expect(o.lines.filter((v) => v > 0.02).length).toBeLessThan(2); if (o.threads < 0.999) expect(o.wood).toBeGreaterThan(0.95); } });
});

describe("the story", () => {
  test.each([["on a large screen", climbing], ["on a phone", passing]] as const)("the block climbs to the top, and the citadel moves without a jump %s", (_, pose) => {
    expect(pose(0)).toMatchObject({ climb: 0, turn: 0, tilt: 0, zoom: 1, rise: 0, ring: 0 }); expect(pose(1).climb).toBe(6); expect(pose(1).ring).toBeCloseTo(1, 2);
    for (let i = 1; i <= 500; i++) { const a = pose((i - 1) / 500), b = pose(i / 500); expect(b.climb).toBeGreaterThanOrEqual(a.climb); for (const k of ["turn", "tilt", "zoom", "rise", "ring"] as const) expect(Math.abs(b[k] - a[k])).toBeLessThan(0.02); }
  });
  test("says one thing after another, and the first is there at the start", () => { expect(saying(0, 3).map((s) => s.seen)).toEqual([1, 0, 0, 0]); expect(saying(1, 3).map((s) => Math.round(s.seen))).toEqual([0, 0, 0, 1]); for (let i = 0; i <= 300; i++) expect(saying(i / 300, 3).filter((s) => s.seen > 0.1).length).toBeLessThan(2); });
  test("a curve goes through its points and never beyond them", () => { const f = curve([[0, 0], [1, 2], [2, 2], [3, -1]]); expect([0, 1, 2, 3].map(f)).toEqual([0, 2, 2, -1]); for (let x = 0; x <= 3; x += 0.01) { expect(f(x)).toBeLessThanOrEqual(2 + 1e-9); expect(f(x)).toBeGreaterThanOrEqual(-1 - 1e-9); } });
});

describe("the gliding scroll", () => {
  test("one turn of the wheel becomes one glide that ends where the page is", () => { const g = createGlide(); g.jump(0); let last = 0, most = 0; for (let i = 0; i < 180; i++) { const at = g.step(400, 1 / 60); expect(at).toBeGreaterThanOrEqual(last); expect(at).toBeLessThanOrEqual(400); most = Math.max(most, at - last); last = at; } expect(last).toBe(400); expect(most).toBeLessThan(25); });
  test("comes out the same at any number of pictures a second", () => { const at = (fps: number) => { const g = createGlide(); g.jump(0); for (let i = 0; i < fps / 2; i++) g.step(400, 1 / fps); return g.at; }; expect(at(20)).toBeCloseTo(at(120), 3); });
});

describe.each(["sakura", "winter"] as const)("the threads in %s", (season) => {
  const threads = createThreads(growTree(season, 0.3), 90), ground = { w: 1440, h: 900, wide: true, tree: { x: -20, y: 0, k: 0.85 } }, calm = { time: 2, push: 0 }; threads.lay(ground);
  const knots = () => Array.from(threads.out);
  test("hide in the block at first, and end along the boughs of the tree", () => {
    threads.step(opening(0), 890, 450, calm); for (let i = 0; i < threads.out.length; i += 4) expect(Math.hypot(threads.out[i]! - 890, threads.out[i + 1]! - 450)).toBeLessThan(1);
    threads.step({ ...opening(1), wood: 0 }, 890, 450, calm); for (let k = 0; k < 90; k++) { const foot = k * KNOTS * 4, tip = foot + (KNOTS - 1) * 4; expect(threads.out[foot]!).toBeLessThan(0); expect(threads.out[tip]!).toBeLessThan(900); expect(threads.out[tip + 1]!).toBeLessThan(420); }
  });
  test("are as thick as they should be, and vanish inside the bark once it has grown round them", () => {
    const thick = () => Array.from({ length: 90 }, (_, k) => threads.out[(k * KNOTS + 20) * 4 + 3]!); threads.step(opening(0.5), 890, 450, calm); const before = thick(); expect(Math.min(...before)).toBeGreaterThan(0.5); expect(Math.max(...before) / Math.min(...before)).toBeGreaterThan(1.8);
    threads.step(opening(0.93), 890, 450, calm); for (const t of thick()) expect(t).toBeLessThan(0.001);
  });
  test("move on without a jump from the first to the last moment", () => {
    threads.step(opening(0), 890, 450, calm); let was = knots(), most = 0, fine = true; for (let i = 1; i <= 400; i++) { threads.step(opening(i / 400), 890, 450, calm); const now = knots(); for (let j = 0; j < now.length; j++) { fine &&= Number.isFinite(now[j]!); if (j % 4 < 2) most = Math.max(most, Math.abs(now[j]! - was[j]!)); } was = now; } expect(fine).toBe(true); expect(most).toBeLessThan(45);
  });
});

describe("the bark", () => {
  const tree = growTree("sakura", 0.3), { foot, far } = reaches(tree);
  test("knows how far every branch is from the root", () => { tree.branches.forEach((b, i) => { if (b.parent < 0) expect(foot[i]).toBe(0); else expect(foot[i]!).toBeGreaterThanOrEqual(foot[b.parent]!); expect(foot[i]! + b.length).toBeLessThanOrEqual(far + 1e-3); }); });
  test("grows from the root to the twigs, and is all there in the end", () => { expect(grownAt(0, 0)).toBe(0); expect(grownAt(1, 1)).toBe(1); for (let i = 0; i <= 50; i++) { const w = i / 50; expect(grownAt(w, 0.2)).toBeGreaterThanOrEqual(grownAt(w, 0.8)); if (i) expect(grownAt(w, 0.5)).toBeGreaterThanOrEqual(grownAt((i - 1) / 50, 0.5)); } });
});
