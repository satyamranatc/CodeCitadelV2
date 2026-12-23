import type { CSSProperties, ReactNode } from "react";
import type { Cell, Step, Tone, View } from "@/lib/dsa/steps";
import { cx } from "../ui";

const TEAL = "border-[#0d9488] bg-[#ccfbf1] text-[#115e59] dark:bg-[#042f2e] dark:text-[#99f6e4]";
const BOX: Record<Tone, string> = { look: "border-gold-mark bg-gold-soft text-ink", hit: "border-brand bg-brand text-on-brand", done: TEAL, off: "border-line bg-sunken text-muted opacity-45", new: "border-brand bg-brand-soft text-brand-strong" };
const DOT: Record<Tone, string> = { look: "fill-gold-soft stroke-gold-mark", hit: "fill-brand stroke-brand", done: "fill-[#ccfbf1] stroke-[#0d9488] dark:fill-[#042f2e]", off: "fill-sunken stroke-line", new: "fill-brand-soft stroke-brand" };
const ROAD: Record<Tone, string> = { look: "stroke-gold-mark", hit: "stroke-brand", done: "stroke-[#0d9488]", off: "stroke-line", new: "stroke-brand" };
const MOVE = "transition-[transform,background-color,border-color,color,opacity,width] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]";
const Box = ({ c, className }: { c: Cell; className?: string }) => <span className={cx("num grid place-items-center rounded-lg border-2 font-semibold", MOVE, c.tone ? BOX[c.tone] : c.v ? "border-line-strong/40 bg-surface text-ink" : "border-dashed border-line-strong/60", className)}>{c.v}</span>;
const Label = ({ children }: { children: ReactNode }) => <p className="mb-2 text-center text-sm text-muted">{children}</p>;

/** Room for the tallest step, so the page below never jumps. */
export function roomFor(steps: Step[]): Room {
  const views = steps.flatMap((s) => s.views), most = (n: number[]) => Math.max(0, ...n);
  return { marks: most(views.map((v) => ("marks" in v && v.marks ? most(Object.values(v.marks).map((m) => m.split(", ").length)) : 0))), stack: most(views.map((v) => (v.kind === "stack" ? v.cells.length : 0))), net: most(views.map((v) => (v.kind === "net" ? v.height : 0))), wide: most(views.map((v) => (v.kind === "cells" ? v.cells.length : 0))) };
}
export interface Room { marks: number; stack: number; net: number; wide: number }

const Marks = ({ marks, n, lines }: { marks: Record<number, string> | undefined; n: number; lines: number }) => lines > 0 && (
  <div className="relative mt-0.5" style={{ height: `${lines * 1.15}rem` }}>{Object.entries(marks ?? {}).map(([i, m]) => <span key={i} className="absolute top-0 text-center text-xs leading-[1.15rem] font-semibold text-brand-strong sm:text-sm" style={{ width: `${100 / n}%`, left: `${(Number(i) * 100) / n}%` }}>{m.split(", ").map((x) => <span key={x} className="block whitespace-nowrap">{x}</span>)}</span>)}</div>
);

