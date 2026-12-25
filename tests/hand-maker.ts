import type { RawHand, Side } from "@/lib/hands";
import type { Dot } from "@/lib/sight";

/** Hands made of numbers, for tests. `long` is the palm in heights of the picture, `fold` how far each finger is bent (thumb first, 0 is straight), `turn` how far the hand leans. */
export interface Made { x?: number; y?: number; long?: number; fold?: [number, number, number, number, number]; pinch?: number; turn?: number; side?: Side; aspect?: number; gesture?: string }
export const OPEN: Made["fold"] = [0, 0, 0, 0, 0], FIST: Made["fold"] = [1, 1, 1, 1, 1], POINT: Made["fold"] = [1, 0, 1, 1, 1];
export function madeHand({ x = 0.5, y = 0.5, long = 0.2, fold = OPEN, pinch, turn = 0, side = "right", aspect = 16 / 9, gesture = "None" }: Made = {}): RawHand {
  // As the camera sees a right hand with its palm to it: the thumb is on the right. Up is minus.
  const s = side === "right" ? 1 : -1, p: [number, number, number][] = [[0, 0.55, 0]];
  const chain = (from: [number, number], way: number, bones: number[], bend: number) => { const a = way; let [cx, cy] = from, z = 0, dip = 0; p.push([cx, cy, 0]); for (const b of bones) { dip += bend * 1.45; cx += Math.sin(a) * b * Math.cos(dip); cy -= Math.cos(a) * b * Math.cos(dip); z -= Math.sin(dip) * b; p.push([cx, cy, z]); } };
  { const f = fold![0], a = 0.95 - f * 1.35; p.push([0.2, 0.34, 0], [0.36, 0.12, 0], [0.36 + Math.sin(a) * 0.24, 0.12 - Math.cos(a) * 0.24, -0.05 * f], [0.36 + Math.sin(a) * 0.42, 0.12 - Math.cos(a) * 0.42, -0.1 * f]); }
  chain([0.24, -0.42], 0.12, [0.42, 0.26, 0.2], fold![1]); chain([0.02, -0.45], 0.02, [0.46, 0.3, 0.22], fold![2]); chain([-0.18, -0.4], -0.08, [0.42, 0.28, 0.2], fold![3]); chain([-0.36, -0.3], -0.2, [0.34, 0.2, 0.17], fold![4]);
  if (pinch !== undefined) { p[3] = [0.56, -0.36, -0.05]; p[4] = [0.66, -0.64 + pinch / 2, -0.1]; p[6] = [0.42, -0.78, -0.05]; p[7] = [0.58, -0.8, -0.08]; p[8] = [0.66, -0.64 - pinch / 2, -0.1]; }
  const c = Math.cos(turn), n = Math.sin(turn), dots: Dot[] = p.map(([a, b, z]) => { const q = a * s; return { x: x + ((q * c - b * n) * long) / aspect, y: y + (q * n + b * c) * long, z: (z * long) / aspect }; });
  return { dots, side, sure: 0.95, gesture };
}
