import { Fragment, type ReactNode } from "react";
import { cx } from "./ui";

/** The drawings in the notes. Those with lines are drawn 360 wide, the size of a phone, so their words stay readable there. The rest are ordinary boxes that fold. */
type Items<T> = { items: T };
const TONE = ["bg-brand-soft", "bg-gold-soft", "bg-[#dcf5ea] dark:bg-[#0a2c20]", "bg-danger-soft"];
const Svg = ({ h, label, children, className = "max-w-[34rem]" }: { h: number; label: string; children: ReactNode; className?: string }) => <svg viewBox={`0 0 360 ${h}`} role="img" aria-label={label} className={cx("mx-auto block w-full", className)}>{children}</svg>;
const Head = () => <defs><marker id="to" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 7 4 1 7" fill="none" className="stroke-brand" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></marker></defs>;
const Txt = ({ x, y, children, className = "fill-ink", size = 12.5, bold, middle }: { x: number; y: number; children: ReactNode; className?: string; size?: number; bold?: boolean; middle?: boolean }) => <text x={x} y={y} fontSize={size} fontWeight={bold ? 600 : 400} textAnchor={middle ? "middle" : undefined} className={className} xmlSpace="preserve">{children}</text>;
const Down = ({ text }: { text?: string }) => <div className="flex flex-col items-center gap-1 py-1 text-center text-base text-muted">{text && <span className="max-w-[18ch] font-medium text-brand-strong">{text}</span>}<svg aria-hidden viewBox="0 0 16 28" className="h-7 w-4"><path d="M8 1v24M2.5 19.5 8 25l5.5-5.5" fill="none" className="stroke-brand" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg></div>;

/** Steps, one under the other. */
function Flow({ items, back, plain }: Items<[string, string][]> & { back?: string; plain?: boolean }) {
  return <div className="mx-auto max-w-md"><ol>{items.map(([a, b], i) => <li key={a}>{i > 0 && (plain ? <div className="h-3" /> : <Down />)}<div className={cx("rounded-2xl px-5 py-3.5", i % 2 || plain ? "bg-sunken" : "bg-brand-soft")}><p className="font-semibold">{a}</p><p className="text-base text-muted">{b}</p></div></li>)}</ol>{back && <p className="mt-4 text-center text-base font-medium text-brand-strong">{back}</p>}</div>;
}

const CELLS = [["1", "Asha", "Indore", "20"], ["2", "Ravi", "Bhopal", "22"], ["3", "Meera", "Indore", "19"], ["5", "Neha", "NULL", "21"]];
function Anatomy() {
  const key = (c: string, t: string, about: string) => <li key={t} className="flex gap-3"><span aria-hidden className={cx("mt-1 size-5 shrink-0 rounded-md", c)} /><span><strong className="font-semibold">{t}</strong> <span className="text-muted">{about}</span></span></li>;
  return <div className="mx-auto grid max-w-2xl gap-7 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10"><table className="w-full border-separate border-spacing-1 text-base sm:w-auto"><caption className="pb-2 text-left font-semibold">students</caption><thead><tr>{["id", "name", "city", "age"].map((h, i) => <th key={h} scope="col" className={cx("rounded-lg px-3 py-2 text-left font-semibold", i === 2 ? "bg-gold-soft" : "bg-sunken")}>{h}</th>)}</tr></thead><tbody>{CELLS.map((r, i) => <tr key={r[0]}>{r.map((c, j) => <td key={j} className={cx("rounded-lg px-3 py-2", i === 1 && j === 2 ? "bg-brand text-on-brand" : i === 1 ? "bg-brand-soft" : j === 2 ? "bg-gold-soft" : j === 0 ? "outline-1 -outline-offset-1 outline-line-strong" : "bg-sunken", c === "NULL" && "text-muted italic")}>{c}</td>)}</tr>)}</tbody></table>
    <ul className="space-y-3 text-base">{key("bg-brand-soft", "Row:", "everything about Ravi")}{key("bg-gold-soft", "Column:", "the city of every student")}{key("bg-brand", "Cell:", "Ravi’s city, one value")}{key("outline-1 -outline-offset-1 outline-line-strong", "Primary key:", "id, different in every row")}</ul></div>;
}

