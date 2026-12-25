/**
 * Hands that stay themselves from one look to the next. The model only gives 21 loose points per look, in any order and with a tremble.
 * Here they get an identity, steady points, a speed, a direction, and signs that have to last before they count.
 * Nothing in here knows about a camera or a screen. Lengths are in heights of the picture, times in milliseconds.
 */
import { clamp, type V3 } from "./aethria-shape";
import type { Dot } from "./sight";

export type Side = "left" | "right";
/** What a hand can say by itself. */
export type Sign = "open" | "fist" | "point" | "pinch" | "up" | "down" | "peace" | "love";
export const SIGN_NAMES: Record<Sign, string> = { open: "Open palm", fist: "Fist", point: "Pointing", pinch: "Pinch", up: "Thumbs up", down: "Thumbs down", peace: "Peace", love: "Love you" };
/** One hand as the model found it. */
export interface RawHand { dots: Dot[]; /** The person's own left or right. */ side: Side; sure: number; gesture: string }
export interface Hand extends RawHand {
  /** The same for as long as this hand can be seen, and a moment longer. */ id: number;
  /** Long fingers that are out, 0 to 4. */ fingers: number; /** All five, thumb first. */ out: boolean[];
  /** The middle of the palm, in the picture. */ palm: Dot; /** From the wrist to the knuckles, even when the hand is tipped. */ long: number; /** Roughly how many metres from the camera. */ away: number;
  /** Where the fingers point and where the palm looks: right, up, and towards the camera. */ up: V3; face: V3;
  /** Between thumb and first finger, in palms. */ gap: number; pinch: boolean; /** Between the two fingertips. */ grip: Dot;
  sign: Sign | null; /** Heights a second: right and down. */ v: { x: number; y: number };
  /** How long it hasn't been seen. The hand is kept for a moment, so a missed look breaks nothing. */ lost: number; age: number;
}
export type HandEvent =
  | { kind: "sign"; hand: number; sign: Sign; on: boolean; /** It ended because the hand was gone, not because it let go. */ lost?: boolean }
  | { kind: "swipe"; hand: number; /** In the picture, not in the mirror. */ way: "left" | "right" | "up" | "down" }
  | { kind: "wave"; hand: number } | { kind: "both"; on: boolean } | { kind: "came"; hand: number } | { kind: "went"; hand: number };

/** Everything that can be tuned. `pinchOn` and `pinchOff` are apart, so a pinch doesn't flicker at the edge. */
export const TUNE = {
  /** Smoothing in hertz for a hand that rests, and how much it lets go as the hand gets faster. */ calm: 1.7, quick: 16,
  pinchOn: 0.27, pinchOff: 0.44, fingerOut: 0.87, fingerIn: 0.78,
  /** A lost hand holds on to what it has for this long, and is forgotten after that. */ grip: 320, keep: 520,
  swipe: 0.26, swipeMs: 340, rest: 750,
  /** How long each sign has to be there to begin, and to be gone to end. */
  signs: { pinch: [30, 70], point: [80, 130], open: [110, 150], fist: [130, 130], up: [170, 160], down: [170, 160], peace: [170, 160], love: [200, 160] } as Record<Sign, [begin: number, end: number]>,
};
export type Tuning = typeof TUNE;

