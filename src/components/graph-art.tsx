import { planOfGraph, SIZE, W } from "@/lib/graph-plan";
import type { Graph } from "@/lib/notes-types";

const BOX = { first: "fill-brand", middle: "fill-brand-soft stroke-brand-pale", last: "fill-gold-soft stroke-gold-mark" };
/** A diagram from a few typed lines. */
export function GraphArt({ nodes, links }: Graph) {
  const g = planOfGraph({ nodes, links });
  return (
    <svg viewBox={`0 0 ${W} ${g.high}`} role="img" aria-label={g.says} className="mx-auto block w-full max-w-[34rem]">
      {g.arrows.map((a, i) => <g key={i} fill="none" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" className={a.back ? "stroke-gold-mark" : "stroke-brand"}><path d={a.d} strokeDasharray={a.back ? "5 4" : undefined} /><path d={a.tip} /></g>)}
      {g.boxes.map((b, i) => <g key={i}><rect x={b.x} y={b.y} width={b.w} height={b.h} rx={12} className={BOX[b.kind]} strokeWidth={1.2} />{b.lines.map((l, k) => <text key={k} x={l.x} y={l.y} textAnchor="middle" fontSize={SIZE} fontWeight={600} className={b.kind === "first" ? "fill-on-brand" : "fill-ink"}>{l.text}</text>)}</g>)}
      {g.labels.map((l, i) => <g key={i}><rect x={l.x - l.w / 2} y={l.y - 9} width={l.w} height={18} rx={9} className="fill-surface" /><text x={l.x} y={l.y + 3.8} textAnchor="middle" fontSize={11} className="fill-muted">{l.text}</text></g>)}
    </svg>
  );
}
