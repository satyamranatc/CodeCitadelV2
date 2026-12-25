import { rowsOfGraph } from "./courses";
import type { Graph } from "./notes-types";

export const W = 360; const GAP = 12, STEP = 46;
export const SIZE = 12.5;
/** Words into lines that fit the box, with the last one cut short if there are too many. */
function fold(text: string, wide: number, max = 3) {
  const room = Math.max(6, Math.floor(wide / (SIZE * 0.56))), out: string[] = [""];
  for (const w of text.split(/\s+/)) { const line = out.at(-1)!; if (!line) out[out.length - 1] = w; else if (line.length + w.length < room) out[out.length - 1] = `${line} ${w}`; else out.push(w); }
  return out.length > max ? [...out.slice(0, max - 1), `${out[max - 1]!.slice(0, room - 1)}…`] : out.map((l) => (l.length > room ? `${l.slice(0, room - 1)}…` : l));
}
/** Where everything in a diagram goes, as plain numbers, so the website and the phone app draw the same one. */
export interface GraphPlan {
  high: number; says: string; boxes: { /** Which node it is. */ i: number; x: number; y: number; w: number; h: number; kind: "first" | "middle" | "last"; lines: { x: number; y: number; text: string }[] }[];
  /** `tip` is the arrow's head. `back` goes up again. */ arrows: { d: string; tip: string; back: boolean }[]; labels: { x: number; y: number; w: number; text: string }[];
}
/** It runs from top to bottom and is as wide as a phone, so its words stay readable there. */
export function planOfGraph({ nodes, links }: Graph): GraphPlan {
  const rows = rowsOfGraph({ nodes, links }), back = links.some(([a, b]) => rows.findIndex((r) => r.includes(b)) <= rows.findIndex((r) => r.includes(a))), side = back ? 34 : 4;
  const at = new Map<number, { x: number; y: number; w: number; h: number; row: number; lines: string[] }>(); let y = 6;
  rows.forEach((r, row) => {
    const n = r.length, w = Math.min(n === 1 ? 220 : 150, (W - side * 2 - GAP * (n - 1)) / n), all = r.map((i) => fold(nodes[i]!, w - 16)), h = 26 + Math.max(...all.map((l) => l.length)) * 16, left = (W - n * w - (n - 1) * GAP) / 2;
    r.forEach((i, k) => at.set(i, { x: left + k * (w + GAP), y, w, h, row, lines: all[k]! })); y += h + STEP;
  });
  const high = y - STEP + 8, labels: GraphPlan["labels"] = [];
  const arrows = links.map(([a, b, label], i) => {
    const p = at.get(a)!, q = at.get(b)!, down = q.row > p.row, skip = q.row - p.row > 1;
    let d: string, tip: string, lx: number, ly: number;
    if (down) {
      // Several arrows from one box leave from different places along its edge.
      const falls = ([x, z]: Graph["links"][number]) => at.get(z)!.row > at.get(x)!.row, mine = links.filter((l) => l[0] === a && falls(l)), k = mine.findIndex((l) => l === links[i]), x1 = p.x + (p.w * (k + 1)) / (mine.length + 1), into = links.filter((l) => l[1] === b && falls(l)), j = into.findIndex((l) => l === links[i]), x2 = q.x + (q.w * (j + 1)) / (into.length + 1), y1 = p.y + p.h, y2 = q.y - 3;
      d = `M${x1} ${y1}C${x1} ${y1 + (y2 - y1) * 0.5} ${x2} ${y2 - (y2 - y1) * 0.5} ${x2} ${y2}`; tip = `M${x2 - 4} ${y2 - 5}L${x2} ${y2}L${x2 + 4} ${y2 - 5}`; lx = (x1 + x2) / 2; ly = skip ? y1 + STEP / 2 : (y1 + y2) / 2;
      if (skip) lx = x1 + (x2 - x1) * 0.15;
    } else {
      // From a box beside another, it leaves on the outer side, so it never crosses its neighbour.
      const right = rows[p.row]!.length > 1 ? p.x + p.w / 2 > W / 2 : i % 2 === 0, x1 = right ? p.x + p.w : p.x, x2 = right ? q.x + q.w + 3 : q.x - 3, out = right ? W - 6 : 6, y1 = p.y + p.h / 2, y2 = q.y + q.h / 2;
      d = `M${x1} ${y1}C${out} ${y1} ${out} ${y2} ${x2} ${y2}`; const s = right ? 5 : -5; tip = `M${x2 + s} ${y2 - 4}L${x2} ${y2}L${x2 + s} ${y2 + 4}`; lx = right ? W - 4 : 4; ly = (y1 + y2) / 2;
      // Its words stand in the space between two rows, where they cover no box.
      const gaps = rows.slice(q.row, p.row).map((r) => { const b0 = at.get(r[0]!)!; return b0.y + b0.h + STEP / 2; }); if (gaps.length) ly = gaps.reduce((m, g) => (Math.abs(g - ly) < Math.abs(m - ly) ? g : m));
    }
    if (label) { const text = label.slice(0, 26), w = text.length * 5.7 + 12; labels.push({ x: Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, lx)), y: ly, w, text }); }
    return { d, tip, back: !down };
  });
  return {
    high, arrows, labels, says: links.map(([a, b, l]) => `${nodes[a]} to ${nodes[b]}${l ? `, ${l}` : ""}`).join(". ") || nodes.join(", "),
    boxes: [...at].map(([i, { x, y, w, h, row, lines }]) => ({ i, x, y, w, h, kind: row === 0 ? "first" : row === rows.length - 1 ? "last" : "middle", lines: lines.map((text, k) => ({ text, x: x + w / 2, y: y + h / 2 + SIZE * 0.35 + (k - (lines.length - 1) / 2) * 16 })) })),
  };
}
