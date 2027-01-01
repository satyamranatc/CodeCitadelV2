/**
 * How petals and snow fly on the landing page. They are not on rails: there is air, it moves, and each petal is carried by it.
 * A petal is a thin plate, so it gives way to the wind mostly across its flat side. That is why it slips sideways as it tips
 * over, glides, and swings on its way down. Scrolling is wind too: down the page it blows on, up the page it turns back, and
 * when the page stops it takes a moment to die down.
 *
 * Lengths are the scene's own: the stage is about 6.5 high. Nothing in here knows about the screen or three.js.
 */
import type { WindNode } from "./sakura-physics";

const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const soft = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** How much of the way is gone after `dt` seconds, whatever the number of pictures a second. */
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
/** Comes and goes between 0 and 1 and never quite repeats. */
const swell = (a: number) => 0.5 + 0.5 * Math.sin(a + 1.7 * Math.sin(a * 0.37 + 1) + 0.9 * Math.sin(a * 0.149));
/** The same numbers every time, so the page opens with the same picture. */
export function dice(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Eddies of four sizes: which way each lies, how deep, how fast its air turns, and where it begins. */
const EDDIES = [[0.9, 0.62, 0.3, 0.17, 0], [-0.8, 1.7, 0.7, 0.13, 2.1], [2.6, 1.5, -0.9, 0.1, 4.4], [-2.2, 3.9, 1.4, 0.07, 1.3]] as const;
export interface Flow { x: number; y: number; z: number }

export function createAir() {
  let time = 0, push = 0, was: number | null = null;
  return {
    get time() { return time; },
    /** The wind the scrolling makes: 1 is a strong one on, -1 a strong one back. */
    get push() { return push; },
    step(dt: number, progress: number) {
      time += dt; const speed = was === null || dt <= 0 ? 0 : (progress - was) / dt; was = progress;
      // Coming up is quick, dying down is slow. In the first moment the page may only be finding its old place.
      const aim = time < 0.4 ? 0 : Math.tanh(speed * 3.4); push += (aim - push) * ease(Math.abs(aim) > Math.abs(push) || aim * push < 0 ? 4.2 : 1.15, dt);
    },
    at(x: number, y: number, z: number, out: Flow) {
      // A gust crosses the page with the wind, so one petal after the other is taken along.
      const front = swell(time * 0.62 - x * 0.42 + y * 0.12 - z * 0.1), lull = swell(time * 0.17 + 3), gust = front * front * front, hard = Math.abs(push), rough = 1 + gust * 0.9 + hard * 2.1;
      let u = 0.24 + lull * 0.16 + gust * 0.62, v = -0.015 + (swell(time * 0.4 - x * 0.3 + 7) - 0.5) * (0.16 + gust * 0.22), w = 0;
      for (const [kx, ky, kz, much, from] of EDDIES) { const c = Math.cos(kx * x + ky * y + kz * z - (kx * 0.42 + 0.3) * time + from) * much * rough, k = Math.sqrt(kx * kx + ky * ky); u += (c * ky) / k; v -= (c * kx) / k; w += c * 0.3; }
      u += push * (1.9 + front * 1.5) * (push < 0 ? 0.85 : 1); v += hard * (0.16 + 0.62 * (swell(time * 0.8 - x * 0.55 + 11) - 0.42)) - push * 0.16; w += push * 0.18;
      out.x = u; out.y = v; out.z = w; return out;
    },
  };
}
export type Air = ReturnType<typeof createAir>;

/** What a pointer sweeping past adds to the air: it drags it along, and the air curls round behind it. Returns how hard. */
export function sweep(nodes: readonly WindNode[], x: number, y: number, z: number, out: Flow) {
  let hard = 0; const felt = 0.55 + 0.55 * soft(-3.2, 2.5, z);
  for (const n of nodes) {
    const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy); if (d > 2.3 || n.strength < 0.004) continue;
    const near = (1 - d / 2.3) ** 2 * n.strength * felt, speed = Math.min(Math.hypot(n.vx, n.vy), 14), side = dx * n.vy - dy * n.vx >= 0 ? 1 : -1, k = near / (d + 0.35);
    out.x += n.vx * near * 0.2 - dy * side * speed * k * 0.09 + dx * k * 0.25; out.y += n.vy * near * 0.2 + dx * side * speed * k * 0.09 + dy * k * 0.25; out.z += side * near * speed * 0.03; hard += near * speed * 0.14;
  }
  return Math.min(hard, 2.5);
}

