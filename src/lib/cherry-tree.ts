/**
 * The cherry tree at the top of the landing page: where its branches grow, where its blossoms sit, and how the wind bends
 * them. Pure sums, nothing is drawn here (that is `components/cherry-tree.ts`), so all of it can be tested.
 *
 * Everything is measured in units of a picture 1,000 wide, with y going down, and the tree hangs in from the top left.
 */

export interface Branch { pts: Float32Array; r: Float32Array; length: number; z: number; parent: number; at: number }
export interface Bloom { branch: number; at: number; dx: number; dy: number; size: number; turn: number; tile: number; z: number; light: number; dense: number; seed: number }
export interface Tree { branches: Branch[]; blooms: Bloom[] }
export type Season = "sakura" | "winter";

/** Points kept along every branch. */
export const JOINTS = 10;

export const random = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// The boughs that make the shape, drawn by hand: points, thickness at both ends, how near they are, and which one they grow from.
const BOUGHS: { p: [number, number][]; r: [number, number]; z: number; from?: number }[] = [
  { p: [[-60, 318], [-8, 236], [52, 184], [128, 142], [212, 114], [300, 101], [372, 82], [438, 65], [508, 60], [572, 76], [650, 110], [738, 146], [832, 188], [930, 236]], r: [37, 2], z: 0 },
  { p: [[196, 118], [226, 78], [252, 34], [286, -40]], r: [12, 6], z: -0.35, from: 0 },
  { p: [[404, 74], [436, 40], [462, 4], [486, -50]], r: [9, 5], z: -0.2, from: 0 },
  { p: [[560, 73], [628, 54], [702, 32], [790, -14]], r: [7.5, 3], z: 0.1, from: 0 },
  { p: [[322, 100], [392, 132], [452, 166], [528, 196], [606, 230]], r: [8, 1.5], z: 0.45, from: 0 },
  { p: [[330, 108], [346, 142], [356, 172], [374, 204]], r: [4.2, 1.4], z: 0.6, from: 0 },
  { p: [[656, 112], [690, 136], [708, 166], [724, 200]], r: [4.4, 1.4], z: 0.5, from: 0 },
  { p: [[726, 141], [778, 126], [826, 112], [884, 82]], r: [4.4, 1.3], z: 0.25, from: 0 },
  { p: [[120, 146], [168, 160], [218, 178], [268, 176]], r: [6, 1.6], z: 0.5, from: 0 },
  { p: [[-34, 276], [2, 300], [40, 326], [84, 352]], r: [8, 1.8], z: 0.55, from: 0 },
  { p: [[40, 190], [56, 120], [92, 52], [122, -40]], r: [20, 11], z: -0.45, from: 0 },
  { p: [[62, 104], [118, 74], [170, 34], [214, -20]], r: [9, 4], z: -0.55, from: 10 },
  { p: [[-60, 96], [-4, 86], [46, 62], [104, 14]], r: [12, 5], z: -0.65 },
  { p: [[470, 61], [532, 32], [588, 4], [640, -30]], r: [6, 3], z: -0.3, from: 0 },
  { p: [[604, 90], [660, 84], [722, 90], [780, 74]], r: [4.6, 1.5], z: -0.15, from: 0 },
  { p: [[250, 106], [286, 70], [330, 40], [372, -6]], r: [6, 3], z: -0.4, from: 0 },
  { p: [[806, 176], [838, 200], [852, 220], [872, 246]], r: [2.6, 1.1], z: 0.4, from: 0 },
];

// Boughs far behind, seen out of focus.
const FAR: typeof BOUGHS = [
  { p: [[-60, 176], [40, 206], [150, 226], [262, 262]], r: [9, 2], z: -2 },
  { p: [[-60, 330], [10, 372], [52, 408], [70, 448]], r: [6, 2], z: -2 },
  { p: [[270, -20], [400, 70], [540, 112], [690, 138], [800, 150]], r: [8, 1.5], z: -2 },
  { p: [[-20, -30], [130, 40], [300, 116], [440, 158]], r: [10, 2], z: -2 },
  { p: [[560, -30], [680, 40], [800, 66], [900, 116]], r: [6, 1.5], z: -2 },
];