/** Five tables and the keys between them. */
function Schema() {
  const top = (y: number, row: number) => y + 26 + row * 20 + 10;
  const box = (name: string, x: number, y: number, cols: string[]) => <g key={name}><rect x={x} y={y} width={136} height={30 + cols.length * 20} rx={10} className="fill-surface stroke-line-strong" strokeWidth={1} /><path d={`M${x} ${y + 24}V${y + 10}a10 10 0 0 1 10-10h116a10 10 0 0 1 10 10v14Z`} className="fill-brand-soft" /><Txt x={x + 10} y={y + 17.5} bold size={13}>{name}</Txt>{cols.map((c, i) => <Txt key={c} x={x + 10} y={top(y, i) + 4.5} size={13} className={c === "id" ? "fill-brand-strong" : c.endsWith("_id") || c === "referred_by" ? "fill-gold" : "fill-muted"} bold={c === "id"}>{c}</Txt>)}</g>;
  const line = (d: string) => <path key={d} d={d} fill="none" className="stroke-brand" strokeWidth={1.4} markerEnd="url(#to)" />;
  return <><Svg h={396} label="The five tables. enrollments points to students and courses, courses points to teachers, payments points to students, and students points to itself through referred_by."><Head />
    {box("students", 26, 8, ["id", "name", "city", "age", "joined", "referred_by"])}{box("payments", 26, 204, ["id", "student_id", "amount", "paid_on", "method"])}{box("enrollments", 204, 8, ["id", "student_id", "course_id", "enrolled_on", "marks"])}{box("courses", 204, 172, ["id", "name", "fee", "teacher_id"])}{box("teachers", 204, 316, ["id", "name"])}
    {line(`M204 ${top(8, 1)}C184 ${top(8, 1)} 182 ${top(8, 0)} 164 ${top(8, 0)}`)}{line(`M340 ${top(8, 2)}C358 ${top(8, 2)} 358 ${top(172, 0)} 342 ${top(172, 0)}`)}{line(`M340 ${top(172, 3)}C358 ${top(172, 3)} 358 ${top(316, 0)} 342 ${top(316, 0)}`)}{line(`M26 ${top(204, 1)}C2 ${top(204, 1)} 2 ${top(8, 0) + 3} 24 ${top(8, 0) + 3}`)}{line(`M26 ${top(8, 5)}C13 ${top(8, 5)} 13 ${top(8, 0) - 4} 24 ${top(8, 0) - 4}`)}
  </Svg><p className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-1 text-base"><span className="font-semibold text-brand-strong">id: primary key</span><span className="text-gold">foreign key</span></p></>;
}

const Family = ({ items }: Items<string[][]>) => <ul className="grid gap-3 sm:grid-cols-2">{items.map(([a, b, c, d]) => <li key={a} className={cx("rounded-2xl bg-sunken px-5 py-4", items.length % 2 && "sm:first:col-span-2 sm:first:bg-brand-soft")}><p className="text-2xl font-semibold tracking-[-0.02em] [font-stretch:118%]">{a}</p><p className="text-base text-muted">{b}. {c}</p><p className="mt-2 font-mono text-sm text-brand-strong">{d}</p></li>)}</ul>;

/** Rows on two sides and a line for every pair that matches, which is all a join is. */
function Match({ left, right, links, keep }: { left: [string, string[]]; right: [string, string[]]; links: [number, number][]; keep: "inner" | "left" | "all" }) {
  const H = 38, y = (i: number) => 34 + i * H, n = Math.max(left[1].length, right[1].length), ghost = keep === "left", met = new Set(links.map(([a]) => a)), alone = left[1].findIndex((_, i) => !met.has(i)), by = new Set(links.map(([, b]) => b));
  const row = (x: number, i: number, t: string, off: boolean) => <g key={`${x}${i}`} opacity={off ? 0.45 : 1}><rect x={x} y={y(i)} width={142} height={29} rx={8} className={off ? "fill-none stroke-line-strong" : "fill-brand-soft"} strokeDasharray={off ? "4 3" : undefined} /><Txt x={x + 10} y={y(i) + 19.5} size={14}>{t}</Txt></g>;
  return <Svg h={34 + n * H} label={`${links.map(([a, b]) => `${left[1][a]} goes with ${right[1][b]}`).join(", ")}.`}>
    <Txt x={4} y={18} bold>{left[0]}</Txt><Txt x={214} y={18} bold>{right[0]}</Txt>
    {links.map(([a, b]) => <path key={`${a}-${b}`} d={`M146 ${y(a) + 14.5}C182 ${y(a) + 14.5} 178 ${y(b) + 14.5} 214 ${y(b) + 14.5}`} fill="none" className="stroke-brand" strokeWidth={1.8} />)}
    {left[1].map((t, i) => row(4, i, t, keep === "inner" && !met.has(i)))}{right[1].map((t, i) => row(214, i, t, keep !== "all" && !by.has(i)))}
    {ghost && alone >= 0 && <><path d={`M146 ${y(alone) + 14.5}H214`} className="stroke-gold" strokeWidth={1.8} strokeDasharray="4 4" /><rect x={214} y={y(alone)} width={142} height={29} rx={8} className="fill-gold-soft" /><Txt x={224} y={y(alone) + 19} className="fill-gold">NULL</Txt></>}
    {keep === "inner" && alone >= 0 && <Txt x={156} y={y(alone) + 19} className="fill-danger">left out</Txt>}
  </Svg>;
}

