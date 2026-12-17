import type { ReactNode } from "react";
import { type Filter, money, passes, SALES } from "@/lib/dax-shop";
import { Down, Head, Svg, Txt } from "./art-kit";
import { cx } from "./ui";

/** The drawings made for the DAX notes: which rows are left, what a visual shows, and how CALCULATE changes the filters. */
const Funnel = () => <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0"><path d="M2 3h12L9.5 8.5V13l-3-1.5v-3z" fill="currentColor" /></svg>;
const CHIP = { on: "bg-brand text-on-brand", add: "bg-gold-mark text-[#1c1300]", off: "border border-dashed border-line-strong text-muted line-through" };
const Chip = ({ f: [c, v], kind = "on" }: { f: Filter; kind?: keyof typeof CHIP }) => <li className={cx("flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium sm:text-base", CHIP[kind])}><Funnel /><span>{kind === "off" && <span className="sr-only">removed: </span>}{c} {v.startsWith(">=") ? v.replace(">=", "≥ ") : <>= {v}</>}</span></li>;
const None = ({ children }: { children: string }) => <li className="rounded-full border border-dashed border-line-strong px-3 py-1 text-sm text-muted sm:text-base">{children}</li>;

/** The sales table with the rows that a filter leaves over. It adds them up by itself, so the picture can't be wrong. */
function Rows({ filters = [], off = [], show = ["Product", "City"], say }: { filters?: Filter[]; off?: Filter[]; show?: (keyof (typeof SALES)[number])[]; say?: string }) {
  const left = SALES.filter((o) => passes(o, filters)), sum = left.reduce((n, o) => n + o.Amount, 0);
  return <div className="mx-auto max-w-xl"><ul className="flex flex-wrap gap-2">{filters.map((f) => <Chip key={f[0]} f={f} />)}{off.map((f) => <Chip key={f[0]} f={f} kind="off" />)}{!filters.length && !off.length && <None>no filter at all</None>}</ul>
    <table className="mt-4 w-full text-sm sm:text-base"><thead><tr className="border-b border-line-strong text-left text-muted"><th scope="col" className="py-1.5 pr-2 pl-2 font-medium">Date</th>{show.map((c) => <th key={c} scope="col" className="px-2 py-1.5 font-medium">{c}</th>)}<th scope="col" className="py-1.5 pr-3 pl-2 text-right font-medium">Amount</th></tr></thead>
      <tbody>{SALES.map((o) => { const on = left.includes(o); return <tr key={o.id} className={on ? "bg-brand-soft" : "text-muted/55"}><td className={cx("py-1 pr-2 pl-2 whitespace-nowrap", on && "rounded-l-md")}>{o.date}{!on && <span className="sr-only"> (filtered out)</span>}</td>{show.map((c) => <td key={c} className="px-2 py-1">{o[c]}</td>)}<td className={cx("num py-1 pr-3 pl-2 text-right", on && "rounded-r-md font-semibold")}>{money(o.Amount)}</td></tr>; })}</tbody></table>
    <p className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl bg-gold-soft px-4 py-3"><span className="text-base text-muted">{say ?? `${left.length} of 12 rows are left`}</span><span className="num text-lg"><span className="max-sm:hidden">{left.length > 1 && left.length < 6 ? `${left.map((o) => money(o.Amount)).join(" + ")} = ` : ""}</span><strong className="text-xl font-semibold text-gold">{money(sum)}</strong></span></p></div>;
}