/** A smooth line through the given points, cut into `n` even steps. */
function smooth(p: [number, number][], n: number) {
  const out: [number, number][] = [], at = (i: number) => p[clamp(i, 0, p.length - 1)]!, dense: [number, number][] = [];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 12; k++) { const t = k / 12, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); dense.push([f(0), f(1)]); }
  dense.push(p[p.length - 1]!); const run = [0]; for (let i = 1; i < dense.length; i++) run.push(run[i - 1]! + Math.hypot(dense[i]![0] - dense[i - 1]![0], dense[i]![1] - dense[i - 1]![1]));
  const all = run[run.length - 1]!; let j = 1; for (let i = 0; i < n; i++) { const want = (all * i) / (n - 1); while (j < run.length - 1 && run[j]! < want) j++; const k = (want - run[j - 1]!) / (run[j]! - run[j - 1]! || 1); out.push([dense[j - 1]![0] + (dense[j]![0] - dense[j - 1]![0]) * k, dense[j - 1]![1] + (dense[j]![1] - dense[j - 1]![1]) * k]); }
  return { pts: out, length: all };
}

/** Where a branch is at `t` (0 at its foot, 1 at its tip), the way it points there, and how thick it is. */
export function along(b: Branch, t: number) {
  const f = clamp(t) * (JOINTS - 1), i = Math.min(JOINTS - 2, Math.floor(f)), k = f - i, x0 = b.pts[i * 2]!, y0 = b.pts[i * 2 + 1]!, x1 = b.pts[i * 2 + 2]!, y1 = b.pts[i * 2 + 3]!;
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, way: Math.atan2(y1 - y0, x1 - x0), r: b.r[i]! + (b.r[i + 1]! - b.r[i]!) * k };
}

const nearest = (b: Branch, x: number, y: number) => { let best = 0, far = Infinity; for (let i = 0; i <= 80; i++) { const p = along(b, i / 80), d = Math.hypot(p.x - x, p.y - y); if (d < far) { far = d; best = i / 80; } } return best; };