interface Small { name: string; head: string[]; rows: string[][]; on?: number[]; off?: number[]; tone?: number[] }
const Mini = ({ name, head, rows, on, off, tone }: Small) => <table className="border-separate border-spacing-x-0 border-spacing-y-1 text-base"><caption className="pb-1.5 text-left font-semibold">{name}</caption><thead><tr>{head.map((h) => <th key={h} scope="col" className="px-3 pb-1 text-left text-sm font-medium text-muted">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className={cx(off?.includes(i) && "text-muted line-through decoration-danger/60")}>{r.map((c, j) => <td key={j} className={cx("px-3 py-1.5 whitespace-nowrap first:rounded-l-lg last:rounded-r-lg", tone ? TONE[tone[i]!] : on?.includes(i) ? "bg-brand-soft" : "bg-sunken")}>{c}</td>)}</tr>)}</tbody></table>;
const Grids = ({ items, arrows }: Items<Small[]> & { arrows: string[] }) => <div className="flex flex-col items-center gap-2">{items.map((t, i) => <Fragment key={t.name}>{i > 0 && <Down text={arrows[i - 1]} />}<Mini {...t} /></Fragment>)}</div>;

function Nest({ layers }: { layers: [string, string][] }) {
  return layers.reduceRight<ReactNode>((inner, [a, b], i) => <div className={cx("mx-auto max-w-xl rounded-2xl p-4 sm:p-5", i === layers.length - 1 ? "bg-brand text-on-brand" : i % 2 ? "bg-surface text-ink" : "bg-brand-soft text-ink")}><p className="text-base opacity-80">{a}</p><p className="mt-0.5 whitespace-pre-wrap font-mono text-[0.9375rem]">{b}</p>{inner && <div className="mt-4">{inner}</div>}</div>, null);
}

/** Looking for 64 in a sorted tree. */
function Tree() {
  const box = (x: number, y: number, keys: number[], on: boolean, hit?: number) => { const w = keys.length * 34; return <g>{<rect x={x - w / 2} y={y} width={w} height={32} rx={8} className={on ? "fill-brand-soft stroke-brand" : "fill-sunken"} strokeWidth={1.4} />}{keys.map((k, i) => <g key={k}>{k === hit && <rect x={x - w / 2 + i * 34 + 3} y={y + 4} width={28} height={24} rx={6} className="fill-brand" />}<Txt x={x - w / 2 + i * 34 + 17} y={y + 21} middle bold={on} className={k === hit ? "fill-on-brand" : on ? "fill-ink" : "fill-muted"}>{k}</Txt></g>)}</g>; };
  return <Svg h={172} label="A tree with 40 and 70 at the top. Below it are three blocks: 10, 20, 30, then 45, 55, 64, then 75, 82, 91. The path to 64 goes through the middle block.">
    <path d="M150 48 62 112" className="stroke-line-strong" strokeWidth={1.4} /><path d="M210 48 298 112" className="stroke-line-strong" strokeWidth={1.4} /><path d="M180 48v64" className="stroke-brand" strokeWidth={2.4} />
    {box(180, 16, [40, 70], true)}{box(62, 112, [10, 20, 30], false)}{box(180, 112, [45, 55, 64], true, 64)}{box(298, 112, [75, 82, 91], false)}
    <Txt x={84} y={76} middle size={11} className="fill-muted">below 40</Txt><Txt x={186} y={84} size={11} className="fill-brand-strong">40 to 69</Txt><Txt x={280} y={76} middle size={11} className="fill-muted">70 and up</Txt><Txt x={180} y={164} middle size={11.5} className="fill-brand-strong">Found 64</Txt>
  </Svg>;
}

