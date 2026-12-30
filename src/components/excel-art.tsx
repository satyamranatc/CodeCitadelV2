import type { ReactNode } from "react";
import type { Shot as ShotData } from "@/lib/notes-types";
import { Down, type Items, Svg, Txt } from "./art-kit";
import { cx } from "./ui";

/** Pictures for the Excel notes. `shot` is a real screenshot. The other two are drawings, and look like drawings. */
function Shot({ src, w, h, alt, marks = [] }: ShotData) {
  return <div>
    {/* Wide pictures keep a size you can read on a phone, and move sideways. */}
    <div tabIndex={0} className="overflow-x-auto rounded-2xl"><div className="relative" style={{ minWidth: Math.round(Math.min(w * 0.62, 760)) }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small webp, already cut to size */}
      <img src={src} alt={alt} width={w} height={h} loading="lazy" className="block h-auto w-full rounded-2xl border border-line bg-white" />
      {marks.map(([x, y], i) => <span key={i} aria-hidden className="num absolute grid size-6.5 -translate-1/2 place-items-center rounded-full border-2 border-white bg-[#c2410c] text-sm leading-none font-bold text-white shadow-[0_2px_8px_rgb(15_23_42/0.45)] sm:size-7.5 sm:text-base" style={{ left: `${x}%`, top: `${y}%` }}>{i + 1}</span>)}
    </div></div>
    {w > 560 && <p className="px-2 pt-3 text-sm text-muted sm:hidden">Pull the picture to the side to see all of it.</p>}
    {marks.length > 0 && <ol className="space-y-2 px-2 pt-4 pb-2 text-base">{marks.map(([, , t], i) => <li key={i} className="flex items-start gap-3"><span aria-hidden className="num mt-px grid size-6 shrink-0 place-items-center rounded-full bg-[#c2410c] text-sm leading-none font-bold text-white">{i + 1}</span><span>{t}</span></li>)}</ol>}
  </div>;
}

interface Drawn { /** What the formula bar would say. */ bar?: string; name?: string; rows: string[][]; from?: string; top?: number; on?: string[]; soft?: string[]; gold?: string[]; head?: boolean }
const LETTER = (n: number) => String.fromCharCode(65 + n), isNumber = (s: string) => /^[₹-]?[\d.,]+%?$/.test(s);
/** "B2:C3" or "B2" as every cell in it. */
const cellsOf = (l: string[] = []) => new Set(l.flatMap((r) => { const [a = "", b = a] = r.split(":"), at = (s: string) => [s.charCodeAt(0), Number(s.slice(1))] as const, [c1, r1] = at(a), [c2, r2] = at(b); return Array.from({ length: (c2 - c1 + 1) * (r2 - r1 + 1) }, (_, i) => String.fromCharCode(c1 + (i % (c2 - c1 + 1))) + (r1 + Math.floor(i / (c2 - c1 + 1)))); }));
function OneSheet({ bar, name, rows, from = "A", top = 1, on, soft, gold, head = true }: Drawn) {
  const first = from.charCodeAt(0) - 65, hot = cellsOf(on), pale = cellsOf(soft), warm = cellsOf(gold), wide = Math.max(...rows.map((r) => r.length));
  return <div className="mx-auto w-fit max-w-full">
    {name && <p className="mb-2 font-semibold">{name}</p>}
    {bar && <p className="mb-2 w-fit max-w-full rounded-lg bg-sunken px-3 py-1.5 font-mono text-[0.9375rem] [overflow-wrap:anywhere]"><span className="mr-2 text-muted italic">fx</span>{bar}</p>}
    <div className="overflow-x-auto"><table className="border-collapse text-base"><thead><tr><td className="border border-line bg-sunken" />{Array.from({ length: wide }, (_, i) => <th key={i} scope="col" className="min-w-14 border border-line bg-sunken px-3 py-0.5 text-center text-sm font-medium text-muted">{LETTER(first + i)}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}><th scope="row" className="border border-line bg-sunken px-2.5 text-sm font-medium text-muted">{top + i}</th>{Array.from({ length: wide }, (_, j) => { const c = r[j] ?? "", at = LETTER(first + j) + (top + i); return <td key={j} className={cx("border border-line px-3 py-1.5 whitespace-nowrap", head && top === 1 && i === 0 && "font-semibold", isNumber(c) && "num text-right", hot.has(at) ? "bg-brand font-semibold text-on-brand" : warm.has(at) ? "bg-gold-soft font-medium text-gold" : pale.has(at) && "bg-brand-soft")}>{c}</td>; })}</tr>)}</tbody></table></div>
  </div>;
}
/** One small sheet, or several with an arrow between them. */
const Cells = ({ items, arrows = [], ...one }: Partial<Items<Drawn[]>> & { arrows?: string[] } & Partial<Drawn>) => items ? <div className="flex flex-col items-center gap-2">{items.map((s, i) => <div key={i} className="max-w-full">{i > 0 && <Down text={arrows[i - 1]} />}<OneSheet {...s} /></div>)}</div> : <OneSheet {...(one as Drawn)} />;