/** Boxes in a row. Each keeps its own id, so a swap is seen as two boxes changing places. */
function Cells({ v, room }: { v: Extract<View, { kind: "cells" }>; room: Room }) {
  const n = Math.max(v.cells.length, room.wide, 1), at = new Map(v.cells.map((c, i) => [c.id, i]));
  return (
    <div>{v.label && <Label>{v.label}</Label>}
      <div className="mx-auto" style={{ maxWidth: `${n * 3.6}rem` }}>
        <div className="relative h-13">
          {v.window && <span className="absolute inset-y-0 rounded-xl border-2 border-dashed border-brand-mid transition-[left,width] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]" style={{ width: `${((v.window[1] - v.window[0] + 1) * 100) / n}%`, left: `${(v.window[0] * 100) / n}%` }} />}
          {[...v.cells].sort((a, b) => a.id.localeCompare(b.id)).map((c) => <span key={c.id} className={cx("absolute inset-y-0 left-0 p-[4.5px]", MOVE)} style={{ width: `${100 / n}%`, transform: `translateX(${at.get(c.id)! * 100}%)` }}><Box c={c} className={cx("size-full", n > 8 ? "text-sm sm:text-base" : "text-base sm:text-lg")} /></span>)}
        </div>
        {!v.plain && <div className="grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{v.cells.map((_, i) => <span key={i} className="num text-center text-xs text-muted">{i}</span>)}</div>}
        {!v.plain && <Marks marks={v.marks} n={n} lines={room.marks} />}
      </div>
    </div>
  );
}
const Stack = ({ v, room }: { v: Extract<View, { kind: "stack" }>; room: Room }) => (
  <div><div className="mx-auto flex w-36 flex-col-reverse gap-1 rounded-b-xl border-2 border-t-0 border-line-strong/50 p-1.5" style={{ minHeight: `${Math.max(2, room.stack) * 2.5 + 0.75}rem` }}>{v.cells.map((c) => <Box key={c.id} c={c} className="h-9 shrink-0 animate-[drop_300ms_ease-out]" />)}</div><p className="mt-1.5 text-center text-sm text-muted">{v.label}</p></div>
);
function Chain({ v, room }: { v: Extract<View, { kind: "list" }>; room: Room }) {
  const n = v.cells.length;
  return (
    <div className="mx-auto" style={{ maxWidth: `${n * 6}rem` }}>
      <div className="flex">{v.cells.map((c, i) => { const way = v.arrows[i] === "next" ? "next" : v.arrows[i + 1] === "back" ? "back" : null; return (
        <span key={c.id} className="flex min-w-0 flex-1 items-center"><Box c={c} className="h-11 min-w-0 flex-[3] text-base sm:text-lg" /><svg viewBox="0 0 24 12" className={cx("h-3 min-w-0 flex-[2] stroke-current", MOVE, i === n - 1 && "invisible", way === "back" ? "-rotate-180 text-brand" : way ? "text-line-strong" : "opacity-0")} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18m-4-4 4 4-4 4" /></svg></span>); })}</div>
      <div className="[&>div]:w-full" style={{ marginLeft: `-${20 / n}%`, marginRight: `${20 / n}%` } as CSSProperties}><Marks marks={v.marks} n={n} lines={room.marks} /></div>
    </div>
  );
}
const Buckets = ({ v }: { v: Extract<View, { kind: "buckets" }> }) => (
  <ol className="mx-auto max-w-sm space-y-1.5">{v.buckets.map((b, i) => <li key={i} className={cx("flex min-h-11 items-center gap-2 rounded-xl border-2 px-2 transition-colors duration-300", v.on === i ? "border-gold-mark bg-gold-soft/50" : "border-line bg-sunken/60")}><span className="num w-6 shrink-0 text-center text-sm font-semibold text-muted">{i}</span>{b.map((c, j) => <span key={c.id} className="flex items-center gap-1.5">{j > 0 && <span className="h-0.5 w-2 bg-line-strong" />}<Box c={c} className="h-8 min-w-9 animate-[drop_300ms_ease-out] px-1" /></span>)}</li>)}</ol>
);
function Net({ v, room }: { v: Extract<View, { kind: "net" }>; room: Room }) {
  const by = new Map(v.knots.map((k) => [k.id, k])), r = v.knots.length > 12 ? 13 : 16;
  return (
    <svg viewBox={`0 0 340 ${Math.max(room.net, v.height)}`} className="mx-auto block w-full max-w-lg">
      {v.edges.map((e) => { const a = by.get(e.a)!, b = by.get(e.b)!; return <line key={`${e.a}-${e.b}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth={e.tone ? 3.5 : 2} className={cx("transition-colors duration-300", e.tone ? ROAD[e.tone] : "stroke-line-strong/60")} />; })}
      {v.edges.map((e) => { if (e.w === undefined) return null; const a = by.get(e.a)!, b = by.get(e.b)!, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; return <g key={`${e.a}${e.b}w`}><rect x={x - 9} y={y - 8} width="18" height="16" rx="5" className="fill-surface" /><text x={x} y={y + 4} textAnchor="middle" className="num fill-muted text-[11px] font-semibold">{e.w}</text></g>; })}
      {[...v.knots].sort((a, b) => a.id.localeCompare(b.id)).map((k) => <g key={k.id} className="transition-transform duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]" style={{ transform: `translate(${k.x}px, ${k.y}px)` }}><circle r={r} strokeWidth="2.5" className={cx("transition-colors duration-300", k.tone ? DOT[k.tone] : "fill-surface stroke-line-strong/70")} /><text y="4.5" textAnchor="middle" className={cx("num text-[13px] font-semibold", k.tone === "hit" ? "fill-on-brand" : "fill-ink")}>{k.v}</text>{k.note && <text y={r + 13} textAnchor="middle" className="num fill-brand-strong stroke-surface text-[11px] font-semibold [paint-order:stroke] [stroke-width:4px]">{k.note}</text>}</g>)}
    </svg>
  );
}
/** One step, drawn. What it shows is said in words beside it, so a screen reader skips the drawing. */
export const Picture = ({ step, room, className }: { step: Step; room: Room; className?: string }) => (
  <div aria-hidden className={cx("space-y-5", className)}>{step.views.map((v, i) => <div key={i}>{v.kind === "cells" ? <Cells v={v} room={room} /> : v.kind === "stack" ? <Stack v={v} room={room} /> : v.kind === "list" ? <Chain v={v} room={room} /> : v.kind === "buckets" ? <Buckets v={v} /> : <Net v={v} room={room} />}</div>)}</div>
);