const Transaction = () => <Svg h={178} label="START TRANSACTION, take 500 from Ravi, give 500 to Meera, then COMMIT. If anything fails on the way, ROLLBACK goes back to the start."><Head />
  <path d="M30 52H318" className="stroke-brand" strokeWidth={2} />
  {([[30, "START", "All is calm"], [126, "− ₹500", "from Ravi"], [222, "+ ₹500", "to Meera"], [318, "COMMIT", "Permanent"]] as const).map(([x, a, b], i) => <g key={a}><circle cx={x} cy={52} r={i % 3 ? 8 : 11} className={i === 3 ? "fill-brand" : "fill-surface stroke-brand"} strokeWidth={2} /><Txt x={x} y={26} middle bold size={12}>{a}</Txt><Txt x={x} y={82} middle size={11} className="fill-muted">{b}</Txt></g>)}
  <path d="M222 92C222 148 34 148 31 92" fill="none" className="stroke-danger" strokeWidth={1.8} strokeDasharray="5 4" /><path d="m25 99 6-8 6 7" fill="none" className="stroke-danger" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  <Txt x={127} y={128} middle bold size={12} className="fill-danger">ROLLBACK</Txt><Txt x={127} y={156} middle size={11} className="fill-muted">Something failed. Back to the start.</Txt>
</Svg>;

const PAID = [["12 Jan", 8000], ["16 Jan", 4000], ["3 Feb", 5000], ["5 Feb", 5000]] as const;
/** A running total, with every row standing on the ones above it. */
const Running = () => <ol className="mx-auto max-w-xl space-y-3">{PAID.map(([d, n], i) => { const all = PAID.slice(0, i + 1), sum = all.reduce((t, [, x]) => t + x, 0); return <li key={d} className="grid grid-cols-[3.5rem_1fr_4.25rem] items-center gap-3 text-base"><span className="text-muted">{d}</span><span className="flex h-9 gap-[3px]">{all.map(([k, x], j) => <span key={k} style={{ width: `${(x / 22000) * 100}%` }} className={cx("num grid place-items-center rounded-md text-sm max-sm:text-xs", j === i ? "bg-brand text-on-brand" : "bg-brand-soft")}>{x}</span>)}</span><strong className="num text-right font-semibold" aria-label={`${n} more makes ${sum}`}>{sum}</strong></li>; })}</ol>;

const LENS = "M60 16.4A28 28 0 0 1 60 63.6 28 28 0 0 1 60 16.4Z", LEFT = "M60 16.4A28 28 0 1 0 60 63.6 28 28 0 0 1 60 16.4Z", RIGHT = "M60 16.4A28 28 0 1 1 60 63.6 28 28 0 0 0 60 16.4Z";
const FILL: Record<string, string[]> = { inner: [LENS], left: [LEFT, LENS], right: [RIGHT, LENS], full: [LEFT, LENS, RIGHT], leftonly: [LEFT] };
const Venn = ({ items }: Items<[string, string, string][]>) => <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3">{items.map(([name, kind, about]) => <li key={name} className="text-center"><svg aria-hidden viewBox="12 8 96 64" className="mx-auto w-32 max-w-full">{FILL[kind]!.map((d) => <path key={d} d={d} className="fill-brand" />)}<circle cx={45} cy={40} r={28} fill="none" className="stroke-brand-mid" strokeWidth={1.5} /><circle cx={75} cy={40} r={28} fill="none" className="stroke-brand-mid" strokeWidth={1.5} /></svg><p className="mt-2 text-base font-semibold">{name}</p><p className="text-base leading-snug text-muted">{about}</p></li>)}</ul>;

function Bars({ items }: Items<[string, number, string][]>) {
  const top = Math.max(...items.map(([, n]) => n));
  return <ul className="mx-auto max-w-xl space-y-5">{items.map(([name, n, t]) => <li key={name}><p className="flex justify-between gap-4 text-base"><span className="font-semibold">{name}</span><span className="num text-muted">{t}</span></p><div className="mt-2 h-7 rounded-lg bg-sunken"><div className="h-full min-w-[3px] rounded-lg bg-brand" style={{ width: `${(n / top) * 100}%` }} /></div></li>)}</ul>;
}

