import { branchOf, empty, headId, layout, type, type Repo } from "@/lib/path/git";
import { Svg } from "./art-kit";
import { cx } from "./ui";

const after = (lines: string[]) => lines.reduce<Repo>((r, l) => type(r, l).repo, empty());
/** The history after these commands, drawn the way the Git course draws it. `lost: false` leaves out what no branch reaches any more. */
export function GitArt({ shots }: { shots: { name?: string; do: string[]; lost?: boolean }[] }) {
  return <div className={cx("grid gap-5", shots.length > 1 && "sm:grid-cols-2")}>{shots.map((s, n) => <div key={n}>{s.name && <p className="mb-1 text-center font-semibold">{s.name}</p>}<One r={after(s.do)} lost={s.lost !== false} /></div>)}</div>;
}
function One({ r, lost }: { r: Repo; lost: boolean }) {
  const { list: all, rows } = layout(r), list = all.filter((c) => lost || c.alive), gap = Math.min(86, 290 / Math.max(1, list.length - 1)), on = branchOf(r), here = headId(r), place = new Map(list.map((c, i) => [c.id, { x: list.length === 1 ? 180 : 35 + (290 - gap * (list.length - 1)) / 2 + i * gap, row: c.y }]));
  const tags = [...Object.entries(r.branches).map(([n, id]) => ({ n, id, kind: n === on ? "here" : "branch" })), ...Object.entries(r.seen).map(([n, id]) => ({ n: `origin/${n}`, id, kind: "far" })), ...Object.entries(r.tags).map(([n, id]) => ({ n, id, kind: "tag" })), ...(!on && here ? [{ n: "HEAD", id: here, kind: "here" }] : [])];
  const high = new Map<string, number>(), placed = tags.flatMap((t) => { if (!place.has(t.id)) return []; const l = high.get(t.id) ?? 0; high.set(t.id, l + 1); return [{ ...t, l }]; }), top = 44 + Math.max(0, ...placed.map((t) => (place.get(t.id)!.row ? 0 : t.l))) * 21, Y = (row: number) => top + row * 72;
  return <Svg h={Y(Math.max(0, rows - 1)) + 40} label={`History: ${list.map((c) => c.msg).join(", ")}. ${tags.map((t) => `${t.n} is at “${r.commits[t.id]!.msg}”`).join(", ")}.`}>
    {list.flatMap((c) => c.parents.filter((p) => place.has(p)).map((p) => { const a = place.get(p)!, b = place.get(c.id)!, y1 = Y(a.row), y2 = Y(b.row); return <path key={p + c.id} d={y1 === y2 ? `M${a.x} ${y1}H${b.x}` : y2 > y1 ? `M${a.x} ${y1}C${a.x + 26} ${y2} ${a.x + 18} ${y2} ${b.x} ${y2}` : `M${a.x} ${y1}C${b.x - 18} ${y1} ${b.x - 26} ${y2} ${b.x} ${y2}`} fill="none" strokeWidth={3} strokeDasharray={c.alive ? undefined : "4 5"} className={c.alive ? "stroke-brand-mid" : "stroke-line-strong"} />; }))}
    {list.map((c) => { const { x, row } = place.get(c.id)!, y = Y(row), room = Math.floor(gap / 5.4), word = c.msg.length > room ? `${c.msg.slice(0, room - 1)}…` : c.msg; return <g key={c.id} opacity={c.alive ? 1 : 0.5}>{c.id === here && <circle cx={x} cy={y} r={17} className="fill-brand-pale" />}<circle cx={x} cy={y} r={10.5} strokeWidth={3} className={c.id === here ? "fill-brand stroke-brand" : "fill-surface stroke-brand-mid"} /><text x={x} y={y + 30} fontSize={11} textAnchor="middle" className="fill-muted">{word}</text></g>; })}
    {placed.map((t) => { const { x, row } = place.get(t.id)!, w = t.n.length * 6.6 + 16, cx0 = Math.min(360 - w / 2, Math.max(w / 2, x)), y = Y(row) - 28 - t.l * 21; return <g key={t.kind + t.n}><rect x={cx0 - w / 2} y={y - 9} width={w} height={18} rx={9} className={{ here: "fill-brand", tag: "fill-gold-mark", far: "fill-surface stroke-line-strong", branch: "fill-brand-pale" }[t.kind]} /><text x={cx0} y={y + 4} fontSize={11} fontWeight={600} textAnchor="middle" className={{ here: "fill-on-brand", tag: "fill-[#2b1a00]", far: "fill-muted", branch: "fill-brand-strong" }[t.kind]}>{t.n}</text></g>; })}
  </Svg>;
}