/** Grows the whole tree. The same season always gives the same tree. */
export function growTree(season: Season, much = 1, far = false): Tree {
  const shape = far ? FAR : BOUGHS, r = random((season === "winter" ? 4242 : 1717) + (far ? 5 : 0)), branches: Branch[] = [], blooms: Bloom[] = [], winter = season === "winter";
  const grow = (p: [number, number][], ra: number, rb: number, z: number, parent: number, at: number) => {
    const s = smooth(p, JOINTS), pts = new Float32Array(JOINTS * 2), rs = new Float32Array(JOINTS);
    s.pts.forEach(([x, y], i) => { pts[i * 2] = x; pts[i * 2 + 1] = y; const t = i / (JOINTS - 1); rs[i] = rb + (ra - rb) * Math.pow(1 - t, 1.15); });
    branches.push({ pts, r: rs, length: s.length, z, parent, at }); return branches.length - 1;
  };
  for (const b of shape) { const parent = b.from ?? -1; grow(b.p, b.r[0], b.r[1], b.z, parent, parent < 0 ? 0 : nearest(branches[parent]!, ...b.p[0]!)); }

  // Twigs grow left and right in turn from every bough, shorter towards its tip, and small ones from those.
  const sprout = (host: number, gap: number, long: number, deep: number) => {
    const b = branches[host]!; let side = r() < 0.5 ? 1 : -1;
    for (let d = gap * (0.7 + r() * 0.6); d < b.length * 0.95; d += gap * (0.65 + r() * 0.8)) {
      const t = d / b.length, c = along(b, t); side = -side; if (c.y < -14 || c.x < -26) continue;
      const lean = (0.55 + r() * 0.6) * side, L = long * (0.7 + r() * 0.7) * (1 - t * 0.45), p: [number, number][] = [[c.x, c.y]]; let way = c.way + lean, x = c.x, y = c.y;
      for (let i = 0; i < 4; i++) { x += (Math.cos(way) * L) / 4; y += (Math.sin(way) * L) / 4; p.push([x, y]); way += (r() - 0.5) * 0.45 - side * 0.09 + (Math.sin(way) < 0 ? 0.05 : 0.02); }
      const thick = clamp(c.r * 0.34, 1, 2.3), me = grow(p, thick, 0.8, far ? -2 : clamp(b.z + (r() - 0.45) * 0.5, -1, 1), host, t); if (deep) sprout(me, gap * 0.85, long * 0.5, deep - 1);
    }
  };
  const boughs = branches.length; for (let i = 0; i < boughs; i++) sprout(i, winter ? 34 : i === 0 ? 46 : 42, i === 0 ? 66 : 56, !far && (i === 0 || i === 3 || i === 4 || i === 7) ? 1 : 0);

  const put = (branch: number, t: number, z: number, size: number, tile: number, dx: number, dy: number, turn: number) => blooms.push({ branch, at: t, dx, dy, size, turn, tile, z, light: 1, dense: 0, seed: r() });
  branches.forEach((b, i) => {
    const step = (winter ? (i === 0 ? 17 : 14) : i === 0 ? 34 : i < shape.length ? 31 : 30) / much;
    // A twig always ends in blossoms; bare spikes look like thorns.
    const places: number[] = []; for (let d = step * r(); d < b.length * 0.9; d += step * (0.7 + r() * 0.7)) places.push(d / b.length); if (b.r[JOINTS - 1]! < 2.2) places.push(0.985);
    for (const t of places) {
      const c = along(b, t); if (c.x < -45 || c.y < -45 || c.r > (winter ? 40 : 15)) continue;
      if (winter) {
        const flat = Math.abs(Math.cos(c.way));
        if (r() < 0.5 * flat && c.r < 9) put(i, t, b.z + 0.1, 11 + c.r * 1.8 + r() * 9, 16 + Math.floor(r() * 8), 0, -c.r * 0.9 - 4, (r() - 0.5) * 0.3 + (Math.cos(c.way) < 0 ? c.way + Math.PI : c.way) * 0.7);
        if (r() < 0.13 * flat && c.r > 1.3) { const s = 15 + r() * 22 + c.r * 0.5; put(i, t, b.z - 0.05, s, 24 + Math.floor(r() * 4), 0, c.r * 0.8 + s * 0.46, 0); }
        if (c.r < 5 && r() < 0.36) put(i, t, b.z + 0.05, 15 + c.r * 2.5 + r() * 7, 28 + Math.floor(r() * 4), 0, 0, c.way + (r() < 0.5 ? Math.PI : 0));
        if (c.r > 5 || r() < 0.55) continue;
      } else if (c.r > 6.5 && r() < 0.5) continue;
      const old = 1 - t * 0.35, n = winter ? 1 + Math.floor(r() * 2.6) : 2 + Math.floor(r() * 3.6 * old); let to = c.way + (r() - 0.5) * 2;
      for (let k = 0; k < n; k++) {
        to += 6.283 / n + (r() - 0.5) * 1.1; const drop = 0.38, ux = Math.cos(to) * (1 - drop * 0.4), uy = Math.sin(to) * (1 - drop) + drop, stem = (8 + r() * 13) * (0.8 + old * 0.35), dx = ux * (stem + c.r * 0.7), dy = uy * (stem + c.r * 0.7), hang = Math.atan2(dy, dx) - Math.PI / 2, pick = r(), tip = t > 0.82 && b.r[JOINTS - 1]! < 2;
        const z = far ? -0.75 : clamp(b.z + (r() - (c.r > 5 ? 0.74 : 0.42)) * 0.9, -1, 1), bud = pick < (tip ? 0.4 : 0.07), size = (bud ? 15 : 31) * (0.82 + r() * 0.36) * (0.93 + z * 0.13);
        const tile = winter ? (bud ? 12 + Math.floor(r() * 4) : pick < 0.45 ? 8 + Math.floor(r() * 4) : Math.floor(r() * 8)) : bud ? 27 + Math.floor(r() * 5) : pick < 0.14 ? 24 + Math.floor(r() * 3) : pick < 0.4 ? 16 + Math.floor(r() * 8) : pick < 0.49 ? 12 + Math.floor(r() * 4) : Math.floor(r() * 12);
        const hung = winter ? tile >= 8 : tile >= 16; put(i, t, z, size, tile, dx, dy, hung ? clamp(hang > Math.PI ? hang - 6.283 : hang < -Math.PI ? hang + 6.283 : hang, -1.5, 1.5) * 0.8 : winter ? (r() - 0.5) * 0.5 : (r() - 0.5) * 1.5);
      }
    }
  });
  blooms.sort((a, b) => a.z - b.z);

  // How much light reaches each one: less where others sit in front of it or above it on the side of the sun.
  const cell = 26, grid = new Map<number, number[]>(), key = (x: number, y: number) => Math.floor(x / cell) * 4096 + Math.floor(y / cell), place = blooms.map((o) => { const c = along(branches[o.branch]!, o.at); return [c.x + o.dx, c.y + o.dy] as const; });
  place.forEach(([x, y], i) => { const k = key(x, y), all = grid.get(k); if (all) all.push(i); else grid.set(k, [i]); });
  blooms.forEach((o, i) => { const [x, y] = place[i]!; let shut = 0, near = 0; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const j of grid.get(key(x + a * cell, y + c * cell)) ?? []) { if (j === i) continue; const [px, py] = place[j]!, d = Math.hypot(px - x, py - y); if (d > 34) continue; near++; if (blooms[j]!.z > o.z) shut += (1 - d / 34) * (py < y + 6 ? 1.25 : 0.6); } o.dense = clamp(near / 9); const sun = Math.sin(x * 0.021 + 1.3) * Math.sin(y * 0.034 + x * 0.008) * 0.13; o.light = clamp(1 - shut * 0.17 + o.z * 0.12 + sun, 0.1, 1); });
  return { branches, blooms };
}

