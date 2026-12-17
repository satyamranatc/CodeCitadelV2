import type { ReactNode } from "react";
import { Head, type Items, Svg, Txt } from "./art-kit";
import { cx } from "./ui";

/** The drawings made for the Java notes: memory, collections, threads and streams. */
const Go = ({ d, dash }: { d: string; dash?: boolean }) => <path d={d} fill="none" className="stroke-brand" strokeWidth={1.7} strokeDasharray={dash ? "4 4" : undefined} markerEnd="url(#to)" />;

/** Names on the left, objects on the right, and an arrow for every reference. `to` is a place in `heap`, or the value itself. */
function Heap({ stack, heap, left = "Stack: names", right = "Heap: objects" }: { stack: [string, number | string][]; heap: [string, ...string[]][]; left?: string; right?: string }) {
  let y = 34; const at: { top: number; h: number }[] = [];
  for (const b of heap) { const h = 26 + (b.length - 1) * 17 + (b.length > 1 ? 6 : 4); at.push({ top: y, h }); y += h + 12; }
  const row = Math.max(40, Math.min(58, (y - 34) / stack.length)), h = Math.max(y, 34 + stack.length * row) + 2;
  return <Svg h={h} label={stack.map(([n, t]) => `${n} ${typeof t === "number" ? `points to ${heap[t]!.join(" ")}` : `holds ${t}`}`).join(". ")}><Head />
    <Txt x={6} y={18} bold size={12} className="fill-brand-strong">{left}</Txt><Txt x={186} y={18} bold size={12} className="fill-gold">{right}</Txt>
    {heap.map((b, i) => <g key={i}><rect x={186} y={at[i]!.top} width={168} height={at[i]!.h} rx={10} className="fill-gold-soft stroke-gold-mark" strokeWidth={1.1} /><Txt x={198} y={at[i]!.top + 19} bold size={12.5}>{b[0]}</Txt>{b.slice(1).map((l, j) => <Txt key={j} x={198} y={at[i]!.top + 37 + j * 17} size={11.5} className="fill-muted">{l}</Txt>)}</g>)}
    {stack.map(([n, t], i) => { const top = 34 + i * row, mid = top + 15; return <g key={n}><rect x={6} y={top} width={114} height={30} rx={8} className="fill-brand-soft stroke-brand" strokeWidth={1.1} /><Txt x={16} y={top + 19.5} bold size={12.5}>{n}</Txt>{typeof t === "number" ? (() => { const peers = stack.flatMap(([, x], k) => (x === t ? [k] : [])), to = at[t]!.top + (at[t]!.h * (peers.indexOf(i) + 1)) / (peers.length + 1); return <><circle cx={110} cy={mid} r={3.5} className="fill-brand" /><Go d={`M114 ${mid}C152 ${mid} 146 ${to} 182 ${to}`} /></>; })() : <text x={112} y={top + 19.5} fontSize={12.5} textAnchor="end" className="fill-brand-strong">{t}</text>}</g>; })}
  </Svg>;
}

/** A HashMap from the inside: numbered buckets, and what waits in each. */
function Buckets({ size, items }: Items<[key: string, bucket: number][]> & { size: number }) {
  const H = 34, rows = Array.from({ length: size }, (_, i) => items.filter(([, b]) => b === i));
  return <Svg h={26 + size * H} label={rows.map((r, i) => `Bucket ${i}: ${r.map(([k]) => k).join(", ") || "empty"}`).join(". ")}><Head />
    <Txt x={6} y={15} bold size={12} className="fill-muted">bucket</Txt>
    {rows.map((r, i) => { const y = 24 + i * H; return <g key={i}><rect x={6} y={y} width={44} height={28} rx={7} className={r.length ? "fill-brand" : "fill-sunken"} /><Txt x={28} y={y + 19} middle bold size={13} className={r.length ? "fill-on-brand" : "fill-muted"}>{i}</Txt>{r.map(([k], j) => { const x = 74 + j * 96; return <g key={k}><Go d={`M${j ? x - 20 : 51} ${y + 14}H${x - 3}`} /><rect x={x} y={y} width={76} height={28} rx={8} className={r.length > 1 ? "fill-gold-soft stroke-gold-mark" : "fill-brand-soft stroke-brand"} strokeWidth={1.1} /><Txt x={x + 38} y={y + 18.5} middle size={12}>{k}</Txt></g>; })}{!r.length && <Txt x={62} y={y + 18.5} size={12} className="fill-muted">empty</Txt>}</g>; })}
  </Svg>;
}

/** Boxes in a row with their index, such as an array. `-` is free room. `hot` is coloured. */
const Cells = ({ items }: Items<{ name: string; cells: string[]; hot?: number[]; note?: string }[]>) => <ul className="mx-auto max-w-xl space-y-6">{items.map((r, n) => <li key={n}><p className="mb-2 text-base font-semibold">{r.name}</p><ol className="flex gap-1.5">{r.cells.map((c, i) => <li key={i} className="min-w-0 max-w-20 flex-1 text-center"><span className={cx("grid h-11 place-items-center overflow-hidden rounded-lg text-sm sm:text-base", c === "-" ? "border border-dashed border-line-strong" : r.hot?.includes(i) ? "bg-gold-soft font-semibold text-gold" : "bg-brand-soft")}>{c === "-" ? <span className="sr-only">free</span> : c}</span><span className="num mt-1 block text-sm text-muted">{i}</span></li>)}</ol>{r.note && <p className="mt-1.5 text-base text-muted">{r.note}</p>}</li>)}</ul>;

