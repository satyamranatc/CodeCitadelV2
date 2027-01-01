/**
 * The shoots of the opening. Each one is a line through `KNOTS` points, and it has three shapes: a stem that grows out of the
 * small block, a strand in a vine that hangs in from where the tree stands, and a fibre of the tree itself, which runs from the
 * root along the boughs to the tip of one twig. Going from one shape to the next starts at its foot and runs along to its tip.
 * No two are alike: some are thick and some as thin as a hair, and none of them grows quite straight.
 *
 * Everything is in dots of the page, with y going down and z coming towards us. Nothing is drawn here.
 */
import { along, grownAt, JOINTS, random, reaches, type Tree } from "@/lib/cherry-tree";
import { clamp, mix, soft, type Opening } from "@/lib/story-path";

export const KNOTS = 40;
export interface Ground { /** The part of the page that is seen. */ w: number; h: number; /** Words on the left, as on a large screen. */ wide: boolean; /** Where the tree's own units begin, and how many dots one is. */ tree: { x: number; y: number; k: number } }
export interface Gust { time: number; /** The wind of the scrolling, from -1 to 1. */ push: number; sway?: { out: Float32Array; look: { x: number; y: number } } }

/** Foot to tip along the boughs: on which branch each knot lies, and where on it. */
function fibre(tree: Tree, tip: number) {
  const chain: { branch: number; to: number }[] = []; for (let b = tip, to = 1; b >= 0; to = tree.branches[b]!.at, b = tree.branches[b]!.parent) chain.unshift({ branch: b, to });
  const long = chain.map((c) => tree.branches[c.branch]!.length * c.to), all = long.reduce((a, b) => a + b, 0);
  return { all, knots: Array.from({ length: KNOTS }, (_, i) => { let d = (all * i) / (KNOTS - 1), n = 0; while (n < chain.length - 1 && d > long[n]!) d -= long[n++]!; return { branch: chain[n]!.branch, at: clamp(d / (tree.branches[chain[n]!.branch]!.length || 1)) }; }) };
}