/** Side-by-side comparison cards for contrasting two mental models clearly. */
function Compare({ left, right }: { left: { title: string; sub: string; points: string[] }; right: { title: string; sub: string; points: string[] } }) {
  const card = (side: { title: string; sub: string; points: string[] }, accent: boolean) => (
    <div className={cx("rounded-2xl border p-5", accent ? "border-brand/40 bg-brand-soft/60" : "border-line bg-sunken")}>
      <p className={cx("text-lg font-semibold", accent ? "text-brand-strong" : "text-ink")}>{side.title}</p>
      <p className="mt-0.5 text-sm text-muted">{side.sub}</p>
      <ul className="mt-3.5 space-y-2 text-sm text-ink">
        {side.points.map((pt, i) => (
          <li key={i} className="flex items-start gap-2">
            <span aria-hidden className={cx("mt-1.5 size-1.5 shrink-0 rounded-full", accent ? "bg-brand" : "bg-muted")} />
            <span>{pt}</span>
          </li>
        ))}
      </ul>
    </div>
  );
  return <div className="mx-auto grid max-w-2xl gap-4 sm:grid-cols-2">{card(left, false)}{card(right, true)}</div>;
}

/** Visual Self-Attention diagram: shows how "it" connects strongly back to "trophy" instead of "suitcase". */
function Attention() {
  const words = [
    { w: "The", x: 22 },
    { w: "trophy", x: 76, strong: true },
    { w: "didn’t", x: 138 },
    { w: "fit", x: 184 },
    { w: "in", x: 214 },
    { w: "suitcase", x: 266, weak: true },
    { w: "it", x: 326, focus: true },
  ];
  return (
    <Svg h={158} label="Self-attention connects the word 'it' strongly (82%) back to 'trophy' and only weakly (9%) to 'suitcase'.">
      <Head />
      {/* Strong attention arc from 'it' to 'trophy' */}
      <path d="M326 88 C 300 18, 102 18, 76 88" fill="none" className="stroke-brand" strokeWidth={3} markerEnd="url(#to)" />
      <rect x={165} y={18} width={72} height={22} rx={11} className="fill-brand" />
      <Txt x={201} y={33} middle bold size={11} className="fill-on-brand">82% focus</Txt>
      {/* Weak attention arc from 'it' to 'suitcase' */}
      <path d="M322 88 C 308 58, 280 58, 268 88" fill="none" className="stroke-line-strong" strokeWidth={1.5} strokeDasharray="4 3" />
      <Txt x={295} y={59} middle size={10.5} className="fill-muted">9%</Txt>
      {/* Word pills */}
      {words.map((item) => {
        const w = Math.max(32, item.w.length * 8 + 14);
        return (
          <g key={item.w}>
            <rect
              x={item.x - w / 2}
              y={94}
              width={w}
              height={30}
              rx={9}
              className={item.focus ? "fill-brand" : item.strong ? "fill-brand-soft stroke-brand" : item.weak ? "fill-gold-soft" : "fill-sunken"}
              strokeWidth={item.strong ? 1.5 : 0}
            />
            <Txt x={item.x} y={113} middle bold={Boolean(item.focus || item.strong)} size={11.5} className={item.focus ? "fill-on-brand" : item.strong ? "fill-brand-strong" : "fill-ink"}>
              {item.w}
            </Txt>
          </g>
        );
      })}
      <Txt x={180} y={146} middle size={11} className="fill-muted">One direct glance connects “it” straight to “trophy”</Txt>
    </Svg>
  );
}

