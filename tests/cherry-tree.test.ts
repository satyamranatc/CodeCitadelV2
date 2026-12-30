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
    const sweep = furthest("sakura", () => 1 / 60, 3, (w, t) => { if (t < 1.2) w.push(300 + t * 500, 110, 1100, 120); }); expect(sweep).toBeGreaterThan(40); expect(sweep).toBeLessThan(140);
    const wind = createWind(); for (let i = 0; i < 30; i++) { wind.push(400, 100, 1200, 0); wind.step(1 / 60, 0); } const high = wind.stir; for (let i = 0; i < 600; i++) wind.step(1 / 60, 0); expect(high).toBeGreaterThan(0.4); expect(wind.stir).toBeLessThan(0.02); expect(wind.puffs.length).toBe(0);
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
