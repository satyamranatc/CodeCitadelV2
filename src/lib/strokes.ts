/** What somebody drew in the air. No AI: a line is compared with a few shapes, turned a little, begun anywhere and drawn either way round. */
export interface Spot { x: number; y: number }
export type ShapeName = "circle" | "triangle" | "square" | "star" | "heart" | "line";
export interface Found { name: ShapeName; /** 0 to 1. */ sure: number; middle: Spot; wide: number; tall: number }
export const SHAPE_NAMES: Record<ShapeName, string> = { circle: "a circle", triangle: "a triangle", square: "a square", star: "a star", heart: "a heart", line: "a straight line" };
const N = 64, dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y), TAU = Math.PI * 2;

export const lengthOf = (p: readonly Spot[]) => p.reduce((s, q, i) => (i ? s + dist(p[i - 1]!, q) : 0), 0);
/** The same line as `n` points that are equally far apart. */
export function evenly(p: readonly Spot[], n: number): Spot[] {
  const step = lengthOf(p) / (n - 1), out: Spot[] = [{ ...p[0]! }]; if (!(step > 0)) return Array.from({ length: n }, () => ({ ...p[0]! })); let gone = 0, i = 1, from = p[0]!;
  while (out.length < n - 1 && i < p.length) { const d = dist(from, p[i]!); if (gone + d >= step) { const k = (step - gone) / d; from = { x: from.x + (p[i]!.x - from.x) * k, y: from.y + (p[i]!.y - from.y) * k }; out.push(from); gone = 0; } else { gone += d; from = p[i]!; i++; } }
  while (out.length < n) out.push({ ...p.at(-1)! }); return out;
}
const box = (p: readonly Spot[]) => { const x = p.map((q) => q.x), y = p.map((q) => q.y), l = Math.min(...x), t = Math.min(...y), wide = Math.max(...x) - l, tall = Math.max(...y) - t; return { l, t, wide, tall, middle: { x: l + wide / 2, y: t + tall / 2 } }; };
/** Into a box of 1 by 1, but never pulled so far that a slim shape turns into a full one. */
function boxed(p: readonly Spot[]) { const b = box(p), s = Math.max(b.wide, b.tall, 1e-6), w = Math.max(b.wide, s * 0.6), h = Math.max(b.tall, s * 0.6); return p.map((q) => ({ x: (q.x - b.middle.x) / w, y: (q.y - b.middle.y) / h })); }
const round = (corners: Spot[]) => boxed(evenly([...corners, corners[0]!], N + 1).slice(0, N)), poly = (n: number, from: number, r = (_: number) => 1) => Array.from({ length: n }, (_, i) => ({ x: Math.sin(from + (i / n) * TAU) * r(i), y: -Math.cos(from + (i / n) * TAU) * r(i) }));
/** A heart from the dent at the top, round, and back to it. */
const HEART = Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * TAU; return { x: 16 * Math.sin(a) ** 3, y: -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) }; });
const SHAPES: [ShapeName, Spot[]][] = [
  ["circle", round(poly(48, 0))], ["triangle", round(poly(3, 0))], ["triangle", round(poly(3, Math.PI))], ["square", round([{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }])], ["square", round([{ x: -1.6, y: -1 }, { x: 1.6, y: -1 }, { x: 1.6, y: 1 }, { x: -1.6, y: 1 }])],
  ["heart", round(HEART)], ["star", round(poly(10, 0, (i) => (i % 2 ? 0.42 : 1)))],
  // The way most people draw a star: five long lines without lifting the pen.
  ["star", round([0, 2, 4, 1, 3].map((i) => poly(5, 0)[i]!))],
];
const LEANS = [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3];

/** Where a line comes back to its start, without the ends that hang over. A gap is fine: in the air nobody meets their own start. Null when it stays open. */
export function closed(p: readonly Spot[]): Spot[] | null {
  const q = evenly(p, 96), b = box(q), near = 0.42 * Math.max(b.wide, b.tall); let best = near, cut: [number, number] | null = null;
  for (let i = 0; i < 20; i++) for (let j = 76; j < 96; j++) { const d = dist(q[i]!, q[j]!) + (i + 95 - j) * near * 0.012; if (d < best) { best = d; cut = [i, j]; } }
  return cut && q.slice(cut[0], cut[1] + 1);
}
export function recognise(p: readonly Spot[]): Found | null {
  if (p.length < 5) return null; const b = box(p), long = lengthOf(p), big = Math.max(b.wide, b.tall); if (big <= 0) return null; const tell = (name: ShapeName, sure: number): Found => ({ name, sure, middle: b.middle, wide: b.wide, tall: b.tall });
  const straight = dist(p[0]!, p.at(-1)!) / long; if (straight > 0.93) return tell("line", straight);
  const ring = closed(p); if (!ring) return null; const mine = boxed(evenly([...ring, ring[0]!], N + 1).slice(0, N)); let best: { name: ShapeName; off: number } | null = null, second = Infinity;
  for (const [name, shape] of SHAPES) {
    let off = Infinity; for (const lean of LEANS) { const c = Math.cos(lean), s = Math.sin(lean), turned = boxed(mine.map(({ x, y }) => ({ x: x * c - y * s, y: x * s + y * c })));
      for (let from = 0; from < N; from += 2) for (const way of [1, -1]) { let sum = 0; for (let i = 0; i < N && sum < off * N; i++) sum += dist(turned[i]!, shape[(from + way * i + N * 2) % N]!); off = Math.min(off, sum / N); } }
    if (!best || off < best.off) { if (best && best.name !== name) second = Math.min(second, best.off); best = { name, off }; } else if (name !== best.name) second = Math.min(second, off);
  }
  const sure = Math.max(0, 1 - best!.off / 0.24) * 0.75 + Math.min(0.25, ((second - best!.off) / best!.off) * 0.3); return best!.off < 0.115 ? tell(best!.name, Math.min(1, sure + 0.2)) : null;
}
/** The circle in what has been drawn so far, for a portal: its middle, its size, and how much of it is there. It may be a bit of an egg. */
export function circleIn(p: readonly Spot[]): { middle: Spot; r: number; part: number; round: boolean } | null {
  if (p.length < 8) return null; const q = evenly(p, 48), b = box(q); if (Math.min(b.wide, b.tall) < 0.4 * Math.max(b.wide, b.tall)) return null;
  const m = b.middle, r = q.reduce((s, x) => s + dist(x, m), 0) / 48, off = Math.sqrt(q.reduce((s, x) => s + (dist(x, m) - r) ** 2, 0) / 48) / r; let turned = 0;
  for (let i = 1; i < 48; i++) { const a = Math.atan2(q[i]!.y - m.y, q[i]!.x - m.x) - Math.atan2(q[i - 1]!.y - m.y, q[i - 1]!.x - m.x); turned += Math.atan2(Math.sin(a), Math.cos(a)); }
  return { middle: m, r, part: Math.min(1, Math.abs(turned) / TAU), round: off < 0.2 };
}
