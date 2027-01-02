/**
 * The landing page as one long shot. Where the page is scrolled to decides everything: this file turns that one number into
 * where each thing is. Pure sums, so going up is exactly going down played backwards, and all of it can be tested.
 *
 * First the opening: a small gold block opens, shoots grow out of it, wind into a vine and become the cherry tree, while the
 * block flies on to the first stair of the citadel. Then the story that was always there: the block climbs to the top.
 */
import type { View } from "@/components/citadel-map";

export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
/** 0 before `a`, 1 after `b`, and no corner at either end. */
export const soft = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** A line through the given [when, how much] points that never overshoots them and never turns a corner. */
export function curve(keys: readonly (readonly [number, number])[]) {
  const n = keys.length, slope = keys.slice(1).map(([x, y], i) => (y - keys[i]![1]) / (x - keys[i]![0]));
  const lean = keys.map((_, i) => { const a = slope[i - 1], b = slope[i]; return a === undefined || b === undefined || a * b <= 0 ? 0 : (2 * a * b) / (a + b); });
  return (x: number) => {
    if (x <= keys[0]![0]) return keys[0]![1]; if (x >= keys[n - 1]![0]) return keys[n - 1]![1];
    let i = 0; while (x > keys[i + 1]![0]) i++; const [x0, y0] = keys[i]!, [x1, y1] = keys[i + 1]!, w = x1 - x0, t = (x - x0) / w, u = 1 - t;
    return y0 * (1 + 2 * t) * u * u + lean[i]! * w * t * u * u + y1 * t * t * (3 - 2 * t) - lean[i + 1]! * w * t * t * u;
  };
}

/** Follows the page like something with weight: it starts gently, never overshoots, and comes to rest. One turn of a mouse wheel becomes one glide. */
export function createGlide(rate = 7.5) {
  let at: number | null = null, speed = 0;
  return {
    get at() { return at ?? 0; },
    /** Be there at once, as when a page opens halfway down. */
    jump(to: number) { at = to; speed = 0; },
    step(to: number, dt: number) {
      if (at === null) { at = to; return at; }
      const off = at - to, k = (speed + rate * off) * dt, fade = Math.exp(-rate * dt); at = to + (off + k) * fade; speed = (speed - rate * k) * fade;
      if (Math.abs(at - to) < 0.05 && Math.abs(speed) < 0.5) { at = to; speed = 0; } return at;
    },
  };
}

/* ---- the opening: 0 is the top of the page, 1 is where the hero stands as it always did ------------------------------- */

export interface Opening {
  /** How far the block is open, how much of the threads is out, twisted into a rope, and spread into a tree. */
  ajar: number; out: number; rope: number; tree: number;
  /** The tree's own bark and blossoms, and the threads fading once the bark has taken their place. */
  wood: number; bloom: number; threads: number;
  /** How far the block is on its way to the first stair, and how much of the citadel stands. */
  flight: number; built: number;
  /** How much wind-blown petal there is, and the spray of blossom in the near corner. */
  air: number; near: number;
  /** How far each of the three lines is there, and the hero's own words. */
  lines: [number, number, number]; words: number;
  /** The button that goes past the opening, and the little block that says to scroll. */
  skip: number; hint: number;
}
export function opening(o: number): Opening {
  const line = (a: number, b: number, c: number, d: number) => soft(a, b, o) - soft(c, d, o);
  return {
    ajar: soft(0.05, 0.27, o) * (1 - soft(0.47, 0.64, o)), out: soft(0.07, 0.4, o), rope: clamp((o - 0.38) / 0.28), tree: clamp((o - 0.62) / 0.25),
    wood: clamp((o - 0.755) / 0.15), bloom: clamp((o - 0.79) / 0.2), threads: 1 - soft(0.91, 0.965, o),
    flight: soft(0.55, 0.955, o), built: clamp((o - 0.63) / 0.3), air: soft(0.7, 1, o), near: soft(0.84, 1, o),
    lines: [1 - soft(0.16, 0.24, o), line(0.27, 0.35, 0.44, 0.51), line(0.56, 0.64, 0.71, 0.775)], words: soft(0.84, 0.95, o), skip: 1 - soft(0.66, 0.76, o), hint: 1 - soft(0.015, 0.075, o),
  };
}

/* ---- the story: the block climbs -------------------------------------------------------------------------------------- */

/** The parts of the story in its own time, which runs from 0 to `LONG`. Each part is one thing said on the left. */
const LONG = 4.15, PARTS = [0.15, 1.35, 2.55] as const, TOP = 3.8;
// The eye goes along with the block. First it bends down to the stairs. Then it walks round the side, as high as the block is.
// Last it comes home to where it stood at the start, but higher and further back: now the whole of it can be seen.
const TURN = curve([[0.1, 0], [1.3, 0.5], [2.6, 0.98], [4, 0.3]]), TILT = curve([[0.1, 0], [1.3, -0.1], [2.6, -0.14], [4, 0.07]]), ZOOM = curve([[0.1, 1], [1.3, 1.18], [2.6, 1.14], [4, 1.04]]), RISE = curve([[0.1, 0], [1.3, -0.35], [2.6, 0.6], [4, 0.65]]);
/** It waits a moment on every stair before it takes the next. */
const stairs = (c: number) => { const i = Math.min(5, Math.floor(c)); return c >= 6 ? 6 : i + clamp((c - i - 0.14) / 0.72); };
export type Pose = Pick<View, "climb" | "turn" | "tilt" | "zoom" | "rise">;

export function climbing(p: number): Pose & { ring: number } {
  const t = clamp(p) * LONG; return { climb: stairs(clamp((t - PARTS[0]) / (TOP - PARTS[0])) * 6), turn: TURN(t), tilt: TILT(t), zoom: ZOOM(t), rise: RISE(t), ring: soft(2.5, 3.95, t) };
}
/** On a phone the citadel stands below the words and simply scrolls by, so it only turns a little while the block climbs. */
export function passing(p: number): Pose & { ring: number } { const t = clamp(p); return { climb: stairs(clamp(t / 0.9) * 6), turn: 0.5 * Math.sin(soft(0, 1, t) * Math.PI * 0.8), tilt: 0.04 * soft(0.3, 1, t), zoom: 1, rise: 0, ring: soft(0.35, 0.95, t) }; }

/** The words on the left: the hero's own first, then the three parts. How much of each is there, and how far it has moved (1 is not yet, -1 is gone). */
export function saying(p: number, parts: number) {
  const t = clamp(p) * LONG; return Array.from({ length: parts + 1 }, (_, n) => { const come = n ? soft(PARTS[n - 1]! + 0.32, PARTS[n - 1]! + 0.82, t) : 1, go = n < parts ? soft(PARTS[n]!, PARTS[n]! + 0.38, t) : 0; return { seen: come * (1 - go), off: 1 - come - go }; });
}

/** Which text stands there to be read, and can be said out loud: the lines of the opening first, then the hero's own words, then the parts of the story. Null while one makes way for the next. */
export function reading(o: number, p: number, parts: number): number | null {
  const s = opening(o), line = s.lines.findIndex((v) => v > 0.5); if (line >= 0) return line; if (s.words < 0.5) return null;
  const part = saying(p, parts).findIndex((t) => t.seen > 0.5); return part < 0 ? null : s.lines.length + part;
}
