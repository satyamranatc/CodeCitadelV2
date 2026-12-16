import { rowsOfGraph } from "@/lib/courses";
import type { Graph } from "@/lib/notes-types";

const W = 360, GAP = 12, STEP = 46, SIZE = 12.5;
/** Words into lines that fit the box, with the last one cut short if there are too many. */
function fold(text: string, wide: number, max = 3) {
  const room = Math.max(6, Math.floor(wide / (SIZE * 0.56))), out: string[] = [""];
  for (const w of text.split(/\s+/)) { const line = out.at(-1)!; if (!line) out[out.length - 1] = w; else if (line.length + w.length < room) out[out.length - 1] = `${line} ${w}`; else out.push(w); }
  return out.length > max ? [...out.slice(0, max - 1), `${out[max - 1]!.slice(0, room - 1)}…`] : out.map((l) => (l.length > room ? `${l.slice(0, room - 1)}…` : l));
}
/** A diagram from a few typed lines. It runs from top to bottom and is as wide as a phone, so its words stay readable there. */
export function GraphArt({ nodes, links }: Graph) {
  const rows = rowsOfGraph({ nodes, links }), back = links.some(([a, b]) => rows.findIndex((r) => r.includes(b)) <= rows.findIndex((r) => r.includes(a))), side = back ? 34 : 4;
  const at = new Map<number, { x: number; y: number; w: number; h: number; row: number; lines: string[] }>(); let y = 6;
  rows.forEach((r, row) => {
    const n = r.length, w = Math.min(n === 1 ? 220 : 150, (W - side * 2 - GAP * (n - 1)) / n), all = r.map((i) => fold(nodes[i]!, w - 16)), h = 26 + Math.max(...all.map((l) => l.length)) * 16, left = (W - n * w - (n - 1) * GAP) / 2;
    r.forEach((i, k) => at.set(i, { x: left + k * (w + GAP), y, w, h, row, lines: all[k]! })); y += h + STEP;
  });
  const high = y - STEP + 8, labels: { x: number; y: number; text: string }[] = [];
  const paths = links.map(([a, b, label], i) => {
    const p = at.get(a)!, q = at.get(b)!, down = q.row > p.row, skip = q.row - p.row > 1;
    let d: string, lx: number, ly: number;
    if (down) {
      // Several arrows from one box leave from different places along its edge.
      const falls = ([x, z]: Graph["links"][number]) => at.get(z)!.row > at.get(x)!.row, mine = links.filter((l) => l[0] === a && falls(l)), k = mine.findIndex((l) => l === links[i]), x1 = p.x + (p.w * (k + 1)) / (mine.length + 1), into = links.filter((l) => l[1] === b && falls(l)), j = into.findIndex((l) => l === links[i]), x2 = q.x + (q.w * (j + 1)) / (into.length + 1), y1 = p.y + p.h, y2 = q.y - 3;
      d = `M${x1} ${y1}C${x1} ${y1 + (y2 - y1) * 0.5} ${x2} ${y2 - (y2 - y1) * 0.5} ${x2} ${y2}`; lx = (x1 + x2) / 2; ly = skip ? y1 + STEP / 2 : (y1 + y2) / 2;
      if (skip) lx = x1 + (x2 - x1) * 0.15;
    } else {
      const right = i % 2 === 0, x1 = right ? p.x + p.w : p.x, x2 = right ? q.x + q.w + 3 : q.x - 3, out = right ? W - 6 : 6, y1 = p.y + p.h / 2, y2 = q.y + q.h / 2;
      d = `M${x1} ${y1}C${out} ${y1} ${out} ${y2} ${x2} ${y2}`; lx = right ? W - 4 : 4; ly = (y1 + y2) / 2;
    }
    if (label) labels.push({ x: lx, y: ly, text: label.slice(0, 26) });
    return <path key={i} d={d} fill="none" className={down ? "stroke-brand" : "stroke-gold-mark"} strokeWidth={1.7} strokeDasharray={down ? undefined : "5 4"} markerEnd="url(#graph-to)" />;
  });
  return (
    <svg viewBox={`0 0 ${W} ${high}`} role="img" aria-label={links.map(([a, b, l]) => `${nodes[a]} to ${nodes[b]}${l ? `, ${l}` : ""}`).join(". ") || nodes.join(", ")} className="mx-auto block w-full max-w-[34rem]">
      <defs><marker id="graph-to" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 7 4 1 7" fill="none" stroke="context-stroke" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></marker></defs>
      {paths}
      {[...at].map(([i, b]) => <g key={i}><rect x={b.x} y={b.y} width={b.w} height={b.h} rx={12} className={b.row === 0 ? "fill-brand" : b.row === rows.length - 1 ? "fill-gold-soft stroke-gold-mark" : "fill-brand-soft stroke-brand-pale"} strokeWidth={1.2} />{b.lines.map((l, k) => <text key={k} x={b.x + b.w / 2} y={b.y + b.h / 2 + SIZE * 0.35 + (k - (b.lines.length - 1) / 2) * 16} textAnchor="middle" fontSize={SIZE} fontWeight={600} className={b.row === 0 ? "fill-on-brand" : "fill-ink"}>{l}</text>)}</g>)}
      {labels.map((l, i) => { const w = l.text.length * 5.7 + 12, x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, l.x)); return <g key={i}><rect x={x - w / 2} y={l.y - 9} width={w} height={18} rx={9} className="fill-surface" /><text x={x} y={l.y + 3.8} textAnchor="middle" fontSize={11} className="fill-muted">{l.text}</text></g>; })}
    </svg>
  );
}
