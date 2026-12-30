import { describe, expect, it } from "vitest";
import { along, createSway, createWind, growTree, JOINTS } from "@/lib/cherry-tree";

/** How far the tree has moved at most, after so many seconds of this wind. */
function furthest(season: "sakura" | "winter", dt: () => number, seconds: number, push?: (wind: ReturnType<typeof createWind>, t: number) => void) {
  const tree = growTree(season), wind = createWind(), sway = createSway(tree); let most = 0;
  for (let t = 0; t < seconds; ) { const d = dt(); t += d; push?.(wind, t); wind.step(d, 0); sway.step(d, wind); for (let i = 0; i < sway.out.length; i += 4) { const far = Math.hypot(sway.out[i]!, sway.out[i + 1]!); if (!(far <= most)) most = far; } }
  return most;
}

describe("the cherry tree", () => {
  it("grows the same tree every time, so the still picture fits it", () => {
    for (const season of ["sakura", "winter"] as const) { const a = growTree(season), b = growTree(season); expect(a.blooms).toEqual(b.blooms); expect(a.branches.length).toBe(b.branches.length); }
  });
  it("hangs every blossom on a branch that exists, in front of or behind it, back to front", () => {
    const { branches, blooms } = growTree("sakura"); expect(blooms.length).toBeGreaterThan(500);
    for (const [i, o] of blooms.entries()) { expect(branches[o.branch]).toBeTruthy(); expect(o.tile).toBeGreaterThanOrEqual(0); expect(o.tile).toBeLessThan(32); if (i) expect(o.z).toBeGreaterThanOrEqual(blooms[i - 1]!.z); }
    for (const [i, b] of branches.entries()) { expect(b.parent).toBeLessThan(i); if (b.parent >= 0) { const at = along(branches[b.parent]!, b.at); expect(Math.hypot(at.x - b.pts[0]!, at.y - b.pts[1]!)).toBeLessThan(40); } }
  });
  it("grows a lighter one for phones", () => { expect(growTree("sakura", 0.8).blooms.length).toBeLessThan(growTree("sakura").blooms.length); });
});

describe("the wind", () => {
  it("sways gently by itself and never stands quite still", () => {
    const calm = furthest("sakura", () => 1 / 60, 20); expect(calm).toBeGreaterThan(4); expect(calm).toBeLessThan(30);
  });
  it("grows with a hand that moves through the tree, and settles again", () => {
    const sweep = furthest("sakura", () => 1 / 60, 3, (w, t) => { if (t < 1.2) w.push(300 + t * 500, 110, 1100, 120); }); expect(sweep).toBeGreaterThan(24); expect(sweep).toBeLessThan(80);
    const wind = createWind(); for (let i = 0; i < 30; i++) { wind.push(400, 100, 1200, 0); wind.step(1 / 60, 0); } const high = wind.stir; for (let i = 0; i < 600; i++) wind.step(1 / 60, 0); expect(high).toBeGreaterThan(0.4); expect(wind.stir).toBeLessThan(0.02);
  });
  it("never jumps from one picture to the next, also with a hand moving fast through it", () => {
    const tree = growTree("sakura"), wind = createWind(), sway = createSway(tree), was = new Float32Array(sway.out.length); let felt = 0, moved = 0;
    for (let f = 0; f < 900; f++) { const t = f / 60; if (t > 3 && t % 4 < 2.5) for (const k of [0, 0.008]) { const a = (t + k) * 3; wind.push(450 + Math.cos(a) * 330, 150 + Math.sin(a * 1.3) * 100, -Math.sin(a) * 990, Math.cos(a * 1.3) * 390); }
      wind.step(1 / 60, 0); sway.step(1 / 60, wind); for (let i = 0; i < was.length; i += 4) { felt = Math.max(felt, Math.abs(sway.out[i + 3]! - was[i + 3]!)); moved = Math.max(moved, Math.hypot(sway.out[i]! - was[i]!, sway.out[i + 1]! - was[i + 1]!)); } was.set(sway.out); }
    expect(felt).toBeLessThan(0.15); expect(moved).toBeLessThan(4);
  });
  it("starts from the pose of the still picture", () => { const wind = createWind(), sway = createSway(growTree("sakura")); wind.step(1 / 60, 0); sway.step(1 / 60, wind); expect(Math.max(...sway.out.map(Math.abs))).toBeLessThan(0.01); });
  it("lets a long bough swing slower than a twig", () => {
    const tree = growTree("sakura"), wind = createWind(), sway = createSway(tree), turns = tree.branches.map(() => 0), last = tree.branches.map(() => 0), own = (i: number) => { const b = tree.branches[i]!, tip = (i * JOINTS + JOINTS - 1) * 4 + 2, p = (b.parent * JOINTS + Math.round(b.at * (JOINTS - 1))) * 4 + 2; return sway.out[tip]! - (b.parent < 0 ? 0 : sway.out[p]!); };
    let before = tree.branches.map((_, i) => own(i)); for (let f = 0; f < 3600; f++) { wind.step(1 / 60, 0); sway.step(1 / 60, wind); const now = tree.branches.map((_, i) => own(i)); now.forEach((x, i) => { const way = Math.sign(x - before[i]!); if (way && last[i] && way !== last[i]) turns[i]!++; if (way) last[i] = way; }); before = now; }
    const short = tree.branches.map((b, i) => [b.length, turns[i]!] as const).filter(([l]) => l < 45), mean = short.reduce((s, [, n]) => s + n, 0) / short.length; expect(turns[0]!).toBeLessThan(mean * 0.7);
  });
  it("stays in one piece on a slow or stumbling device", () => {
    const steps = [0, 0.05, 0.004, 0.05, 0.033], stumble = () => { steps.push(steps.shift()!); return steps[0]! || 0.001; };
    for (const season of ["sakura", "winter"] as const) { const calm = furthest(season, () => 1 / 60, 15), rough = furthest(season, stumble, 15); expect(Number.isFinite(rough)).toBe(true); expect(Math.abs(rough - calm)).toBeLessThan(6); }
  });
  it("carries a branch along with the one it grows from", () => {
    const tree = growTree("sakura"), wind = createWind(), sway = createSway(tree); for (let i = 0; i < 200; i++) { wind.step(1 / 60, 0); sway.step(1 / 60, wind); }
    tree.branches.forEach((b, i) => { if (b.parent < 0) return; const f = b.at * (JOINTS - 1), j = Math.min(JOINTS - 2, Math.floor(f)), p = (b.parent * JOINTS + j) * 4, y = sway.out[p + 1]! + (sway.out[p + 5]! - sway.out[p + 1]!) * (f - j); expect(sway.out[i * JOINTS * 4 + 1]!).toBeCloseTo(y, 3); });
  });
});