/* ---- the wind ------------------------------------------------------------------------------------------------------- */

const LOTS = (() => { const r = random(99); return Float32Array.from({ length: 256 }, r); })();
const wave = (x: number) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f), a = LOTS[i & 255]!; return a + (LOTS[(i + 1) & 255]! - a) * k; };
export interface Puff { x: number; y: number; vx: number; vy: number; age: number }

/** Air that is never quite still. It breathes by itself, freshens while somebody scrolls, and follows a hand that moves through it. */
export function createWind() {
  const puffs: Puff[] = []; let time = 0, stir = 0, breeze = 0;
  return {
    puffs,
    /** 0 when nothing has moved for a while, 1 in the middle of a big sweep. */
    get stir() { return stir; },
    get time() { return time; },
    /** Somebody's pointer went past, at this speed (units a second). */
    push(x: number, y: number, vx: number, vy: number) {
      const speed = Math.hypot(vx, vy); if (speed < 20) return;
      const most = 1500, k = Math.min(1, most / speed); puffs.push({ x, y, vx: vx * k, vy: vy * k, age: 0 }); if (puffs.length > 14) puffs.shift();
      stir = Math.min(1, stir + Math.min(speed, most) / 26000);
    },
    step(dt: number, scroll: number) {
      time += dt; stir *= Math.exp(-dt * 0.55); breeze += (scroll - breeze) * Math.min(1, dt * 3);
      for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]!; p.age += dt; p.x += p.vx * dt * 0.35; p.y += p.vy * dt * 0.35; const k = Math.exp(-dt * 2.6); p.vx *= k; p.vy *= k; if (p.age > 1.5) puffs.splice(i, 1); }
    },
    /** The wind at a place: gusts roll in from the left and reach the far end a moment later. */
    at(x: number, y: number, out: { x: number; y: number }) {
      const roll = wave(time * 0.42 - x * 0.0021 + y * 0.0006), fine = wave(time * 1.25 - x * 0.006 + y * 0.009 + 40), breath = wave(time * 0.13 + 9), force = (0.12 + breath * 0.3 + roll * roll * 0.75) * (1 + stir * 1.5 + breeze * 1.2) + (fine - 0.5) * (0.35 + stir * 0.6);
      out.x = force; out.y = force * 0.12 + (wave(time * 0.7 + x * 0.004 + 70) - 0.5) * (0.42 + stir * 0.5);
      for (const p of puffs) { const dx = x - p.x, dy = y - p.y, near = Math.exp(-(dx * dx + dy * dy) / 26000) * Math.min(1, p.age * 14); out.x += p.vx * near * 0.0021; out.y += p.vy * near * 0.0021; }
      const all = Math.hypot(out.x, out.y); if (all > 4.2) { out.x *= 4.2 / all; out.y *= 4.2 / all; }
      return out;
    },
  };
}
export type Wind = ReturnType<typeof createWind>;