export function createThreads(tree: Tree, count: number) {
  const r = random(77), n = count * KNOTS, out = new Float32Array(n * 4), rope = new Float32Array(n * 3), wood = new Float32Array(n * 3), spot = new Uint16Array(n), at = new Float32Array(n), deep = new Float32Array(n), far = reaches(tree).far;
  // The outermost twigs get one each, and then again from the start, so every bough is made of as many shoots as it carries twigs.
  const carries = new Set(tree.branches.map((b) => b.parent)), tips = tree.branches.flatMap((b, i) => (carries.has(i) ? [] : [i])).filter((i) => { const p = along(tree.branches[i]!, 1); return p.x > -20 && p.y > -25; });
  const own = Array.from({ length: count }, (_, k) => {
    const y = 1 - (2 * (k + 0.5)) / count, a = k * 2.39996 + (r() - 0.5) * 0.5, tip = tips[Math.floor(((k * 0.618034) % 1) * tips.length)]!, way = fibre(tree, tip); way.knots.forEach((f, i) => { spot[k * KNOTS + i] = f.branch; at[k * KNOTS + i] = f.at; });
    return { x: Math.cos(a) * Math.sqrt(1 - y * y), y, z: Math.sin(a) * Math.sqrt(1 - y * y), ring: Math.sqrt((k + 0.5) / count), turn: a, long: 0.66 + r() * 0.4, late: r(), swing: r() * 6.283, short: r(), /** How thick it is: most are fine, a few are strong. */ wide: 0.5 + 1.65 * r() ** 2.1, /** How far its tip is from the root of the tree, 1 being the furthest of all. */ far: way.all / far };
  });
  let ground: Ground = { w: 1, h: 1, wide: true, tree: { x: 0, y: 0, k: 1 } }, unit = 1, reach = 1;
  return {
    count, out, own, /** How big things are on this screen. */ get unit() { return unit; },
    /** Lays the vine and the tree for a page of this size. */
    lay(g: Ground) {
      ground = g; unit = clamp(Math.min(g.w / 1150, g.h / 800), 0.62, 1.5); reach = Math.min(g.w * (g.wide ? 0.27 : 0.46), g.h * (g.wide ? 0.4 : 0.3));
      const foot = [g.tree.x - 60 * g.tree.k, g.tree.y + 318 * g.tree.k] as const, line = g.wide ? [foot, [g.w * 0.2, g.h * 0.04], [g.w * 0.5, g.h * -0.02], [g.w * 0.6, g.h * 0.66]] as const : [foot, [g.w * 0.3, g.h * 0.02], [g.w * 0.92, g.h * 0.06], [g.w * 0.5, g.h * 0.56]] as const;
      const on = (t: number, q: 0 | 1) => { const u = 1 - t; return u * u * u * line[0][q] + 3 * u * u * t * line[1][q] + 3 * u * t * t * line[2][q] + t * t * t * line[3][q]; }, thick = 3.3 * unit * Math.sqrt(count) * 1.04;
      own.forEach((o, k) => { for (let i = 0; i < KNOTS; i++) {
        // A vine isn't a machine's rope: the strands lie tight here and loose there, and it is thicker at the root.
        const j = (k * KNOTS + i) * 3, u = i / (KNOTS - 1), t = u * (0.8 + o.short * 0.2), dx = on(t + 0.01, 0) - on(t - 0.01, 0), dy = on(t + 0.01, 1) - on(t - 0.01, 1), d = Math.hypot(dx, dy) || 1, open = mix(1.25, 0.72, soft(0, 0.6, u)) + 1.5 * soft(0.66, 1.05, u), a = o.turn + t * 7.5 + Math.sin(u * 7 + o.swing) * 0.3, off = o.ring * thick * open * (1 + 0.2 * Math.sin(u * 11 + o.swing * 3));
        rope[j] = on(t, 0) - (dy / d) * Math.cos(a) * off; rope[j + 1] = on(t, 1) + (dx / d) * Math.cos(a) * off; rope[j + 2] = Math.sin(a) * off;
        const b = tree.branches[spot[k * KNOTS + i]!]!, p = along(b, at[k * KNOTS + i]!), w = o.turn + u * 6.5, side = Math.cos(w) * o.ring * p.r * 0.84; deep[k * KNOTS + i] = b.z;
        wood[j] = p.x - Math.sin(p.way) * side; wood[j + 1] = p.y + Math.cos(p.way) * side; wood[j + 2] = Math.sin(w) * o.ring * p.r + b.z * 26;
      } });
    },
    /** Where every knot is now. The stems grow out of (x, y), the middle of the block. `out` gets x, y, z and how thick it is there. */
    step(s: Opening, x: number, y: number, g: Gust) {
      const yaw = g.time * 0.07 + s.out * 1.1, cos = Math.cos(yaw), sin = Math.sin(yaw), { tree: box } = ground, sway = g.sway;
      own.forEach((o, k) => {
        const grown = soft(0, 1, s.out * 1.5 - o.late * 0.5), ox = o.x * cos + o.z * sin, oz = o.z * cos - o.x * sin, L = reach * o.long;
        for (let i = 0; i < KNOTS; i++) {
          const m = k * KNOTS + i, j = m * 3, e = m * 4, u = i / (KNOTS - 1), v = u * grown, a = soft(0, 1, s.rope * 1.6 - u * 0.45 - o.late * 0.15), b = soft(0, 1, s.tree * 1.8 - u * 0.68 - o.late * 0.12);
          // A stem: straight out at first, then its own weight bends it, it looks for its way, and the air moves its end.
          const curl = v * 0.75, c = Math.cos(curl), q = Math.sin(curl), stir = v * v * unit, wave = Math.sin(g.time * 0.8 + o.swing + v * 2.4), lost = v * (1 - 0.35 * v) * L * 0.075;
          let px = x + (ox * c + oz * q) * L * v + (wave * 9 + g.push * 46) * stir + Math.sin(v * 8.5 + o.swing * 5) * lost, py = y + (o.y * 0.92 - 0.16) * L * v + v ** 2.3 * L * 0.46 + (Math.cos(g.time * 0.67 + o.swing * 2) * 6) * stir + Math.sin(v * 7 + o.swing * 9) * lost, pz = (oz * c - ox * q) * L * v + Math.cos(v * 7.6 + o.swing * 7) * lost, thick = mix(3.9, 1.25, u ** 0.8) * o.wide * unit * Math.min(1, grown * 3);
          if (a > 0) {
            const loose = Math.sin(a * Math.PI), hang = u * u * unit; px = mix(px, rope[j]! + Math.sin(g.time * 0.6 + u * 2.2) * 9 * hang + g.push * 34 * hang, a) + Math.cos(o.swing) * loose * 46 * unit; py = mix(py, rope[j + 1]! + Math.cos(g.time * 0.5 + u * 2) * 6 * hang, a) + Math.sin(o.swing) * loose * 34 * unit - loose * (1 - u) * ground.h * (ground.wide ? 0.34 : 0.12); pz = mix(pz, rope[j + 2]!, a) + Math.sin(o.swing * 3) * loose * 60 * unit; thick = mix(thick, mix(4.6, 1.35, u) * (0.45 + 0.55 * o.wide) * unit, a);
          }
          if (b > 0) {
            let tx = wood[j]!, ty = wood[j + 1]!; if (sway) { const f = at[m]! * (JOINTS - 1), w = Math.min(JOINTS - 2, Math.floor(f)), z = f - w, h = (spot[m]! * JOINTS + w) * 4; tx += mix(sway.out[h]!, sway.out[h + 4]!, z) + sway.look.x * (deep[m]! + 0.35); ty += mix(sway.out[h + 1]!, sway.out[h + 5]!, z) + sway.look.y * (deep[m]! + 0.35); }
            // Where the bark has swollen round it, the shoot is inside the wood and can't be seen any more.
            const loose = Math.sin(b * Math.PI), sunk = grownAt(s.wood * 1.06 - 0.06, u * o.far); px = mix(px, box.x + tx * box.k, b) + Math.sin(o.swing) * loose * 26 * unit; py = mix(py, box.y + ty * box.k, b) + Math.cos(o.swing * 2) * loose * 30 * unit; pz = mix(pz, wood[j + 2]! * box.k, b); thick = mix(thick, mix(4.4, 1, u ** 0.7) * (0.6 + 0.4 * o.wide) * Math.max(0.55, box.k), b) * (1 - sunk);
          }
          out[e] = px; out[e + 1] = py; out[e + 2] = pz; out[e + 3] = thick;
        }
      });
    },
  };
}
export type Threads = ReturnType<typeof createThreads>;