const MODEL: Partial<Record<string, Sign>> = { Thumb_Up: "up", Thumb_Down: "down", Victory: "peace", ILoveYou: "love" };
const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]] as const;
/** The picture is `aspect` wide and 1 high. The model's depth is on the same scale as its width. Up and towards the camera are positive. */
const solid = (d: Dot, aspect: number): V3 => [d.x * aspect, -d.y, -(d.z ?? 0) * aspect];
const less = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], size = (a: V3) => Math.hypot(...a), unit = (a: V3): V3 => { const l = size(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The One Euro filter: heavy smoothing for something that rests, hardly any for something that moves, so it neither trembles nor lags. */
export function makeSteady(n: number, calm: number, quick: number) {
  const was = new Float64Array(n), slope = new Float64Array(n); let first = true;
  const part = (hz: number, dt: number) => 1 / (1 + 1 / (2 * Math.PI * hz * dt));
  return {
    slope,
    feed(now: ArrayLike<number>, dt: number) {
      if (first || dt > 0.5) { first = false; was.set(now); slope.fill(0); return was; }
      for (let i = 0; i < n; i++) { const d = (now[i]! - was[i]!) / dt; slope[i]! += (d - slope[i]!) * part(4, dt); was[i]! += (now[i]! - was[i]!) * part(calm + quick * Math.abs(slope[i]!), dt); }
      return was;
    },
    /** Begin afresh at the next point. */
    again() { first = true; },
  };
}

/** One thing at a time, and nothing by accident: a sign has to be there for a while to begin, and be gone for a while to end. */
export function makeSigns(tune: Tuning = TUNE) {
  let now: Sign | null = null, seenAt = 0, next: Sign | null = null, since = 0;
  return {
    get now() { return now; },
    step(seen: Sign | null, at: number): { ended: Sign | null; begun: Sign | null } {
      let ended: Sign | null = null, begun: Sign | null = null;
      if (seen !== next) { next = seen; since = at; }
      // A pinch is felt in the fingers, so it takes over at once from whatever the hand said before.
      const over = next === "pinch" && now !== "pinch" && at - since >= tune.signs.pinch[0]; if (now && seen === now) seenAt = at; else if (now && (over || at - seenAt >= tune.signs[now][1])) { ended = now; now = null; }
      if (!now && next && at - since >= tune.signs[next][0]) { begun = now = next; seenAt = at; }
      return { ended, begun };
    },
    drop(): Sign | null { const was = now; now = next = null; return was; },
  };
}

/** How the hand is held, worked out from its points alone. */
export function readHand(dots: Dot[], side: Side, aspect: number) {
  const p = dots.map((d) => solid(d, aspect)), wrist = p[0]!, across = less(p[5]!, p[17]!), up = less(p[9]!, wrist), long = Math.max(0.01, size(up), size(across) * 1.15);
  const c = cross(less(p[5]!, wrist), less(p[17]!, wrist)), face = unit(side === "right" ? c : [-c[0], -c[1], -c[2]]);
  /** 1 for a straight finger, far less for a folded one, from wherever it is seen. */
  const straight = FINGERS.map((f) => { let along = 0; for (let i = 1; i < 4; i++) along += size(less(p[f[i]!]!, p[f[i - 1]!]!)); return size(less(p[f[3]]!, p[f[0]]!)) / Math.max(1e-6, along); });
  /** A folded fingertip lies closer to the wrist than its middle joint does. */
  const beyond = FINGERS.map((f) => size(less(p[f[3]]!, wrist)) / Math.max(1e-6, size(less(p[f[1]]!, wrist))));
  // The thumb counts when it stands away from the palm.
  const thumb = size(less(p[4]!, p[5]!)) / long;
  return { long, up: unit(up), face, straight, beyond, thumb, gap: size(less(p[4]!, p[8]!)) / long };
}

interface Track { hand: Hand; steady: ReturnType<typeof makeSteady>; signs: ReturnType<typeof makeSigns>; seenAt: number; bornAt: number; looks: number; rightness: number; path: { x: number; y: number; at: number }[]; swiped: number; waved: number; turns: number[]; best: number; way: number; told: boolean }

/** Give it what each look found. It gives back the hands as they really are, and what they did. */
export function makeHands(tune: Tuning = TUNE) {
  let tracks: Track[] = [], ids = 0, both = false, bothSince = 0;
  const middle = (d: Dot[]): Dot => ({ x: (d[0]!.x + d[5]!.x + d[17]!.x) / 3, y: (d[0]!.y + d[5]!.y + d[17]!.y) / 3 });
  const shut = (t: Track, out: HandEvent[], lost: boolean) => { const s = t.signs.drop(); t.hand.sign = null; t.hand.pinch = false; if (s) out.push({ kind: "sign", hand: t.hand.id, sign: s, on: false, ...(lost && { lost }) }); };

  function moves(t: Track, at: number, out: HandEvent[]) {
    const h = t.hand, x = h.palm.x * aspectNow, y = h.palm.y; t.path.push({ x, y, at }); while (t.path.length && at - t.path[0]!.at > tune.swipeMs) t.path.shift();
    const flat = h.fingers >= 3 && !h.pinch;
    // A wave is a few turns there and back. It is looked for first, so that its strokes are never taken for swipes.
    if (!flat) { t.turns = []; t.way = 0; t.best = x; }
    else if (t.way === 0) { if (Math.abs(x - t.best) > 0.035) { t.way = Math.sign(x - t.best); t.best = x; } }
    else if ((x - t.best) * t.way > 0) t.best = x; else if ((t.best - x) * t.way > 0.035) { t.way = -t.way; t.best = x; t.turns = [...t.turns.filter((n) => at - n < 1500), at]; }
    if (t.turns.length >= 3 && at - t.waved > 2500) { t.waved = at; t.turns = []; t.swiped = at; out.push({ kind: "wave", hand: h.id }); return; }
    const from = t.path[0]!, dx = x - from.x, dy = y - from.y, far = Math.hypot(dx, dy);
    if (!flat || at - t.swiped < tune.rest || at - t.bornAt < 250 || far < tune.swipe || at - from.at < 90) return;
    const side = Math.abs(dx) > 2 * Math.abs(dy), tall = Math.abs(dy) > 2 * Math.abs(dx); if (!side && !tall) return;
    t.swiped = at; t.path = []; out.push({ kind: "swipe", hand: h.id, way: side ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up" });
  }

  let aspectNow = 1;
  function take(t: Track, raw: RawHand, at: number, out: HandEvent[]) {
    const h = t.hand, dt = Math.max(0.001, (at - t.seenAt) / 1000), flat = new Float64Array(63);
    raw.dots.forEach((d, i) => { flat[i * 3] = d.x * aspectNow; flat[i * 3 + 1] = d.y; flat[i * 3 + 2] = (d.z ?? 0) * aspectNow; });
    // Back after a gap: it goes on from the new place at once, as gliding there would be a lie.
    if (t.looks && h.lost > 140) t.steady.again();
    const s = t.steady.feed(flat, dt), slope = t.steady.slope; t.looks++; t.seenAt = at;
    h.dots = raw.dots.map((_, i) => ({ x: s[i * 3]! / aspectNow, y: s[i * 3 + 1]!, z: s[i * 3 + 2]! / aspectNow }));
    t.rightness = clamp(t.rightness + (raw.side === "right" ? 1 : -1) * raw.sure * 0.3, -1, 1); h.side = t.rightness >= 0 ? "right" : "left"; h.sure = raw.sure; h.gesture = raw.gesture; h.lost = 0; h.age = at - t.bornAt;
    const r = readHand(h.dots, h.side, aspectNow); h.long = r.long; h.away = clamp(0.117 / r.long, 0.15, 4); h.up = r.up; h.face = r.face; h.gap = r.gap; h.palm = middle(h.dots); h.grip = { x: (h.dots[4]!.x + h.dots[8]!.x) / 2, y: (h.dots[4]!.y + h.dots[8]!.y) / 2 };
    h.v = { x: (slope[0]! + slope[15]! + slope[51]!) / 3, y: (slope[1]! + slope[16]! + slope[52]!) / 3 };
    h.out = r.straight.map((k, i) => { const was = h.out[i]!; if (i === 0) return r.thumb > (was ? 0.62 : 0.72) && k > 0.8; return k > (was ? tune.fingerIn : tune.fingerOut) && r.beyond[i]! > (was ? 1.04 : 1.12); }); h.fingers = h.out.slice(1).filter(Boolean).length;
    // In a fist the thumb lies near the first finger too. Only a finger that still reaches out can pinch.
    const reaching = r.straight[1]! > 0.5 && r.beyond[1]! > 0.92, close = r.gap < (h.pinch ? tune.pinchOff : tune.pinchOn) && reaching, model = MODEL[raw.gesture];
    const seen: Sign | null = close ? "pinch" : model ?? (h.fingers === 4 ? "open" : h.fingers === 1 && h.out[1] ? "point" : h.fingers === 0 && !h.out[0] && r.beyond.slice(1).every((b) => b < 1.05) ? "fist" : null);
    const { ended, begun } = t.signs.step(seen, at); h.sign = t.signs.now; h.pinch = h.sign === "pinch";
    if (ended) out.push({ kind: "sign", hand: h.id, sign: ended, on: false }); if (begun) out.push({ kind: "sign", hand: h.id, sign: begun, on: true });
    moves(t, at, out);
  }

  return {
    feed(found: RawHand[], at: number, aspect: number): { hands: Hand[]; events: HandEvent[] } {
      aspectNow = aspect; const events: HandEvent[] = [];
      // Sometimes the model finds one hand twice.
      const raws = found.filter((r) => r.dots.length >= 21).filter((r, i, all) => !all.slice(0, i).some((o) => { const a = middle(o.dots), b = middle(r.dots); return Math.hypot((a.x - b.x) * aspect, a.y - b.y) < 0.4 * readHand(r.dots, r.side, aspect).long; }));
      const pairs = tracks.flatMap((t) => raws.map((r) => { const m = middle(r.dots), wait = Math.min(0.12, (at - t.seenAt) / 1000), dx = (m.x - t.hand.palm.x) * aspect - t.hand.v.x * wait, dy = m.y - t.hand.palm.y - t.hand.v.y * wait; return { t, r, far: Math.hypot(dx, dy) + (r.side === t.hand.side ? 0 : 0.1) }; })).sort((a, b) => a.far - b.far);
      const usedT = new Set<Track>(), usedR = new Set<RawHand>();
      for (const { t, r, far } of pairs) { if (usedT.has(t) || usedR.has(r) || far > 0.34 + (at - t.seenAt) / 1500) continue; usedT.add(t); usedR.add(r); take(t, r, at, events); }
      for (const r of raws) {
        if (usedR.has(r)) continue; const m = middle(r.dots);
        const t: Track = { hand: { ...r, id: ++ids, fingers: 0, out: [false, false, false, false, false], palm: m, long: 0.1, away: 1, up: [0, 1, 0], face: [0, 0, 1], gap: 1, pinch: false, grip: m, sign: null, v: { x: 0, y: 0 }, lost: 0, age: 0 }, steady: makeSteady(63, tune.calm, tune.quick), signs: makeSigns(tune), seenAt: at, bornAt: at, looks: 0, rightness: r.side === "right" ? 0.4 : -0.4, path: [], swiped: 0, waved: -1e9, turns: [], best: m.x * aspect, way: 0, told: false };
        tracks.push(t); usedT.add(t); take(t, r, at, events);
      }
      for (const t of tracks) {
        const h = t.hand; if (!t.told && t.looks >= 2) { t.told = true; events.push({ kind: "came", hand: h.id }); }
        if (usedT.has(t)) continue;
        h.lost = at - t.seenAt; h.v = { x: h.v.x * 0.6, y: h.v.y * 0.6 }; if (h.lost > tune.grip) shut(t, events, true);
      }
      // A hand that was only there for one look was no hand.
      tracks = tracks.filter((t) => { if (t.hand.lost <= (t.told ? tune.keep : 90)) return true; if (t.told) events.push({ kind: "went", hand: t.hand.id }); return false; });
      const hands = tracks.filter((t) => t.told).map((t) => ({ ...t.hand })), pair = hands.filter((h) => h.sign === "open" && h.lost < 200).length >= 2;
      if (pair !== both) { if (!bothSince) bothSince = at; if (at - bothSince >= (pair ? 280 : 200)) { both = pair; bothSince = 0; events.push({ kind: "both", on: pair }); } } else bothSince = 0;
      return { hands, events: events.filter((e) => e.kind === "both" || tracks.find((t) => t.hand.id === e.hand)?.told !== false) };
    },
    clear() { tracks = []; both = false; },
  };
}