/** What the flock must know about the stage. */
export interface Stage {
  /** Half of what can be seen at depth 0, across and up, and how far away the eye is. */
  w: number; h: number; eye: number;
  /** The middle of the picture at depth 0, and how far it moves for each step towards us. */
  midX: number; midY: number; slantX: number; slantY: number;
  /** How far the story is, 0 to 1, and how much of the circle round the citadel is there. */
  progress: number; ring: number;
  /** How many petals there are in the air, 0 to 1. The page opens with only a few. */
  air: number;
  /** The circle: its middle, how wide, and how far it is tipped towards us. */
  at: Flow; radius: number; lean: number;
  /** The words stand on the left. Otherwise (on a phone) they are in the upper half, and only what passes in front of them is faint. */
  words: boolean;
}

export interface Petal {
  variant: number; tint: number; size: number;
  /** Close to the eye and out of focus. */
  near: boolean;
  /** In front of the citadel and the words, or behind them. */
  front: boolean;
  x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; ry: number; rz: number;
  /** 0 to 1: how much of it is seen, and how much the circle holds it. */
  seen: number; held: number;
  /** How hard the wind has it just now. */
  rush: number;
  own: { heavy: number; lean: number; face: number; swing: number; beat: number; turn: number; spin: number; way: readonly [number, number, number]; /** When it joins the circle (above 1: never), and its place there. */ joins: number; seat: number; out: number; up: number };
}

/** One slow turn of the circle takes half a minute. Its front goes the way the wind blows. */
const ROUND = -0.21;

