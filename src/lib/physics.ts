/**
 * The weight of things: they fall, bounce, roll, bump into each other, and fly on when a hand lets them go. There are never more than a few dozen
 * round things here, so this small solver is enough. A whole engine such as Rapier would add over 2 MB to a page that already loads a lot.
 * It works in steps of the same size, so things behave alike at 30 and at 120 pictures a second. Metres and seconds, and up is y.
 */
import type { V3 } from "./aethria-shape";

export type Turn = [x: number, y: number, z: number, w: number];
export interface Lump {
  id: number; at: V3; v: V3; /** How large it is, as a ball. */ r: number; turn: Turn; /** Radians a second about each axis. */ spin: V3;
  /** How much of its speed comes back from the floor. */ bounce: number; mass: number;
  /** Things that hang in the air: they slow down but never fall. */ floats?: boolean; /** In a hand, where only the hand moves it. */ held?: boolean; /** Goes through everything, on its way somewhere. */ ghost?: boolean; /** Seconds without moving. */ still: number;
}
/** Something that things bump into and that doesn't care: a palm, or Aethria. */
export interface Rock { id: string; at: V3; r: number; v: V3 }
export interface Bump { a: number; /** A lump, a rock, or the floor or a wall. */ b: number | string; fast: number }
export interface Space { /** How strongly things fall. */ pull: number; floor: number; left: number; right: number; back: number; front: number }
const H = 1 / 120, FASTEST = 7, len = (v: V3) => Math.hypot(...v);

export function turnBy(q: Turn, spin: V3, dt: number): Turn {
  const [x, y, z, w] = q, [a, b, c] = [spin[0] * dt * 0.5, spin[1] * dt * 0.5, spin[2] * dt * 0.5], n: Turn = [x + a * w + b * z - c * y, y + b * w + c * x - a * z, z + c * w + a * y - b * x, w - a * x - b * y - c * z], l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l, n[3] / l];
}