/**
 * Every joint of every branch is a small spring: the wind pushes it across its own direction, it swings back, and it carries
 * all that grows from it. `out` gets four numbers for each joint: how far it moved (x, y), how far it turned, and the wind there.
 */
export function createSway(tree: Tree) {
  const n = tree.branches.length, out = new Float32Array(n * JOINTS * 4), bend = new Float32Array(n * JOINTS), speed = new Float32Array(n * JOINTS), w = { x: 0, y: 0 };
  // The wind is worked out at a net of places and read off in between: far less work than asking for every joint.
  const GX = 18, GY = 8, net = new Float32Array(GX * GY * 2), left = -80, top = -70, dx = 1100 / (GX - 1), dy = 480 / (GY - 1);
  const feel = (x: number, y: number) => { const u = clamp((x - left) / dx, 0, GX - 1.001), v = clamp((y - top) / dy, 0, GY - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (j * GX + i) * 2, d = GX * 2, f = (o: number) => (net[q + o]! * (1 - a) + net[q + 2 + o]! * a) * (1 - b) + (net[q + d + o]! * (1 - a) + net[q + d + 2 + o]! * a) * b; w.x = f(0); w.y = f(1); };
  return {
    out,
    step(dt: number, wind: Wind) {
      const h = Math.min(dt, 0.05);
      for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { wind.at(left + i * dx, top + j * dy, w); net[(j * GX + i) * 2] = w.x; net[(j * GX + i) * 2 + 1] = w.y; }
      for (let b = 0; b < n; b++) {
        const br = tree.branches[b]!; let x = 0, y = 0, turn = 0;
        if (br.parent >= 0) { const f = br.at * (JOINTS - 1), i = Math.min(JOINTS - 2, Math.floor(f)), k = f - i, p = (br.parent * JOINTS + i) * 4; x = out[p]! + (out[p + 4]! - out[p]!) * k; y = out[p + 1]! + (out[p + 5]! - out[p + 1]!) * k; turn = out[p + 2]! + (out[p + 6]! - out[p + 2]!) * k; }
        for (let j = 0; j < JOINTS; j++) {
          const q = b * JOINTS + j, o = q * 4, px = br.pts[j * 2]!, py = br.pts[j * 2 + 1]!; feel(px + x, py + y);
          if (j) {
            const lx = px - br.pts[j * 2 - 2]!, ly = py - br.pts[j * 2 - 1]!, len = Math.hypot(lx, ly) || 1, thin = clamp(2.6 / (br.r[j]! + 1.2), 0.05, 1), stiff = 9 + br.r[j]! * 1.6 + 46 * (1 - thin) * 0.3, damp = 1.5 + thin * 0.9;
            const across = (lx * w.y - ly * w.x) / len, press = across + 0.16 * (w.x * lx + w.y * ly) / len * Math.sin(wind.time * (2.1 + (b % 5) * 0.33) + b * 1.7 + j * 0.5);
            const pull = press * thin * Math.min(1, br.length / 90 + 0.25) * (br.parent < 0 ? 0.021 : 0.044);
            speed[q] = (speed[q]! + (pull - bend[q]!) * stiff * h) * Math.exp(-damp * h); bend[q] = clamp(bend[q]! + speed[q]! * h, -0.09, 0.09); turn += bend[q]!;
            const c = Math.cos(turn), s = Math.sin(turn); x += lx * c - ly * s - lx; y += lx * s + ly * c - ly;
          }
          out[o] = x; out[o + 1] = y; out[o + 2] = turn; out[o + 3] = w.x + w.y * 0.35;
        }
      }
      return out;
    },
  };
}