/** Objects that each know the next one, and perhaps the one before. */
function Chain({ nodes, both }: { nodes: string[]; both?: boolean }) {
  const n = nodes.length, w = Math.min(72, 352 / n - 22), step = (352 - w) / Math.max(1, n - 1);
  return <Svg h={64} label={nodes.join(" then ")}><Head />{nodes.map((t, i) => <g key={i}><rect x={4 + i * step} y={14} width={w} height={36} rx={10} className={i === 0 ? "fill-brand" : "fill-brand-soft stroke-brand"} strokeWidth={1.1} /><Txt x={4 + i * step + w / 2} y={37} middle bold size={12.5} className={i === 0 ? "fill-on-brand" : "fill-ink"}>{t}</Txt>{i > 0 && <><Go d={`M${4 + (i - 1) * step + w + 2} ${both ? 26 : 32}H${4 + i * step - 2}`} />{both && <Go d={`M${4 + i * step - 2} 39H${4 + (i - 1) * step + w + 2}`} dash />}</>}</g>)}</Svg>;
}

const LANE = { run: ["fill-brand", "fill-on-brand"], wait: ["fill-gold-soft", "fill-gold"], stop: ["fill-danger-soft", "fill-danger"], soft: ["fill-brand-soft", "fill-brand-strong"] } as const;
/** Who does what, and when. Times go from 0 to 100. */
function Lanes({ lanes, time = "time" }: { lanes: { name: string; parts: [from: number, to: number, text: string, kind?: keyof typeof LANE][] }[]; time?: string }) {
  const X = (n: number) => 4 + n * 3.5, H = 56, h = lanes.length * H + 26;
  return <Svg h={h} label={lanes.map((l) => `${l.name}: ${l.parts.map((p) => p[2]).join(", then ")}`).join(". ")}><Head />
    {lanes.map((l, i) => { const y = i * H; return <g key={l.name}><Txt x={4} y={y + 14} bold size={12}>{l.name}</Txt><rect x={4} y={y + 20} width={350} height={26} rx={7} className="fill-sunken" />{l.parts.map(([a, b, t, k = "run"], j) => <g key={j}><rect x={X(a)} y={y + 20} width={(b - a) * 3.5 - 1.5} height={26} rx={7} className={LANE[k][0]} /><Txt x={(X(a) + X(b)) / 2} y={y + 37.5} middle size={11.5} className={LANE[k][1]}>{t}</Txt></g>)}</g>; })}
    <Go d={`M4 ${h - 14}H352`} /><rect x={180 - time.length * 3 - 8} y={h - 23} width={time.length * 6 + 16} height={18} className="fill-surface" /><Txt x={180} y={h - 10} middle size={11.5} className="fill-muted">{time}</Txt>
  </Svg>;
}

/** Things moving through a stream. An x in front means it stops here. */
const Pipe = ({ items }: Items<{ step: string; say?: string; things: string[] }[]>) => <ol className="mx-auto max-w-xl">{items.map((s, i) => <li key={i} className="relative pb-5 pl-8 last:pb-0">{i < items.length - 1 && <span aria-hidden className="absolute top-5 bottom-0 left-[7px] w-0.5 bg-brand-pale" />}<span aria-hidden className={cx("absolute top-1.5 left-0 size-4 rounded-full", i === items.length - 1 ? "bg-gold-mark" : "bg-brand")} /><p className="text-base"><code className="font-mono text-[0.9em] font-semibold text-brand-strong">{s.step}</code>{s.say && <span className="text-muted">{` ${s.say}`}</span>}</p><ul className="mt-2 flex flex-wrap gap-2">{s.things.map((t, j) => { const out = t.startsWith("x "); return <li key={j} className={cx("rounded-lg px-3 py-1.5 text-base", out ? "border border-dashed border-line-strong text-muted line-through decoration-danger/60" : i === items.length - 1 ? "bg-gold-soft font-medium text-gold" : "bg-brand-soft")}>{out ? t.slice(2) : t}</li>; })}</ul></li>)}</ol>;

/** A tree where every box has at most two below it, written row by row. `path` is coloured. */
function Binary({ nodes, path = [], numbers }: { nodes: (string | null)[]; path?: number[]; /** Shows each one's place in the array. */ numbers?: boolean }) {
  const deep = (i: number) => Math.floor(Math.log2(i + 1)), rows = deep(nodes.length - 1) + 1, at = (i: number) => { const d = deep(i), k = i + 1 - 2 ** d; return [(360 / 2 ** d) * (k + 0.5), 24 + d * 58] as const; };
  return <Svg h={rows * 58 + (numbers ? 8 : -8)} label={`A tree: ${nodes.filter(Boolean).join(", ")}.`}>
    {nodes.map((n, i) => { if (!n || !i) return null; const [x, y] = at(i), [a, b] = at((i - 1) >> 1), on = path.includes(i); return <path key={i} d={`M${a} ${b}L${x} ${y}`} className={on ? "stroke-brand" : "stroke-line-strong"} strokeWidth={on ? 2.4 : 1.4} />; })}
    {nodes.map((n, i) => { if (!n) return null; const [x, y] = at(i), on = path.includes(i), w = Math.max(38, n.length * 7.5 + 14); return <g key={i}><rect x={x - w / 2} y={y - 16} width={w} height={32} rx={10} className={on ? "fill-brand" : "fill-brand-soft stroke-brand-pale"} strokeWidth={1.2} /><Txt x={x} y={y + 4.5} middle bold size={12.5} className={on ? "fill-on-brand" : "fill-ink"}>{n}</Txt>{numbers && <Txt x={x} y={y + 29} middle size={10.5} className="fill-muted">{i}</Txt>}</g>; })}
  </Svg>;
}

export const JAVA_ART = { heap: Heap, buckets: Buckets, cells: Cells, chain: Chain, lanes: Lanes, pipe: Pipe, binary: Binary } as unknown as Record<string, (p: object) => ReactNode>;