/** A table the way Power BI shows it: slicers on top, a total row below. `hot` are the cells to look at, as [row, column]. */
function Matrix({ title, slicer = [], head, rows, total, hot = [] }: { title?: string; slicer?: Filter[]; head: string[]; rows: string[][]; total?: string[]; hot?: [number, number][] }) {
  const is = (r: number, c: number) => hot.some(([a, b]) => a === r && b === c), cell = (t: string, r: number, c: number) => <td key={c} className={cx("px-3 py-2 first:pl-4 last:pr-4", c && "num text-right", is(r, c) && "bg-gold-soft font-semibold text-gold", t === "" && "text-muted")}>{t || <><span aria-hidden>·</span><span className="sr-only">blank</span></>}</td>;
  return <div className="mx-auto w-fit max-w-full min-w-[min(100%,24rem)]">{slicer.length > 0 && <ul className="mb-3 flex flex-wrap gap-2">{slicer.map((f) => <Chip key={f[0]} f={f} />)}</ul>}
    <div className="overflow-hidden rounded-xl border border-line-strong bg-surface shadow-sm">{title && <p className="border-b border-line px-4 py-2.5 text-base font-semibold">{title}</p>}<div tabIndex={0} className="overflow-x-auto"><table className="w-full text-sm sm:text-base"><thead><tr className="border-b-2 border-brand">{head.map((h, i) => <th key={i} scope="col" className={cx("px-3 py-2 align-bottom font-semibold first:pl-4 last:pr-4", i ? "text-right" : "text-left")}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className="border-line not-first:border-t">{r.map((t, j) => cell(t, i, j))}</tr>)}</tbody>{total && <tfoot><tr className="border-t-2 border-line-strong font-semibold">{total.map((t, j) => cell(t, rows.length, j))}</tr></tfoot>}</table></div></div></div>;
}

const Box = ({ name, children }: { name: string; children: ReactNode }) => <div className="rounded-2xl border border-line bg-surface p-4"><p className="mb-2.5 text-base text-muted">{name}</p><ul className="flex flex-wrap gap-2">{children}</ul></div>;
/** What CALCULATE does to the filters: those it finds, what it changes, and those it works with. */
function Calc({ from, change, to, result }: { from: Filter[]; change: ["add" | "off" | "swap", string][]; to: [...Filter, isNew?: boolean][]; result: string }) {
  return <div className="mx-auto max-w-md"><Box name="Filters that come from the visual">{from.length ? from.map((f) => <Chip key={f[0]} f={f} />) : <None>none</None>}</Box><Down />
    <div className="rounded-2xl bg-brand p-4 text-on-brand"><p className="font-mono text-base font-semibold">CALCULATE</p><ul className="mt-2 space-y-1.5">{change.map(([k, t]) => <li key={t} className="flex gap-2 text-base"><span aria-hidden className="font-mono font-semibold">{k === "add" ? "+" : k === "off" ? "−" : "⇄"}</span><span><span className="font-semibold">{k === "add" ? "adds" : k === "off" ? "removes" : "replaces"}</span> {t}</span></li>)}</ul></div><Down />
    <Box name="Filters the sum really sees">{to.length ? to.map(([c, v, isNew]) => <Chip key={c} f={[c, v]} kind={isNew ? "add" : "on"} />) : <None>none, so all 12 rows</None>}</Box><Down /><p className="rounded-2xl bg-gold-soft p-4 text-center text-2xl font-semibold text-gold">{result}</p></div>;
}

const DIMS = [["Dates", "Date", "Month", "Year"], ["Products", "ProductID", "Product", "Category"], ["Shops", "ShopID", "Shop", "City"]];
/** The model: three small tables on top, the sales below. Filters run downhill. */
function Star({ hot, fact = ["Date", "ProductID", "ShopID", "Qty", "Amount"] }: { hot?: string; fact?: string[] }) {
  return <Svg h={258} label={`Three tables above, Dates, Products and Shops, each with one line to Sales below. One row above has many rows below.${hot ? ` A filter on ${hot} flows down to Sales.` : ""}`}><Head />
    {DIMS.map(([name = "", ...cols], i) => { const x = 4 + i * 121, on = hot === name, mid = x + 55; return <g key={name}><rect x={x} y={2} width={110} height={92} rx={10} className="fill-surface stroke-line-strong" strokeWidth={1} /><path d={`M${x} 30V12a10 10 0 0 1 10-10h90a10 10 0 0 1 10 10v18z`} className={on ? "fill-gold-mark" : "fill-brand-soft"} /><Txt x={mid} y={21} middle bold size={12.5} className={on ? "fill-[#1c1300]" : "fill-brand-strong"}>{name}</Txt>{cols.map((c, j) => <Txt key={c} x={x + 12} y={48 + j * 17} size={11.5} bold={!j} className={j ? "fill-muted" : "fill-ink"}>{c}</Txt>)}
      <path d={`M${mid} 96V158`} fill="none" className={on ? "stroke-gold-mark" : "stroke-brand"} strokeWidth={on ? 4 : 1.7} markerEnd={on ? undefined : "url(#to)"} />{on && <path d={`M${mid - 8} 151h16l-8 10z`} className="fill-gold-mark" />}<Txt x={mid + 9} y={110} bold size={12.5} className="fill-brand-strong">1</Txt><Txt x={mid + 9} y={156} bold size={15} className="fill-brand-strong">*</Txt></g>; })}
    <rect x={4} y={163} width={352} height={92} rx={10} className={hot ? "fill-gold-soft stroke-gold-mark" : "fill-surface stroke-line-strong"} strokeWidth={1.1} /><path d="M4 191V173a10 10 0 0 1 10-10h332a10 10 0 0 1 10 10v18z" className="fill-brand" /><Txt x={180} y={182} middle bold size={12.5} className="fill-on-brand">Sales</Txt>
    {fact.map((c, i) => <Txt key={c} x={20 + (i % 3) * 116} y={214 + Math.floor(i / 3) * 24} size={12} bold={i < 3}>{c}</Txt>)}
  </Svg>;
}

