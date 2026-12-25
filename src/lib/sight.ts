/** The sums behind what Aethria sees: fingers, nods and arms, from the points MediaPipe finds in the camera's picture. Nothing here knows about a camera. */
import { clamp, type V3 } from "./aethria-shape";
import type { Look } from "./companion";
import type { Hand, HandEvent } from "./hands";

/** A point in the picture, from 0 to 1 each way. */
export interface Dot { x: number; y: number; /** Closer to the camera is less, on the scale of x. */ z?: number; visibility?: number }
export interface Box { w: number; h: number }
export interface Head { /** The tip of the nose. */ x: number; y: number; yaw: number; pitch: number; smile: number; /** The top of the forehead, and the two sides. */ top: Dot; left: Dot; right: Dot }
/** What was seen last. `events` is what hands did in this very look, and is empty in all others. */
export interface Sight { hands: Hand[]; events: HandEvent[]; face: Head | null; body: Dot[] | null; /** Width by height of the picture. */ aspect: number }
export const NOTHING: Sight = { hands: [], events: [], face: null, body: null, aspect: 1 };

/** Where a point of the picture is on the screen, when the picture fills the screen and is cut at the edges. */
export function onScreen(p: Dot, picture: Box, screen: Box, mirrored: boolean) {
  const k = Math.max(screen.w / picture.w, screen.h / picture.h), x = p.x * picture.w * k - (picture.w * k - screen.w) / 2, y = p.y * picture.h * k - (picture.h * k - screen.h) / 2;
  return { x: mirrored ? screen.w - x : x, y };
}
const far = (a: Dot, b: Dot, aspect: number) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);

/** How many of the four long fingers are up, whichever way the hand is turned. The thumb is left out, because people hold it differently. */
export function fingersUp(d: Dot[], aspect = 1) {
  if (d.length < 21) return 0; const wrist = d[0]!;
  return [[8, 6], [12, 10], [16, 14], [20, 18]].filter(([tip, joint]) => far(d[tip!]!, wrist, aspect) > far(d[joint!]!, wrist, aspect) * 1.12).length;
}
/** Only the first finger is out: somebody points or draws. */
export const isPointing = (d: Dot[], aspect = 1) => d.length >= 21 && fingersUp(d, aspect) === 1 && far(d[8]!, d[0]!, aspect) > far(d[6]!, d[0]!, aspect) * 1.12;
/** Thumb and first finger touch, and the others don't make a fist: somebody picks something up. */
export const isPinching = (d: Dot[], aspect = 1, held = false) => d.length >= 21 && far(d[4]!, d[8]!, aspect) < far(d[0]!, d[9]!, aspect) * (held ? 0.42 : 0.27);
/** The middle of the palm, and how long the palm is. */
export const palmOf = (d: Dot[], aspect = 1) => ({ x: (d[0]!.x + d[5]!.x + d[17]!.x) / 3, y: (d[0]!.y + d[5]!.y + d[17]!.y) / 3, long: far(d[0]!, d[9]!, aspect) });

/** Something has to be held for a while before it counts. A frame or two without it is forgiven. It counts once, until it changes. */
export function makeHold<T extends string | number>(ms: number, forgive = 260) {
  let now: T | null = null, since = 0, seen = 0, told = false;
  return (value: T | null, at: number): { value: T | null; part: number; done: boolean } => {
    if (value !== null && value === now) seen = at;
    else if (now === null || at - seen > forgive) { now = value; since = seen = at; told = false; }
    const part = now === null ? 0 : clamp((at - since) / ms, 0, 1), done = part >= 1 && !told; if (done) told = true;
    return { value: now, part, done };
  };
}

/** A nod is yes and a shake is no. Both are a few turns there and back, one way only. Angles are in degrees. */
export function makeNod() {
  const axis = () => ({ best: 0, way: 0, turns: [] as number[] }), up = axis(), side = axis(); let first = true, quiet = 0;
  const feed = (a: ReturnType<typeof axis>, v: number, at: number, least: number) => {
    if (a.way === 0) { if (Math.abs(v - a.best) > least) { a.way = Math.sign(v - a.best); a.best = v; a.turns.push(at); } }
    else if ((v - a.best) * a.way > 0) a.best = v;
    else if ((a.best - v) * a.way > least) { a.way = -a.way; a.best = v; a.turns.push(at); }
    a.turns = a.turns.filter((t) => at - t < 1700); if (!a.turns.length) { a.way = 0; a.best = v; }
  };
  return (yaw: number, pitch: number, at: number): "yes" | "no" | null => {
    if (first) { up.best = pitch; side.best = yaw; first = false; }
    feed(up, pitch, at, 5); feed(side, yaw, at, 8);
    if (at < quiet) return null;
    const said = up.turns.length >= 3 && side.turns.length < 2 ? "yes" : side.turns.length >= 3 && up.turns.length < 2 ? "no" : null;
    if (said) { quiet = at + 2500; up.turns = []; side.turns = []; }
    return said;
  };
}

const L = { nose: 0, ear: [7, 8], shoulder: [11, 12], wrist: [15, 16] } as const, sure = (d?: Dot) => Boolean(d && (d.visibility ?? 1) > 0.5);
const shoulders = (body: Dot[] | null, aspect: number) => { const a = body?.[11], b = body?.[12]; if (!sure(a) || !sure(b)) return null; const wide = far(a!, b!, aspect); return wide > 0.04 ? { a: a!, b: b!, wide } : null; };
/** The person's arms on Aethria, as in a mirror: the hand on the left of the screen moves the hand on the left. An arm that can't be seen stays as it is. */
export function armsOf(body: Dot[] | null, aspect: number): { left: V3 | null; right: V3 | null; lean: number } | null {
  const s = shoulders(body, aspect); if (!s) return null;
  // In the picture itself the person's left is on the right. The mirror turns that round, and `-` below does the same.
  const arm = (n: 0 | 1): V3 | null => { const w = body![L.wrist[n]], sh = n ? s.b : s.a; if (!sure(w)) return null; const side = n ? 1 : -1, x = (-(w!.x - sh.x) * aspect) / s.wide, y = (sh.y - w!.y) / s.wide; return [clamp(side * 0.34 + x * 0.32, -0.8, 0.8), clamp(0.5 + y * 0.34, 0.08, 1.05), 0.2]; };
  return { left: arm(0), right: arm(1), lean: clamp(Math.atan2(s.a.y - s.b.y, Math.abs(s.a.x - s.b.x) * aspect), -0.5, 0.5) };
}

/** One look, put into the words the copy game asks about. */
export function lookOf(s: Sight): Look {
  const body = s.body, sh = shoulders(body, s.aspect), nose = body?.[L.nose], w = L.wrist.map((n) => body?.[n]), high = w.map((d) => sure(d) && sure(nose) && d!.y < nose!.y);
  const out = sh ? w.map((d, i) => { const from = i ? sh.b : sh.a; return sure(d) && Math.abs(d!.x - from.x) * s.aspect > sh.wide * 0.85 && Math.abs(d!.y - from.y) < sh.wide * 0.6; }) : [false, false];
  return {
    hands: s.hands.length, gestures: s.hands.map((h) => h.gesture), smile: s.face?.smile ?? 0,
    handsUp: high.every(Boolean), oneUp: high.filter(Boolean).length === 1, wide: out.every(Boolean), lean: sh ? Math.abs(Math.atan2(sh.a.y - sh.b.y, Math.abs(sh.a.x - sh.b.x) * s.aspect)) > 0.2 : false,
  };
}
