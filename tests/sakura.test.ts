import { describe, expect, test } from "vitest";
import { createAir, createFlock, stepFlake, type Flake, type Stage } from "@/lib/petal-flight";
import { evaluateCamera } from "@/lib/sakura-physics";

const stage = (more: Partial<Stage> = {}): Stage => ({ w: 5.1, h: 3.2, eye: 9.4, midX: 0, midY: 0, slantX: 0, slantY: 0, progress: 0, ring: 0, air: 1, at: { x: 2.5, y: -0.7, z: -0.25 }, radius: 2.5, lean: 0.62, words: true, ...more });
const fly = (seconds: number, s: Stage, more: { speed?: number; fps?: number; flock?: ReturnType<typeof createFlock>; air?: ReturnType<typeof createAir> } = {}) => {
  const { speed = 0, fps = 60, flock = createFlock(), air = createAir() } = more; let at = 0; for (let i = 0; i < seconds * fps; i++) { at += speed / fps; air.step(1 / fps, at); flock.step(1 / fps, air, s); } return { flock, air };
};
const mean = (all: number[]) => all.reduce((a, b) => a + b, 0) / all.length;

test("the eye moves forward towards the citadel without a jump", () => {
  const start = evaluateCamera(0, 1), end = evaluateCamera(1, 1); expect(end.z).toBeLessThan(start.z); expect(end.lookX).toBeGreaterThan(start.lookX);
  for (let i = 1; i <= 50; i++) { const a = evaluateCamera((i - 1) / 50, 2), b = evaluateCamera(i / 50, 2); expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeLessThan(0.15); }
});

describe("the wind", () => {
  test("blows on when the page goes down, back when it goes up, and dies down slowly", () => {
    for (const way of [1, -1]) { const { air } = fly(1, stage(), { speed: 0.5 * way }); expect(air.push * way).toBeGreaterThan(0.6); let last = Math.abs(air.push); for (let i = 0; i < 60; i++) { air.step(1 / 60, 0.5 * way); expect(Math.abs(air.push)).toBeLessThanOrEqual(last + 1e-9); last = Math.abs(air.push); } expect(last).toBeGreaterThan(0.15); for (let i = 0; i < 600; i++) air.step(1 / 60, 0.5 * way); expect(Math.abs(air.push)).toBeLessThan(0.01); }
  });
  test("doesn't blow because a page opens halfway down", () => { const air = createAir(); air.step(1 / 60, 0); air.step(1 / 60, 0.8); expect(Math.abs(air.push)).toBeLessThan(0.05); });
  test("carries the petals along, and scrolling makes them faster in its own direction", () => {
    const speed = (v: number) => mean(fly(2, stage(), { speed: v }).flock.petals.filter((p) => p.seen > 0.1).map((p) => p.vx)); const calm = speed(0); expect(calm).toBeGreaterThan(0.1); expect(speed(0.5)).toBeGreaterThan(calm + 0.8); expect(speed(-0.5)).toBeLessThan(-0.5);
  });
});

describe("the petals", () => {
  test("never jump, sink gently, and stay in the picture", () => {
    const flock = createFlock(), air = createAir(), s = stage(); let was = flock.petals.map((p) => ({ x: p.x, y: p.y, seen: p.seen })), most = 0, fine = true; const fell: number[] = [];
    for (let i = 0; i < 1200; i++) { air.step(1 / 60, 0); flock.step(1 / 60, air, s); flock.petals.forEach((p, n) => { const b = was[n]!; if (i && p.seen > 0.05 && b.seen > 0.05) { most = Math.max(most, Math.hypot(p.x - b.x, p.y - b.y)); fell.push(p.vy); } fine &&= Number.isFinite(p.x + p.y + p.z + p.rx); }); was = flock.petals.map((p) => ({ x: p.x, y: p.y, seen: p.seen })); }
    expect(fine).toBe(true); expect(most).toBeLessThan(0.12); expect(mean(fell)).toBeLessThan(-0.05); const there = flock.petals.filter((p) => p.seen > 0.3).length; expect(there).toBeGreaterThan(25); expect(there).toBeLessThan(80);
  });
  test("come together in a whole circle round the citadel, in front of it and behind it, and let go again", () => {
    const s = stage({ ring: 1, progress: 1 }), { flock, air } = fly(9, s), held = flock.petals.filter((p) => p.held > 0.9 && p.seen > 0.5); expect(held.length).toBeGreaterThan(110);
    const parts = new Array<number>(12).fill(0); for (const p of held) { const dx = p.x - s.at.x, dy = p.y - s.at.y, dz = p.z - s.at.z, b = -dy * Math.sin(s.lean) + dz * Math.cos(s.lean), far = Math.hypot(dx, b) / s.radius; expect(far).toBeGreaterThan(0.7); expect(far).toBeLessThan(1.45); parts[Math.floor(((Math.atan2(b, dx) / 6.28319 + 1) % 1) * 12)]!++; }
    expect(Math.min(...parts)).toBeGreaterThan(3); expect(held.filter((p) => p.front).length).toBeGreaterThan(30); expect(held.filter((p) => !p.front).length).toBeGreaterThan(30);
    fly(6, Object.assign(s, { ring: 0 }), { flock, air }); expect(flock.petals.filter((p) => p.held > 0.1).length).toBe(0);
  });
  test("are only a few while the page opens", () => { const few = fly(4, stage({ air: 0 })).flock.petals.filter((p) => p.seen > 0.2).length; expect(few).toBeGreaterThan(2); expect(few).toBeLessThan(14); });
  test("fly much the same at twenty pictures a second as at sixty", () => { const at = (fps: number) => fly(6, stage({ ring: 1 }), { fps }).flock.petals.filter((p) => p.held > 0.8).length; expect(Math.abs(at(20) - at(60))).toBeLessThan(25); });
  test("get out of the way of the words, and those that don't are faint", () => {
    const { flock } = fly(14, stage()); for (const p of flock.petals) { const k = (9.4 - p.z) / 9.4, x = p.x / (5.1 * k), y = p.y / (3.2 * k); if (x > -0.7 && x < -0.2 && Math.abs(y) < 0.2) expect(p.seen).toBeLessThan(0.75); }
  });
});

test("snow falls, goes with the wind, and comes back in on the other side", () => {
  const flake: Flake = { x: 0, y: 0, z: 0, fall: 0.5, light: 0.8, sway: 0.3, beat: 0.8, phase: 1, vx: 0, vy: 0 }, air = createAir(), flow = { x: 0, y: 0, z: 0 }; let down = 0;
  for (let i = 0; i < 3600; i++) { air.step(1 / 60, 0); stepFlake(flake, 1 / 60, air, 7, flow); down += flake.vy; expect(Math.abs(flake.x)).toBeLessThanOrEqual(7); expect(Math.abs(flake.y)).toBeLessThanOrEqual(6); } expect(down / 3600).toBeLessThan(-0.25);
});