/** Six months of the shop, and which of them a time function looks at. `at` is the month you are in. */
const SIX = ["Jan 25", "Feb 25", "Mar 25", "Jan 26", "Feb 26", "Mar 26"], SUMS = [500, 500, 600, 700, 800, 900];
const Months = ({ rows }: { rows: { name: string; on: number[]; at: number; say?: string }[] }) => <ul className="mx-auto max-w-xl space-y-6">{rows.map((r) => <li key={r.name}><p className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3"><code className="font-mono text-[0.9em] font-semibold text-brand-strong">{r.name}</code><span className="num text-base">{r.say ?? `= ${money(r.on.reduce((n, i) => n + SUMS[i]!, 0))}`}</span></p><ol className="flex gap-1.5">{SIX.map((m, i) => <li key={m} className={cx("min-w-0 flex-1 text-center", i === 3 && "ml-3 sm:ml-5")}><span className={cx("num grid h-11 place-items-center rounded-lg text-sm sm:text-base", r.on.includes(i) ? "bg-gold-soft font-semibold text-gold" : "bg-sunken text-muted", r.at === i && "ring-2 ring-brand")}>{SUMS[i]}</span><span className={cx("mt-1 block text-xs sm:text-sm", r.at === i ? "font-semibold text-brand-strong" : "text-muted")}>{m}{r.at === i && <span className="sr-only"> (you are here)</span>}</span></li>)}</ol></li>)}</ul>;

/** Bars for each month and a line above them. */
function Combo({ labels, bars, line, names }: { labels: string[]; bars: number[]; line: number[]; names: [string, string] }) {
  const top = Math.max(...bars, ...line), step = 340 / labels.length, X = (i: number) => 10 + step * (i + 0.5), Y = (v: number) => 168 - (v / top) * 138;
  return <div><Svg h={196} label={`${names[0]}: ${labels.map((l, i) => `${l} ${bars[i]}`).join(", ")}. ${names[1]}: ${labels.map((l, i) => `${l} ${line[i]}`).join(", ")}.`}>
    {bars.map((v, i) => <g key={i}><rect x={X(i) - step * 0.29} y={Y(v)} width={step * 0.58} height={168 - Y(v)} rx={4} className="fill-brand-pale" /><Txt x={X(i)} y={163} middle size={11} className="fill-brand-strong" bold>{money(v)}</Txt><Txt x={X(i)} y={187} middle size={11} className="fill-muted">{labels[i]}</Txt></g>)}
    <path d="M8 168H352" className="stroke-line-strong" strokeWidth={1} /><path d={line.map((v, i) => `${i ? "L" : "M"}${X(i)} ${Y(v)}`).join("")} fill="none" className="stroke-gold-mark" strokeWidth={2.4} strokeLinejoin="round" />
    {line.map((v, i) => <g key={i}><circle cx={X(i)} cy={Y(v)} r={4} className="fill-gold-mark" /><Txt x={X(i)} y={Y(v) - 10} middle bold size={11.5} className="fill-gold">{money(v)}</Txt></g>)}
  </Svg><ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-base">{names.map((n, i) => <li key={n} className="flex items-center gap-2"><span aria-hidden className={cx("h-2.5 w-5 rounded-full", i ? "bg-gold-mark" : "bg-brand-pale")} />{n}</li>)}</ul></div>;
}

export const DAX_ART = { rows: Rows, matrix: Matrix, calc: Calc, star: Star, months: Months, combo: Combo } as unknown as Record<string, (p: object) => ReactNode>;
