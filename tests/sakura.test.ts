import { describe, expect, test } from "vitest";
import { CITADEL_CENTER, createPetalSeeds, createPetalWake, evaluateCamera, evaluatePetal, stepPetalWake } from "@/lib/sakura-physics";

describe("Landing Sakura 3D scroll choreography", () => {
  const seeds = createPetalSeeds();

  test("camera pushes smoothly forward from canopy reveal toward the Citadel without jumps", () => {
    const start = evaluateCamera(0, 1);
    const mid = evaluateCamera(0.5, 1);
    const end = evaluateCamera(1, 1);

    // Camera dollies forward (z decreases) and aims smoothly toward the right-side Citadel.
    expect(start.z).toBeGreaterThan(mid.z);
    expect(mid.z).toBeGreaterThan(end.z);
    expect(end.lookX).toBeGreaterThan(start.lookX);

    // Tree canopy and bottom-left bokeh stay static (zero shift, full opacity).
    expect(start.canopyShiftX).toBe(0);
    expect(end.canopyShiftX).toBe(0);
    expect(end.canopyAlpha).toBe(1);
    expect(end.fgBokehAlpha).toBe(1);

    // Forward and backward scrubbing yields identical continuous poses.
    for (let i = 1; i <= 50; i++) {
      const a = evaluateCamera((i - 1) / 50, 2);
      const b = evaluateCamera(i / 50, 2);
      expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeLessThan(0.15);
    }
  });

  test("petals progressively detach as the user scrolls and converge around the Citadel", () => {
    const activeAt = (p: number) => seeds.filter((s) => evaluatePetal(s, p, 0.5).alpha > 0.05).length;

    const atStart = activeAt(0);
    const atMid = activeAt(0.45);
    const atEnd = activeAt(0.95);

    // Balanced opening petals across canopy stream, Citadel & bokeh lanes, growing as scroll releases more.
    expect(atStart).toBeGreaterThan(35);
    expect(atStart).toBeLessThan(65);
    expect(atMid).toBeGreaterThan(atStart);
    expect(atEnd).toBeGreaterThan(atMid);

    // At destination (p = 1), the majority of petals surround the right-side CodeCitadel.
    const nearCitadel = seeds.filter((s) => {
      const pose = evaluatePetal(s, 1, 1.0);
      if (pose.alpha <= 0.05) return false;
      const dist = Math.hypot(pose.x - CITADEL_CENTER.x, pose.y - CITADEL_CENTER.y);
      return dist <= 5.2;
    }).length;
    expect(nearCitadel).toBeGreaterThan(seeds.length * 0.7);
  });

  test("scrubbing forward and backward is continuous with zero teleport jumps", () => {
    const detached = seeds.filter((s) => !s.ambientLoop).slice(0, 30);
    for (const s of detached) {
      let prev = evaluatePetal(s, 0, 1.2);
      for (let step = 1; step <= 100; step++) {
        const cur = evaluatePetal(s, step / 100, 1.2);
        if (prev.alpha > 0.1 && cur.alpha > 0.1) {
          const jump = Math.hypot(cur.x - prev.x, cur.y - prev.y, cur.z - prev.z);
          expect(jump, `petal ${s.id} at p=${step / 100}`).toBeLessThan(0.55);
        }
        prev = cur;
      }
    }
  });

  test("foreground layer produces optical bokeh depth-of-field blur as petals pass the lens", () => {
    const front = seeds.filter((s) => s.layer === "front");
    expect(front.length).toBeGreaterThan(20);
    const maxBlur = Math.max(...front.map((s) => {
      let peak = 0;
      for (let i = 0; i <= 20; i++) {
        const pose = evaluatePetal(s, i / 20, 1.0, 8.2);
        if (pose.alpha > 0.2) peak = Math.max(peak, pose.blur);
      }
      return peak;
    }));
    expect(maxBlur).toBeGreaterThan(0.5);
  });

  test("fluid cursor wind pushes nearby petals along swipe direction and relaxes smoothly back", () => {
    const wake = createPetalWake();
    const gust = [{ x: 0, y: 0, vx: 10, vy: 2, age: 0, strength: 1 }];
    for (let i = 0; i < 12; i++) stepPetalWake(wake, 0.3, 0.2, 0.5, gust, 1 / 60);
    // Swiped rightward -> petal deflects rightward and gains spin
    expect(wake.ox).toBeGreaterThan(0.15);
    expect(wake.spin).toBeGreaterThan(0.05);

    const peakX = wake.ox;
    // Once cursor stops moving (no active wind nodes), petal glides smoothly back toward its natural trajectory
    for (let i = 0; i < 180; i++) stepPetalWake(wake, 0.3, 0.2, 0.5, [], 1 / 60);
    expect(Math.abs(wake.ox)).toBeLessThan(peakX * 0.25);
    expect(wake.spin).toBeLessThan(0.02);
  });
});
