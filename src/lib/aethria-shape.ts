/**
 * The sums behind Aethria in 3D: its shape, taken from the drawing in aethria-mascot.tsx, and what fingers and rays do to it.
 * One unit is 100 of the drawing's. The floor is y = 0 and it looks along +z. Nothing here knows about three.js.
 */
export type V3 = [x: number, y: number, z: number];

/** From the floor to the top of the star. */
export const TALL = 1.2;
export const SIZE = { least: 0.15, usual: 0.7, most: 2.4 } as const;
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const smooth = (x: number, a = 0, b = 1) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** The same angle, between -π and π. */
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

const FLOOR = 119, quad = (a: number, b: number, c: number, t: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
const steps = (n: number) => Array.from({ length: n }, (_, i) => (i + 1) / n);
/** The body's outline from the tip down, as [half its width, height]: a round tip, straight sides, soft corners, a flat base. */
export const OUTLINE: [half: number, y: number][] = [
  // The tip is a piece of a ball that runs into the straight sides without a crease.
  [0, 20.65], ...steps(10).map((t): [number, number] => [11.9 * Math.sin(t * 1.18), 32.53 - 11.9 * Math.cos(t * 1.18)]),
  ...steps(12).map((t): [number, number] => [11 + 28 * t, 28 + 68 * t]),
  ...steps(9).map((t): [number, number] => [quad(39, 43, 28, t), quad(96, 110, 111, t)]), [14, 111], [0, 111],
].map(([w, y]) => [w! / 100, (FLOOR - y!) / 100]);

/** Half the body's width at a height. */
export function halfWidth(y: number) {
  for (let i = 1; i < OUTLINE.length - 2; i++) { const [w0, y0] = OUTLINE[i - 1]!, [w1, y1] = OUTLINE[i]!; if (y <= y0 && y >= y1) return w0 + ((w1 - w0) * (y0 - y)) / Math.max(1e-6, y0 - y1); }
  return 0;
}
/** How deep it is for its width. */
export const DEEP = 0.78;
const SIDES: [number, number][] = [[0, 1], [0, -1], [1, 0], [-1, 0], [0.6, 0.6], [-0.6, 0.6], [0.6, -0.6], [-0.6, -0.6]], SOFT = 16;
/** How far the cut crystal reaches in a direction, seen from above: eight flat sides that meet in softly rounded edges. 0 is the front. */
export function reach(angle: number) { const x = Math.sin(angle), z = Math.cos(angle); return SIDES.reduce((sum, [a, b]) => sum + Math.max(0, a * x + b * z) ** SOFT, 0) ** (-1 / SOFT); }
export const around = (angle: number, y: number, out = 0): V3 => { const w = halfWidth(y), r = reach(angle); return [Math.sin(angle) * (r * w + out), y, Math.cos(angle) * (r * w * DEEP + out)]; };
/** The front of the body at a place on the drawing, for putting a face on it. */
export function front(x: number, y: number): number {
  const w = halfWidth(y); if (Math.abs(x) >= w) return 0;
  let a = 0, b = Math.PI / 2;
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (Math.sin(m) * reach(m) * w < Math.abs(x)) a = m; else b = m; }
  return Math.cos(a) * reach(a) * w * DEEP;
}

/** Where a finger's ray meets Aethria, in its own units, or null. It is a soft egg a little larger than the body, so small ones can be caught too. */
export function touched(from: V3, way: V3, grow = 1): V3 | null {
  const c: V3 = [0, 0.56, 0], r: V3 = [0.45 * grow, 0.64 * grow, 0.36 * grow], o = from.map((v, i) => (v - c[i]!) / r[i]!), d = way.map((v, i) => v / r[i]!);
  const A = d.reduce((s, v) => s + v * v, 0), B = d.reduce((s, v, i) => s + v * o[i]!, 0), C = o.reduce((s, v) => s + v * v, 0) - 1, in4 = B * B - A * C;
  if (in4 < 0 || A === 0) return null;
  const t = (-B - Math.sqrt(in4)) / A; if (t < 0) return null;
  return [from[0] + way[0] * t, from[1] + way[1] * t, from[2] + way[2] * t];
}
export type Part = "star" | "eye" | "belly";
export const partAt = ([x, y]: V3): Part => (y > 0.93 ? "star" : y > 0.48 && y < 0.67 && Math.abs(x) < 0.22 ? "eye" : "belly");

/** Where a ray lands on a level floor. Nothing for a ray that looks up, or that lands further off than `most` metres. */
export function floorHit(from: V3, way: V3, y: number, most = 12): V3 | null {
  if (way[1] > -0.02) return null;
  const t = (y - from[1]) / way[1]; if (t <= 0) return null;
  const x = way[0] * t, z = way[2] * t; if (Math.hypot(x, z) > most) return null;
  return [from[0] + x, y, from[2] + z];
}

export interface Finger { x: number; y: number }
/** What two fingers did since they came down: how much larger, and how far round as seen from above. */
export function pinch(a0: Finger, b0: Finger, a1: Finger, b1: Finger) {
  const before = Math.hypot(b0.x - a0.x, b0.y - a0.y), after = Math.hypot(b1.x - a1.x, b1.y - a1.y);
  return { grow: before < 8 ? 1 : after / before, turn: -wrap(Math.atan2(b1.y - a1.y, b1.x - a1.x) - Math.atan2(b0.y - a0.y, b0.x - a0.x)) };
}
export const sized = (from: number, grow: number) => clamp(from * grow, SIZE.least, SIZE.most);
/** "70 cm tall", "1.2 m tall". */
export const tallWords = (m: number) => (m < 1 ? `${Math.round(m * 100)} cm tall` : `${m.toFixed(1)} m tall`);

/** A walk in little hops: how many, and how long it takes. Longer legs take longer hops. */
export function walk(far: number, size: number) { const hops = Math.max(1, Math.round(far / (size * 0.42))); return { hops, long: clamp(hops * 0.34, 0.34, 6) }; }

/** "mirror" is the front camera: you and Aethria side by side. */
export type Way = "xr" | "camera" | "mirror" | "studio";
/** The best a device can do: real AR, else its camera and motion sensors, else a stage on the page. */
export const wayFor = (can: { xr: boolean; camera: boolean; phone: boolean }): Exclude<Way, "mirror"> => (can.xr ? "xr" : can.camera && can.phone ? "camera" : "studio");