const Axis = () => <path d="M18 8v74h92" fill="none" className="stroke-line-strong" strokeWidth={2} strokeLinecap="round" />;
const LOOK: Record<string, ReactNode> = {
  column: <><Axis />{[[26, 34], [48, 52], [70, 24], [92, 62]].map(([x, h]) => <rect key={x} x={x} y={81 - h!} width={14} height={h} rx={2.5} className="fill-brand" />)}</>,
  bar: <><Axis />{[[14, 80], [32, 58], [50, 40], [68, 22]].map(([y, w]) => <rect key={y} x={19} y={y! - 1} width={w} height={11} rx={2.5} className="fill-brand" />)}</>,
  line: <><Axis /><path d="M24 64 42 48 60 54 80 28 104 18" fill="none" className="stroke-brand" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" /></>,
  pie: <><circle cx={62} cy={46} r={36} className="fill-brand-pale" /><path d="M62 46V10a36 36 0 1 1-31 54z" className="fill-brand" /></>,
  scatter: <><Axis />{[[28, 70], [38, 58], [46, 64], [56, 48], [66, 50], [74, 36], [86, 32], [98, 18]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={4.5} className="fill-brand" />)}</>,
  histogram: <><Axis />{[10, 26, 52, 64, 40, 18].map((h, i) => <rect key={i} x={21 + i * 14} y={81 - h} width={13} height={h} className="fill-brand" />)}</>,
};
/** Which chart answers which question. */
const Picks = ({ items }: Items<[kind: string, question: string, name: string][]>) => <ul className="mx-auto grid grid-cols-1 max-w-3xl gap-x-6 gap-y-7 min-[480px]:grid-cols-2 sm:grid-cols-3">{items.map(([k, q, n]) => <li key={q} className="text-center"><svg aria-hidden viewBox="0 0 124 92" className="mx-auto w-32">{LOOK[k] ?? (() => { throw new Error(`no chart called ${k}`); })()}</svg><p className="mt-2 font-semibold">{n}</p><p className="text-base text-muted">{q}</p></li>)}</ul>;

/** A long list on the left, and the small answer a PivotTable or SUMIFS makes of it on the right. */
const Piles = ({ items, unit = "₹" }: Items<[name: string, total: string, parts: string[]][]> & { unit?: string }) => { const n = items.length, w = 352 / n; return <Svg h={206} label={items.map(([a, t, p]) => `${a}: ${p.join(" + ")} = ${t}`).join(". ")}>{items.map(([a, t, p], i) => { const x = 4 + i * w; return <g key={a}><Txt x={x + w / 2} y={16} middle bold size={13}>{a}</Txt>{p.map((v, j) => <g key={j}><rect x={x + 14} y={28 + j * 26} width={w - 28} height={21} rx={5} className="fill-brand-soft stroke-brand-pale" /><Txt x={x + w / 2} y={43 + j * 26} middle size={12}>{v}</Txt></g>)}<path d={`M${x + 14} 168h${w - 28}`} className="stroke-brand" strokeWidth={2} /><Txt x={x + w / 2} y={190} middle bold size={14} className="fill-brand-strong">{`${unit}${t}`}</Txt></g>; })}</Svg>; };

export const EXCEL_ART = { shot: Shot, cellgrid: Cells, picks: Picks, piles: Piles } as unknown as Record<string, (p: object) => ReactNode>;