/** Two-track RAG diagram: Track 1 prepares the library, Track 2 answers a live question with citations. */
function RagDiagram() {
  const step = (x: number, y: number, w: number, title: string, sub: string, accent = false) => (
    <g>
      <rect x={x} y={y} width={w} height={46} rx={10} className={accent ? "fill-brand-soft stroke-brand" : "fill-sunken stroke-line-strong"} strokeWidth={1.1} />
      <Txt x={x + w / 2} y={y + 20} middle bold size={11.5} className={accent ? "fill-brand-strong" : "fill-ink"}>{title}</Txt>
      <Txt x={x + w / 2} y={y + 35} middle size={9.5} className="fill-muted">{sub}</Txt>
    </g>
  );
  return (
    <Svg h={196} label="RAG has two parts: preparing documents into a searchable Vector DB, then retrieving the best chunks when a user asks a question so the LLM answers with real facts.">
      <Head />
      <Txt x={10} y={18} bold size={11} className="fill-brand-strong">PART 1 · PREPARE YOUR LIBRARY (ONCE)</Txt>
      {step(8, 28, 76, "Your Files", "PDF / Notes")}
      <path d="M84 51 H 99" className="stroke-brand" strokeWidth={1.6} markerEnd="url(#to)" />
      {step(102, 28, 78, "Chunk", "Small pieces")}
      <path d="M180 51 H 195" className="stroke-brand" strokeWidth={1.6} markerEnd="url(#to)" />
      {step(198, 28, 74, "Embed", "To numbers")}
      <path d="M272 51 H 284" className="stroke-brand" strokeWidth={1.6} markerEnd="url(#to)" />
      {step(286, 28, 68, "Vector DB", "Saved", true)}

      <Txt x={10} y={108} bold size={11} className="fill-brand-strong">PART 2 · ANSWER A LIVE QUESTION</Txt>
      {step(8, 118, 76, "Question", "User asks")}
      <path d="M84 141 H 99" className="stroke-brand" strokeWidth={1.6} markerEnd="url(#to)" />
      {step(102, 118, 78, "Search DB", "Top 3 chunks", true)}
      <path d="M320 74 C 320 98, 141 92, 141 116" fill="none" className="stroke-brand" strokeWidth={1.4} strokeDasharray="4 3" markerEnd="url(#to)" />
      <path d="M180 141 H 195" className="stroke-brand" strokeWidth={1.6} markerEnd="url(#to)" />
      {step(198, 118, 74, "LLM Reads", "Facts + Q")}
      <path d="M272 141 H 284" className="stroke-brand" strokeWidth={1.6} markerEnd="url(#to)" />
      {step(286, 118, 68, "Answer", "With sources", true)}
      <Txt x={180} y={186} middle size={10.5} className="fill-muted">Like an open-book exam: look up the exact page first, then write the answer.</Txt>
    </Svg>
  );
}

/** Visual ReAct Agent Loop diagram: Goal -> Think -> Tool -> Observe -> Repeat or Final Answer. */
function AgentLoop() {
  const box = (x: number, y: number, w: number, title: string, sub: string, tone: "brand" | "gold" | "neutral" = "neutral") => (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={44}
        rx={11}
        className={tone === "brand" ? "fill-brand-soft stroke-brand" : tone === "gold" ? "fill-gold-soft stroke-gold-mark" : "fill-sunken stroke-line-strong"}
        strokeWidth={1.2}
      />
      <Txt x={x + w / 2} y={y + 19} middle bold size={12} className={tone === "brand" ? "fill-brand-strong" : tone === "gold" ? "fill-gold" : "fill-ink"}>{title}</Txt>
      <Txt x={x + w / 2} y={y + 34} middle size={10} className="fill-muted">{sub}</Txt>
    </g>
  );
  return (
    <Svg h={210} label="An AI Agent runs in a loop: Think and plan, pick and run a tool, observe the result, and repeat until the goal is finished.">
      <Head />
      {box(120, 8, 120, "1. Think & Plan", "What do I need next?", "brand")}
      <path d="M240 30 C 296 30, 296 64, 296 74" fill="none" className="stroke-brand" strokeWidth={1.7} markerEnd="url(#to)" />
      {box(236, 78, 114, "2. Use a Tool", "Search / SQL / API", "gold")}
      <path d="M296 122 C 296 146, 250 156, 240 156" fill="none" className="stroke-brand" strokeWidth={1.7} markerEnd="url(#to)" />
      {box(120, 134, 120, "3. Observe Result", "Check what came back")}
      <path d="M120 156 C 64 156, 64 128, 64 122" fill="none" className="stroke-brand" strokeWidth={1.7} markerEnd="url(#to)" />
      {box(10, 78, 112, "4. Decide", "Done, or loop again?", "brand")}
      <path d="M64 78 C 64 42, 92 30, 118 30" fill="none" className="stroke-brand" strokeWidth={1.7} strokeDasharray="4 3" markerEnd="url(#to)" />
      <Txt x={180} y={198} middle size={10.5} className="fill-muted">Repeats until solved — then replies to the user with a verified answer.</Txt>
    </Svg>
  );
}

// Each drawing knows the shape of its own data, and the notes' test draws every one of them.
const ALL = { flow: Flow, anatomy: Anatomy, schema: Schema, family: Family, match: Match, grids: Grids, nest: Nest, tree: Tree, transaction: Transaction, window: Running, venn: Venn, bars: Bars, compare: Compare, attention: Attention, rag: RagDiagram, agentloop: AgentLoop } as unknown as Record<string, (p: object) => ReactNode>;
export const ART = Object.keys(ALL);
export function Art({ name, data }: { name: string; data: unknown }) { const Draw = ALL[name]; if (!Draw) throw new Error(`There is no drawing called ${name}`); return <Draw {...(data as object)} />; }
