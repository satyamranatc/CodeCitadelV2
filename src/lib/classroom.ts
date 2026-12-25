/** Who stands where while something is on the board: the person, Aethria and the board share one screen, and none covers another. All in pixels. */
import { clamp } from "./aethria-shape";

export interface Box { x: number; y: number; w: number; h: number }
/** The person: the middle of their picture and its height, as parts of the screen, so it survives a turned phone. */
export interface Placed { x: number; y: number; tall: number }
export interface Classroom { board: Box; /** How large the screen was. */ w: number; h: number; /** Where Aethria's feet are, and how tall it is. */ aethria: { x: number; y: number; tall: number }; person: Placed; side: "left" | "right"; wide: boolean }
/** Width by height of the person's picture. */
export const PERSON_SHAPE = 0.82;
export const PERSON_LEAST = 0.14, PERSON_MOST = 0.92;

/**
 * `mine` is where the person put themselves, or null for the usual corner. On a wide screen the board has one side and the two of them the other.
 * On a phone the board is above, and they stand in a row below it. `foot` is what the buttons at the bottom need, `head` what the ones at the top do.
 */
export function classroom(w: number, h: number, mine: Placed | null, { head = 12, foot = 92, alone = false } = {}): Classroom {
  const wide = w > h * 1.05, short = h < 480; if (short) { head = Math.min(head, 12); foot = 12; }
  // Without a camera there is nobody to place, so Aethria has that room for itself.
  if (alone) {
    const person: Placed = { x: 2, y: 2, tall: 0.1 }, gap = clamp(w * 0.02, 12, 28);
    if (wide) { const column = clamp(w * 0.22, 150, 340), tall = Math.min(h * 0.4, column * 1.05); return { w, h, board: { x: gap, y: head, w: w - column - gap * 2, h: h - head - (short ? foot + 58 : foot) }, aethria: { x: w - column / 2, y: h - (short ? 16 : foot * 0.7), tall }, person, side: "right", wide }; }
    const row = clamp(h * 0.19, 110, 200); return { w, h, board: { x: 12, y: head, w: w - 24, h: h - head - foot - row - 12 }, aethria: { x: w / 2, y: h - foot - 8, tall: row * 0.8 }, person, side: "right", wide };
  }
  if (wide) {
    const person = mine ?? { x: 1 - 0.13, y: 1 - (short ? 0.29 : 0.24), tall: short ? 0.56 : 0.46 }, side = person.x < 0.5 ? "left" : "right", ph = person.tall * h, pw = ph * PERSON_SHAPE, column = clamp(Math.max(w * 0.25, Math.min(pw + 24, w * 0.4)), 170, w * 0.42), gap = clamp(w * 0.02, 12, 28);
    const board: Box = { x: side === "right" ? gap : column + gap, y: head, w: w - column - gap * 2, h: h - head - (short ? foot + 58 : foot) }, middle = side === "right" ? w - column / 2 : column / 2;
    // Aethria stands over them when they are at the bottom, and under them when they are at the top.
    const low = person.y > 0.5, top = person.y * h - ph / 2, end = person.y * h + ph / 2, room = low ? top - head : h - foot - end, tall = clamp(room * 0.86, h * 0.17, h * 0.34); return { w, h, board, aethria: { x: middle, y: low ? clamp(top - 4, head + tall, h - foot) : clamp(end + tall + 14, 0, h - 14), tall }, person, side, wide };
  }
  const row = clamp(h * 0.22, 132, 250), person = mine ?? { x: 1 - (row * PERSON_SHAPE * 0.5 + 10) / w, y: 1 - (foot + row / 2) / h, tall: row / h }, side = person.x < 0.5 ? "left" : "right", low = person.y > 0.45, gap = 12, tall = row * 0.74;
  const board: Box = { x: gap, y: low ? head : head + row + 8, w: w - gap * 2, h: h - head - foot - row - 12 }; return { w, h, board, aethria: { x: side === "right" ? w * 0.22 : w * 0.78, y: low ? h - foot - 8 : head + row - 4, tall }, person, side, wide };
}
/** Where the person ends up when they are let go: in the corner they were thrown to, or where they are if that is far from any. */
export function settle(p: Placed, way: { x: number; y: number }, w: number, h: number, { head = 12, foot = 92 } = {}): Placed {
  const ph = p.tall * h, pw = Math.min(ph * PERSON_SHAPE, w), halfW = pw / 2 / w, halfH = ph / 2 / h, x = p.x + (way.x / w) * 0.22, y = p.y + (way.y / h) * 0.22, wide = w > h * 1.05;
  const l = halfW + 10 / w, r = 1 - halfW - 10 / w, t = Math.min(0.5, halfH + head / h), b = Math.max(0.5, 1 - halfH - (wide ? 0 : foot / h)), near = 0.3, cx = x < l + near ? l : x > r - near ? r : null, cy = y < t + near ? t : y > b - near ? b : null;
  return { tall: p.tall, x: cx !== null && cy !== null ? cx : clamp(x, Math.min(l, 0.5), Math.max(r, 0.5)), y: cx !== null && cy !== null ? cy : clamp(y, t, b) };
}