export function createFlock({ count = 196, first = 46, most = 76, ring = 140, near = 9, seed = 20260429 } = {}) {
  const r = dice(seed), flow: Flow = { x: 0, y: 0, z: 0 }, every = near ? Math.max(2, Math.floor(first / near)) : 0; let turned = 0, begun = false, joined = 0;
  const petals: Petal[] = Array.from({ length: count }, (_, i) => {
    const close = near > 0 && i < first && i % every === every - 1, joins = !close && joined < ring ? joined++ : -1, k = (r() + r() + r()) / 1.5 - 1, stray = r() < 0.12;
    return { variant: i % 8, tint: r(), size: close ? 0.27 + r() * 0.17 : 0.145 + r() * 0.125, near: close, front: close, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, seen: 0, held: 0, rush: 0, own: {
      heavy: 0.8 + r() * 0.5, lean: -0.75 + (r() - 0.5) * 0.9, face: r() * 6.283, swing: r() * 6.283, beat: 1.3 + r() * 0.9, turn: 0, spin: (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), way: [0.35 + r() * 0.75, 0.2 + r() * 0.7, 0.25 + r() * 0.4],
      joins: joins < 0 ? 9 : r() * 0.62, seat: joins < 0 ? 0 : ((joins * 0.618034) % 1) * 6.283, out: 1 + k * 0.045 + (stray ? 0.07 + r() * 0.13 : 0), up: ((r() + r()) - 1) * (stray ? 0.2 : 0.06),
    } };
  });
  /** Puts a petal where one would come into view: off the tree, over the top edge, or in from the side the wind blows from. */
  const enter = (p: Petal, s: Stage, push: number, anywhere: boolean) => {
    p.z = p.near ? 2.9 + r() * 1.4 : r() < 0.16 ? 1 + r() * 1.1 : -2.3 + r() * 2.7; p.front = p.z > 0.8; const k = (s.eye - p.z) / 9.4, w = s.w * k, h = s.h * k;
    if (anywhere) { p.x = mix(-1, 1, r()) * w; p.y = mix(-0.95, 0.95, r()) * h; }
    else if (push < -0.2) { p.x = r() < 0.7 ? w + 0.3 : mix(-0.2, 1, r()) * w; p.y = p.x > w ? mix(-0.9, 0.9, r()) * h : -h - 0.3; }
    else { const from = r(); if (p.near ? from < 0.45 : from < 0.16) { p.x = -w - 0.35; p.y = mix(-0.75, 0.6, r()) * h; } else if (from < 0.52) { p.x = mix(-0.35, 1, r()) * w; p.y = h + 0.3; } else { const a = r() ** 0.85; p.x = mix(-1.02, -0.03, a) * w; p.y = (1 - a * 0.36 + Math.sin(a * Math.PI) * 0.08) * h * 0.98; } }
    p.x += s.midX + s.slantX * p.z; p.y += s.midY + s.slantY * p.z; p.vx = 0.25; p.vy = -0.15; p.vz = 0; p.held = 0; p.seen = anywhere ? 1 : 0;
  };
  const lost = (p: Petal, s: Stage) => { const k = (s.eye - p.z) / 9.4, x = p.x - s.midX - s.slantX * p.z, y = p.y - s.midY - s.slantY * p.z, w = s.w * k + 0.6, h = s.h * k + 0.6; return x > w || x < -w || y < -h || y > h + 1.2; };

  return {
    petals,
    step(dt: number, air: Air, s: Stage, nodes: readonly WindNode[] = []) {
      const push = air.push, sin = Math.sin(s.lean), cos = Math.cos(s.lean), R = s.radius, sinking = 0.34, want = mix(mix(first, most, soft(0, 0.5, s.progress) * 0.6 + Math.min(1, Math.abs(push)) * 0.4), first * 0.5, soft(0.2, 1, s.ring)) * mix(0.16, 1, s.air); turned += (ROUND - push * 0.55) * dt;
      petals.forEach((p, i) => {
        const o = p.own, hold = soft(o.joins, o.joins + 0.38, s.ring), wanted = i < want || hold > 0.01;
        if (!begun) { if (i < first && wanted) enter(p, s, 0, true); else p.seen = 0; }
        // Not in the air yet, or blown away: it comes back in, if there is need of it. One for the circle joins from a wide turn round it.
        if (p.seen <= 0.002 && (!wanted || dt <= 0)) return;
        if (p.seen <= 0.002 || (lost(p, s) && p.held < 0.3)) {
          if (!wanted) { p.seen = 0; return; }
          enter(p, s, push, false);
          if (hold > 0.01) { const a = o.seat + turned + 1.1, far = R * (1.55 + r() * 0.6); p.x = s.at.x + Math.cos(a) * far; p.y = s.at.y - Math.sin(a) * far * sin; p.z = s.at.z + Math.sin(a) * far * cos; p.front = p.z > s.at.z; p.held = 0.4; }
        }
        p.held += (hold - p.held) * ease(1.9, dt);
        air.at(p.x, p.y, p.z, flow); let hard = sweep(nodes, p.x, p.y, p.z, flow); const held = p.held;
        // The words stay readable: the air parts round them, and what still passes is faint.
        const k0 = (s.eye - p.z) / 9.4, sx = (p.x - s.midX - s.slantX * p.z) / (s.w * k0), sy = (p.y - s.midY - s.slantY * p.z) / (s.h * k0), word = s.words ? soft(-1.02, -0.8, sx) * (1 - soft(-0.12, 0.06, sx)) * soft(-0.55, -0.32, sy) * (1 - soft(0.28, 0.5, sy)) * (1 - held) : p.front ? soft(-0.12, 0.04, sy) * (1 - soft(0.62, 0.8, sy)) * (1 - held) : 0; if (word > 0 && s.words) flow.y += word * (sy > -0.1 ? 0.3 : -0.42);
        // A thin plate: the wind takes it across its face, hardly along it.
        const nx = Math.sin(p.ry), ny = -Math.sin(p.rx) * Math.cos(p.ry), nz = Math.cos(p.rx) * Math.cos(p.ry), wx = flow.x - p.vx, wy = flow.y - p.vy, wz = flow.z - p.vz, across = (wx * nx + wy * ny + wz * nz) * 2.7;
        let ax = (wx * 1.15 + nx * across) / o.heavy, ay = (wy * 1.15 + ny * across) / o.heavy - sinking * 1.9, az = (wz * 1.15 + nz * across * 0.5) / o.heavy;
        if (held > 0.002) {
          // The circle is a slow whirl round the citadel: in towards its rim, round it, and into its plane.
          const dx = p.x - s.at.x, dy = p.y - s.at.y, dz = p.z - s.at.z, a = dx, b = -dy * sin + dz * cos, up = dy * cos + dz * sin, far = Math.hypot(a, b) || 0.001, angle = Math.atan2(b, a), rim = R * o.out * (1 + 0.016 * Math.sin(air.time * 0.55 + o.seat * 2));
          let off = o.seat + turned - angle; off -= Math.round(off / 6.28319) * 6.28319; const wide = clamp(far / rim - 1, 0, 1.2), inn = clamp((rim - far) * 1.5, -2.6, 2.6), round = (ROUND - push * 0.55 - wide * 0.5 + clamp(off * 0.55, -0.5, 0.5) * (1 - wide * 0.6)) * Math.min(far, rim * 1.25), /* Faster than this, and it would be flung out instead of coming in. */ c = a / far, d = b / far;
          const va = inn * c - round * d, vb = inn * d + round * c, vu = clamp((o.up * R * (1 + 0.5 * Math.sin(air.time * 0.7 + o.seat * 3)) - up) * 1.7, -2, 2), k = 3.4, loose = 0.16;
          ax = mix(ax, (va + (flow.x - 0.3) * loose - p.vx) * k, held); ay = mix(ay, (-vb * sin + vu * cos + flow.y * loose - p.vy) * k, held); az = mix(az, (vb * cos + vu * sin - p.vz) * k, held);
        } else az -= (p.z - (p.near ? 3.6 : p.front ? 1.5 : -0.9)) * 0.1;
        p.vx += ax * dt; p.vy += ay * dt; p.vz += az * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.near && held < 0.1) p.z = clamp(p.z, 2.5, 4.7);
        // In calm air it swings from side to side on its way down. The harder the wind, the more it tumbles.
        hard += Math.hypot(wx, wy) * 0.55 + Math.abs(push) * 0.9; p.rush += (Math.min(hard, 3) - p.rush) * ease(3, dt); const wild = p.rush * (1 - held * 0.55);
        o.swing += dt * o.beat * (1 + wild * 0.7); o.turn += dt * o.spin * (0.3 + wild * 1.9); const rock = 0.62 + Math.min(0.35, wild * 0.2);
        p.rx = o.lean + Math.sin(o.swing) * rock + o.turn * o.way[0]; p.ry = Math.sin(o.swing * 0.61 + o.face) * 0.55 + o.turn * o.way[1]; p.rz = o.face + Math.cos(o.swing * 0.5) * 0.3 + o.turn * o.way[2];
        // Front or back changes only where the citadel isn't in the way, so a petal never jumps through it.
        if (held > 0.25) { const front = p.z > s.at.z; if (front !== p.front && (Math.abs(p.x - s.at.x) > R * 0.84 || Math.abs(p.y - s.at.y) > R * 1.15)) p.front = front; }
        p.seen += ((wanted ? 1 - word * 0.85 : 0) - p.seen) * ease(wanted ? 2.2 : 1.1, dt); if (!wanted && p.seen < 0.01) p.seen = 0; else if (wanted && p.seen < 0.003) p.seen = 0.003;
      });
      begun = true;
    },
  };
}
export type Flock = ReturnType<typeof createFlock>;

export interface Flake { x: number; y: number; z: number; /** How fast it sinks, and how easily the wind takes it. */ fall: number; light: number; sway: number; beat: number; phase: number; vx: number; vy: number }
/** Snow is so light that it simply goes with the air. What leaves on one side comes in on the other, out of sight. */
export function stepFlake(f: Flake, dt: number, air: Air, wide: number, flow: Flow, nodes: readonly WindNode[] = []) {
  air.at(f.x, f.y, f.z, flow); const hard = nodes.length ? sweep(nodes, f.x, f.y, f.z, flow) : 0, k = ease(2.6 + f.light * 2, dt);
  f.vx += (flow.x * f.light + Math.cos(air.time * f.beat + f.phase) * f.sway * f.beat - f.vx) * k; f.vy += (flow.y * f.light * 0.8 - f.fall - f.vy) * k; f.x += f.vx * dt; f.y += f.vy * dt;
  if (f.x > wide) f.x -= wide * 2; else if (f.x < -wide) f.x += wide * 2; if (f.y < -6) f.y += 12; else if (f.y > 6) f.y -= 12;
  return hard;
}
