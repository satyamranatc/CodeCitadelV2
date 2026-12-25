import { describe, expect, it } from "vitest";
import type { V3 } from "@/lib/aethria-shape";
import { lob, makeThrow, makeWorld, type Bump } from "@/lib/physics";
import { circleIn, recognise, type Spot } from "@/lib/strokes";

const space = { pull: 9.8, floor: 0, left: -2, right: 2, back: -2, front: 2 }, run = (w: ReturnType<typeof makeWorld>, s: number, fps = 60, rocks: Parameters<typeof w.tick>[1] = []) => { const all: Bump[] = []; for (let i = 0; i < s * fps; i++) all.push(...w.tick(1 / fps, rocks)); return all; };
describe("weight", () => {
  it("falls, bounces lower each time and then lies still on the floor", () => {
    const w = makeWorld(space), b = w.add({ at: [0, 1, 0], r: 0.1 }), hits = run(w, 6); expect(b.at[1]).toBeCloseTo(0.1, 3); expect(b.still).toBeGreaterThan(1); const f = hits.filter((h) => h.b === "floor").map((h) => h.fast); expect(f.length).toBeGreaterThan(2); expect(f.length).toBeLessThan(12); f.slice(1).forEach((x, i) => expect(x).toBeLessThan(f[i]!));
  });
  it("does the same at 30 and at 120 pictures a second", () => { const go = (fps: number) => { const w = makeWorld(space), b = w.add({ at: [0, 1, 0], v: [1, 2, 0.4], r: 0.1 }); run(w, 1, fps); return b.at; }; const [a, b] = [go(30), go(120)]; a.forEach((x, i) => expect(x).toBeCloseTo(b[i]!, 1)); });
  it("never leaves the room or goes through the floor, however hard it is thrown", () => { const w = makeWorld(space); const all = Array.from({ length: 20 }, (_, i) => w.add({ at: [Math.sin(i) * 1.5, 0.5 + (i % 5) * 0.3, Math.cos(i * 2)], v: [Math.sin(i * 7) * 90, -80, Math.cos(i * 3) * 90], r: 0.09 })); for (let i = 0; i < 300; i++) { w.tick(1 / 60); for (const l of all) { expect(l.at.every(Number.isFinite)).toBe(true); expect(l.at[1]).toBeGreaterThan(0.02); expect(Math.abs(l.at[0])).toBeLessThan(2.05); } } });
  it("bumps into other things, and neither ends up inside the other", () => { const w = makeWorld({ ...space, pull: 0 }), a = w.add({ at: [-0.5, 1, 0], v: [2, 0, 0], r: 0.1 }), b = w.add({ at: [0.2, 1, 0], r: 0.1 }); const hits = run(w, 0.6); expect(hits.some((h) => h.a === a.id && h.b === b.id)).toBe(true); expect(b.v[0]).toBeGreaterThan(0.5); expect(b.at[0] - a.at[0]).toBeGreaterThan(0.199); });
  it("can be batted by a palm, and stays where a hand holds it", () => { const w = makeWorld({ ...space, pull: 0 }), a = w.add({ at: [0, 1, 0], r: 0.1 }), h = w.add({ at: [1, 1, 0], r: 0.1, held: true }); run(w, 0.1, 60, [{ id: "palm", at: [-0.12, 1, 0], r: 0.1, v: [1.5, 0, 0] }]); expect(a.v[0]).toBeGreaterThan(1); run(w, 0.3); expect(h.at).toEqual([1, 1, 0]); });
  it("a throw goes as fast as the hand went, and not at all when it rested or was lost", () => {
    const t = makeThrow(); for (let i = 0; i <= 10; i++) t.add([i * 0.05, 1, 0], i * 33); expect(t.speed(330)[0]).toBeCloseTo(1.5, 1); expect(t.speed(600)).toEqual([0, 0, 0]); t.clear(); for (let i = 0; i <= 10; i++) t.add([i * 0.001, 1, 0], i * 33); expect(t.speed(330)).toEqual([0, 0, 0]); t.clear(); for (let i = 0; i <= 5; i++) t.add([i, 1, 0], i * 33); expect(Math.hypot(...t.speed(165))).toBeCloseTo(5);
  });
  it("a lob arrives where and when it should", () => { const w = makeWorld({ ...space, pull: 3 }), from: V3 = [0.5, 0.6, 0], to: V3 = [-0.4, 0.9, 0.5], b = w.add({ at: [...from], v: lob(from, to, 1.2, 3), r: 0.05, ghost: true }); run(w, 1.2); b.at.forEach((x, i) => expect(Math.abs(x - to[i]!)).toBeLessThan(0.1)); });
});
describe("shapes in the air", () => {
  let seed = 5; const luck = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  /** Corners joined by lines, drawn by somebody whose hand isn't steady, starting anywhere and going a little too far. */
  const by = (corners: Spot[], { from = 0, back = false, shake = 5, lean = 0, over = 6 } = {}) => { const ring = [...corners.slice(from), ...corners.slice(0, from)]; if (back) ring.reverse(); const all = [...ring, ring[0]!], out: Spot[] = []; for (let i = 1; i < all.length; i++) for (let k = 0; k < 12; k++) out.push({ x: all[i - 1]!.x + ((all[i]!.x - all[i - 1]!.x) * k) / 12, y: all[i - 1]!.y + ((all[i]!.y - all[i - 1]!.y) * k) / 12 }); out.push(...out.slice(0, over)); const c = Math.cos(lean), s = Math.sin(lean); return out.map((p) => ({ x: 300 + p.x * c - p.y * s + luck() * shake, y: 200 + p.x * s + p.y * c + luck() * shake })); };
  const ring = (n: number, r: (i: number) => number) => Array.from({ length: n }, (_, i) => ({ x: Math.sin((i / n) * Math.PI * 2) * r(i), y: -Math.cos((i / n) * Math.PI * 2) * r(i) }));
  const five = ring(5, () => 100), heart = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return { x: 6 * 16 * Math.sin(a) ** 3, y: -6 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) }; });
  it.each([["circle", ring(30, () => 100)], ["triangle", ring(3, () => 110)], ["square", [{ x: -90, y: -90 }, { x: 90, y: -90 }, { x: 90, y: 90 }, { x: -90, y: 90 }]], ["star", [0, 2, 4, 1, 3].map((i) => five[i]!)], ["star", ring(10, (i) => (i % 2 ? 45 : 110))], ["heart", heart]] as [string, Spot[]][])("knows %s, from any corner, either way round, a little crooked", (name, corners) => {
    for (const from of [0, 1, 2]) for (const back of [false, true]) for (const lean of [-0.2, 0, 0.2]) expect(recognise(by(corners, { from, back, lean, over: name === "circle" ? 2 : 6 }))?.name, `${from} ${back} ${lean}`).toBe(name);
  });
  it("knows a line, and says nothing about a scribble", () => { expect(recognise(Array.from({ length: 30 }, (_, i) => ({ x: i * 8 + luck() * 4, y: i * 3 + luck() * 4 })))?.name).toBe("line"); expect(recognise(Array.from({ length: 60 }, (_, i) => ({ x: 100 * Math.sin(i * 0.9), y: 60 * Math.cos(i * 1.7) })))).toBeNull(); expect(recognise(Array.from({ length: 30 }, (_, i) => ({ x: i * 8, y: 60 * Math.sin(i / 3) })))).toBeNull(); expect(recognise([])).toBeNull(); });
  it("forgives a gap where the ends should meet, but not a half", () => {
    const arc = (part: number) => Array.from({ length: 50 }, (_, i) => ({ x: 100 * Math.cos((i / 49) * Math.PI * 2 * part) + luck() * 3, y: 100 * Math.sin((i / 49) * Math.PI * 2 * part) + luck() * 3 }));
    expect(recognise(arc(0.9))?.name).toBe("circle"); expect(recognise(arc(0.88))?.name).toBe("circle"); expect(recognise(arc(0.6))).toBeNull(); expect(recognise(arc(0.5))).toBeNull();
  });
  it("answers fast enough not to be felt on a phone", () => { const line = by(five, { from: 0, over: 6 }), t = performance.now(); for (let i = 0; i < 20; i++) recognise(line); expect((performance.now() - t) / 20).toBeLessThan(25); });
  it("sees a circle grow, and that it isn't closed yet", () => { const all = by(ring(30, () => 100), { over: 0 }), half = circleIn(all.slice(0, all.length * 0.55))!, full = circleIn(all)!; expect(full.part).toBeGreaterThan(0.9); expect(full.round).toBe(true); expect(full.r).toBeGreaterThan(90); expect(half.part).toBeLessThan(0.85); expect(circleIn(by(five.slice(0, 2)))?.round ?? false).toBe(false); });
});
