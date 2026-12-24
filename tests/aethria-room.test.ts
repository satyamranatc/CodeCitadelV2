import { describe, expect, it, test } from "vitest";
import { ACTS, ALONE, ASKS, hop, resting, ROOM_SAYS, type ActName, type Pose } from "@/lib/aethria-acts";
import { around, DEEP, floorHit, front, halfWidth, OUTLINE, partAt, pinch, SIZE, sized, tallWords, touched, walk, wayFor, wrap } from "@/lib/aethria-shape";

const numbers = (p: Pose) => [p.y, p.squash, p.pitch, p.roll, p.twist, p.star, p.starTurn, p.lookX, p.lookY, p.own, p.stepL, p.stepR, ...p.left, ...p.right];
const at = (name: ActName, t: number) => { const p = resting(3); ACTS[name].play(t, p); return p; };

describe("the shape", () => {
  it("is closed, stands on the floor and never folds back on itself", () => {
    expect(OUTLINE[0]![0]).toBe(0); expect(OUTLINE.at(-1)![0]).toBe(0); for (const [w, y] of OUTLINE) { expect(w).toBeGreaterThanOrEqual(0); expect(y).toBeGreaterThan(0); }
    OUTLINE.slice(1).forEach(([, y], i) => expect(y).toBeLessThanOrEqual(OUTLINE[i]![1] + 1e-9)); expect(halfWidth(0.3)).toBeGreaterThan(halfWidth(0.8)); expect(halfWidth(2)).toBe(0);
  });
  it("puts the face on the surface", () => {
    for (const y of [0.3, 0.57, 0.8]) { expect(front(0, y)).toBeCloseTo(halfWidth(y) * DEEP, 2); expect(front(0.1, y)).toBeCloseTo(front(-0.1, y), 6); expect(front(9, y)).toBe(0); }
    for (const a of [0.2, 0.7, 1.1]) { const [x, y, z] = around(a, 0.4); expect(front(x, y)).toBeCloseTo(z, 3); }
  });
});
describe("fingers", () => {
  it("find Aethria, and which part of it", () => {
    const hit = touched([0, 0.57, 3], [0, 0, -1])!; expect(hit[2]).toBeGreaterThan(0.3); expect(partAt(hit)).toBe("eye"); expect(partAt([0, 1.05, 0])).toBe("star"); expect(partAt([0, 0.3, 0.3])).toBe("belly");
    expect(touched([2, 0.57, 3], [0, 0, -1])).toBeNull(); expect(touched([0, 0.57, 3], [0, 0, 1])).toBeNull();
  });
  it("land on the floor, but not in the sky or in the next street", () => {
    expect(floorHit([0, 1.4, 0], [0, -0.7, -0.7], 0)).toEqual([0, 0, expect.closeTo(-1.4)]); expect(floorHit([0, 1.4, 0], [0, 0.1, -1], 0)).toBeNull(); expect(floorHit([0, 1.4, 0], [0, -0.03, -1], 0)).toBeNull(); expect(floorHit([0, 1.4, 0], [0, -1, 0], 2)).toBeNull();
  });
  it("resize by how far they part and turn by how far they twist", () => {
    const a = { x: 100, y: 100 }, b = { x: 200, y: 100 }; expect(pinch(a, b, { x: 50, y: 100 }, { x: 250, y: 100 })).toEqual({ grow: 2, turn: expect.closeTo(0) });
    // Clockwise on the glass is clockwise seen from above.
    expect(pinch(a, b, { x: 100, y: 100 }, { x: 100, y: 200 }).turn).toBeCloseTo(-Math.PI / 2); expect(pinch(a, a, a, b).grow).toBe(1);
    expect(sized(1, 99)).toBe(SIZE.most); expect(sized(1, 0)).toBe(SIZE.least); expect(tallWords(0.7)).toBe("70 cm tall"); expect(tallWords(1.24)).toBe("1.2 m tall"); expect(wrap(Math.PI * 2 + 0.5)).toBeCloseTo(0.5);
  });
});
describe("moving", () => {
  test.each(Object.keys(ACTS) as ActName[])("%s stays in one piece", (name) => {
    const long = Math.min(ACTS[name].long, 12); for (let t = 0; t <= long; t += 0.05) for (const n of numbers(at(name, t))) { expect(Number.isFinite(n)).toBe(true); expect(Math.abs(n)).toBeLessThan(20); }
  });
  it("comes up from under the floor, and stands on it at the end", () => { expect(at("arrive", 0).y).toBeLessThan(-1.2); expect(at("arrive", 1.3).y).toBeGreaterThan(0.2); expect(at("arrive", 1.75).y).toBeCloseTo(0); expect(at("arrive", 5).y).toBeCloseTo(0); });
  it("only goes through the floor to arrive", () => { for (const name of Object.keys(ACTS) as ActName[]) if (name !== "arrive") for (let t = 0; t < 6; t += 0.05) expect(at(name, t).y, name).toBeGreaterThanOrEqual(0); });
  it("walks in whole hops that begin and end on the floor", () => { expect(walk(2, 0.7).hops).toBeGreaterThan(walk(1, 0.7).hops); expect(walk(0.01, 2).hops).toBe(1); for (const k of [0, 1, 2]) { const p = resting(0); hop(p, k); expect(p.y).toBeCloseTo(0); } });
  it("has words for everything a visitor can ask for, and never sleeps by surprise", () => { for (const [act] of ASKS) expect(ROOM_SAYS[act as keyof typeof ROOM_SAYS]?.length, act).toBeGreaterThan(0); expect(ALONE.every((a) => Number.isFinite(ACTS[a].long))).toBe(true); });
});
it("gives every device the best it can do", () => {
  expect(wayFor({ xr: true, camera: true, phone: true })).toBe("xr"); expect(wayFor({ xr: false, camera: true, phone: true })).toBe("camera"); expect(wayFor({ xr: false, camera: true, phone: false })).toBe("studio"); expect(wayFor({ xr: false, camera: false, phone: true })).toBe("studio");
});