export function makeWorld(space: Space) {
  const lumps = new Map<number, Lump>(); let ids = 0, rest = 0;
  function hit(a: Lump, n: V3, deep: number, other: V3, give: number, bounce: number, bumps: Bump[], b: Bump["b"]) {
    for (let i = 0; i < 3; i++) a.at[i]! += n[i]! * deep * give;
    const into = (a.v[0] - other[0]) * n[0] + (a.v[1] - other[1]) * n[1] + (a.v[2] - other[2]) * n[2]; if (into >= 0) return;
    // Below a slow speed nothing bounces, or things would tremble on the floor for ever.
    const back = -into < 0.35 ? 0 : bounce; for (let i = 0; i < 3; i++) a.v[i]! -= (1 + back) * into * n[i]! * give; if (-into > 0.35) { bumps.push({ a: a.id, b, fast: -into }); a.still = 0; }
  }
  function step(rocks: readonly Rock[], bumps: Bump[]) {
    const all = [...lumps.values()];
    for (const l of all) {
      if (l.held) continue; if (!l.floats) l.v[1] -= space.pull * H; const slow = Math.exp(-(l.floats ? 1.6 : 0.12) * H), fast = len(l.v), k = fast > FASTEST ? (FASTEST / fast) * slow : slow;
      for (let i = 0; i < 3; i++) { l.v[i]! *= k; l.at[i]! += l.v[i]! * H; } l.turn = turnBy(l.turn, l.spin, H); const calm = Math.exp(-(l.floats ? 0.8 : 0.3) * H); l.spin = [l.spin[0] * calm, l.spin[1] * calm, l.spin[2] * calm];
      if (l.ghost) continue;
      if (l.at[1] < space.floor + l.r) {
        hit(l, [0, 1, 0], space.floor + l.r - l.at[1], [0, 0, 0], 1, l.bounce, bumps, "floor");
        // On the floor it rolls, and rubs, until it lies still.
        const rub = Math.exp(-1.5 * H); l.v[0] *= rub; l.v[2] *= rub; const k2 = 1 - Math.exp(-12 * H); l.spin = [l.spin[0] + (l.v[2] / l.r - l.spin[0]) * k2, l.spin[1] * rub, l.spin[2] + (-l.v[0] / l.r - l.spin[2]) * k2];
      }
      if (l.at[0] < space.left + l.r) hit(l, [1, 0, 0], space.left + l.r - l.at[0], [0, 0, 0], 1, l.bounce, bumps, "wall"); if (l.at[0] > space.right - l.r) hit(l, [-1, 0, 0], l.at[0] - space.right + l.r, [0, 0, 0], 1, l.bounce, bumps, "wall");
      if (l.at[2] < space.back + l.r) hit(l, [0, 0, 1], space.back + l.r - l.at[2], [0, 0, 0], 1, l.bounce, bumps, "wall"); if (l.at[2] > space.front - l.r) hit(l, [0, 0, -1], l.at[2] - space.front + l.r, [0, 0, 0], 1, l.bounce, bumps, "wall");
      for (const o of rocks) { const d: V3 = [l.at[0] - o.at[0], l.at[1] - o.at[1], l.at[2] - o.at[2]], far = len(d), deep = l.r + o.r - far; if (deep > 0 && far > 1e-6) hit(l, [d[0] / far, d[1] / far, d[2] / far], deep, o.v, 1, Math.max(0.3, l.bounce), bumps, o.id); }
      l.still = len(l.v) < 0.06 ? l.still + H : 0;
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i]!, b = all[j]!; if (a.ghost || b.ghost || (a.held && b.held)) continue; const d: V3 = [a.at[0] - b.at[0], a.at[1] - b.at[1], a.at[2] - b.at[2]], far = len(d), deep = a.r + b.r - far; if (deep <= 0 || far < 1e-6) continue;
      const n: V3 = [d[0] / far, d[1] / far, d[2] / far], part = a.held ? 0 : b.held ? 1 : b.mass / (a.mass + b.mass), va: V3 = [...a.v], soft = Math.min(a.bounce, b.bounce);
      if (part > 0) hit(a, n, deep, b.v, part, soft, bumps, b.id); if (part < 1) hit(b, [-n[0], -n[1], -n[2]], deep, va, 1 - part, soft, part > 0 ? [] : bumps, a.id);
    }
  }
  return {
    space, lumps,
    add(l: Partial<Lump> & { at: V3; r: number }): Lump { const all: Lump = { v: [0, 0, 0], turn: [0, 0, 0, 1], spin: [0, 0, 0], bounce: 0.55, mass: 1, still: 0, ...l, id: ++ids }; lumps.set(all.id, all); return all; },
    drop(id: number) { lumps.delete(id); },
    /** Moves everything on, and tells what bumped into what. */
    tick(dt: number, rocks: readonly Rock[] = []): Bump[] { const bumps: Bump[] = []; rest = Math.min(rest + dt, 0.1); while (rest >= H) { rest -= H; step(rocks, bumps); } return bumps; },
  };
}
export type World = ReturnType<typeof makeWorld>;

/** How fast something was going when a hand let go: over the last tenth of a second, because the very last look is often the worst one. */
export function makeThrow(ms = 110) {
  let path: { at: V3; t: number }[] = [];
  return {
    add(at: V3, t: number) { path.push({ at: [...at], t }); while (path.length > 2 && t - path[0]!.t > ms) path.shift(); },
    /** Metres a second. Nothing for a hand that rested or was lost before it let go. */
    speed(t: number, most = 5): V3 {
      const a = path[0], b = path.at(-1); if (!a || !b || b.t - a.t < 15 || t - b.t > 90) return [0, 0, 0];
      const v = b.at.map((x, i) => ((x - a.at[i]!) / (b.t - a.t)) * 1000) as V3, fast = len(v); return fast < 0.25 ? [0, 0, 0] : fast > most ? (v.map((x) => (x * most) / fast) as V3) : v;
    },
    clear() { path = []; },
  };
}
/** The speed that brings something from one place to another in a time, when it falls on the way. */
export const lob = (from: V3, to: V3, s: number, pull: number): V3 => [(to[0] - from[0]) / s, (to[1] - from[1]) / s + (pull * s) / 2, (to[2] - from[2]) / s];
