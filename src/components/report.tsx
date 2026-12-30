import type { Report, Topic } from "@/lib/app-api";
import { fmtDay } from "@/lib/format";
import Link from "./link";
import { levelOf, LEVELS, type medals } from "@/lib/report-core";
import type { Icon } from "./icons";
import { cx, Meter } from "./ui";

const Key = ({ className, children }: { className: string; children: React.ReactNode }) => <span className="inline-flex items-center gap-2 text-sm"><span aria-hidden className={className} />{children}</span>;

/** Scores over time against the class average. Points are links, and each shows its details on hover or focus. */
export function Progress({ points }: { points: Report["progress"] }) {
  const x = (i: number) => (points.length === 1 ? 50 : (i / (points.length - 1)) * 100), compare = points.filter((p) => p.classAverage !== null).length > 1;
  const path = (get: (p: Report["progress"][number]) => number | null) => points.map((p, i) => ({ i, v: get(p) })).filter((p): p is { i: number; v: number } => p.v !== null).map((p, n) => `${n ? "L" : "M"}${x(p.i)} ${100 - p.v}`).join(" ");
  return (
    <figure>
      <div className="relative ml-11 mr-3 h-52">
        {[100, 50, 0].map((v) => <div key={v} aria-hidden className="absolute inset-x-0 border-t border-line" style={{ top: `${100 - v}%` }}><span className="num absolute -left-11 w-9 -translate-y-1/2 text-right text-sm text-muted">{v}%</span></div>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          {compare && <path d={path((p) => p.classAverage)} fill="none" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" className="stroke-line-strong" />}
          <path d={path((p) => p.you)} fill="none" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-brand" />
        </svg>
        <ol aria-label="Your scores, oldest first">{points.map((p, i) => <li key={p.id} className="group absolute -translate-x-1/2 -translate-y-1/2 hover:z-10 focus-within:z-10" style={{ left: `${x(i)}%`, top: `${100 - p.you}%` }}>
          <Link href={`/attempts/${p.id}`} aria-label={`${p.title}: ${p.you}%${p.classAverage !== null ? `, class average ${p.classAverage}%` : ""}`} className={cx("grid size-7 place-items-center rounded-full", points.length < 7 && "tap")}><span className="size-3 rounded-full bg-brand ring-2 ring-surface transition-transform group-hover:scale-125" /></Link>
          <span aria-hidden className={cx("pointer-events-none absolute z-10 w-max max-w-52 rounded-lg bg-ink px-3 py-2 text-sm text-bg opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100", p.you > 60 ? "top-full" : "bottom-full", x(i) > 60 ? "right-0" : x(i) < 40 ? "left-0" : "left-1/2 -translate-x-1/2")}><span className="block font-medium">{p.title}</span><span className="num block">You {p.you}%{p.classAverage !== null && `, class ${p.classAverage}%`}</span></span>
        </li>)}</ol>
      </div>
      <div className="num mt-3 ml-11 mr-3 flex justify-between text-sm text-muted"><span>{points[0]?.at && fmtDay(points[0].at)}</span>{points.length > 1 && <span>{points.at(-1)?.at && fmtDay(points.at(-1)!.at!)}</span>}</div>
      {compare && <figcaption className="mt-3 flex flex-wrap gap-x-6 gap-y-1"><Key className="h-0.5 w-5 bg-brand">You</Key><Key className="w-5 border-t-2 border-dashed border-line-strong">Class average</Key></figcaption>}
    </figure>
  );
}

const DOT = ["bg-brand", "bg-brand-mid", "bg-gold-mark", "bg-danger"];
/** Topics as a web: the further out a corner, the better it is known. The list beside it says the same in words and numbers. */
export function SkillWeb({ skills }: { skills: { name: string; value: number; note: string }[] }) {
  const n = skills.length, at = (i: number, r: number) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)] as const; };
  const shape = (r: (i: number) => number) => skills.map((_, i) => at(i, r(i)).map((v) => v.toFixed(2)).join(",")).join(" ");
  return (
    <div className="grid grid-cols-1 items-center gap-x-8 gap-y-7 md:grid-cols-[minmax(0,1fr)_15rem]">
      <div className="relative mx-auto aspect-square w-full max-w-72 sm:my-5">
        <svg viewBox="0 0 100 100" className="size-full overflow-visible" aria-hidden>
          {[40, 30, 20, 10].map((r) => <polygon key={r} points={shape(() => r)} strokeWidth="0.4" className={cx("stroke-line", r === 40 ? "fill-sunken" : "fill-none")} />)}
          {skills.map((s, i) => { const [x, y] = at(i, 40); return <line key={s.name + i} x1="50" y1="50" x2={x} y2={y} strokeWidth="0.4" className="stroke-line" />; })}
          <g className="web-fill"><polygon points={shape((i) => Math.max(skills[i]!.value * 0.4, 2))} strokeWidth="1" strokeLinejoin="round" className="fill-brand/15 stroke-brand" />
            {skills.map((s, i) => { const [x, y] = at(i, Math.max(s.value * 0.4, 2)); return <circle key={s.name + i} cx={x} cy={y} r="1.7" strokeWidth="1" className="fill-surface stroke-brand" />; })}</g>
        </svg>
        {skills.map((s, i) => { const [x, y] = at(i, 47); return <span key={s.name + i} aria-hidden title={`${s.name}: ${s.value}%`} className="num absolute grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong" style={{ left: `${x}%`, top: `${y}%` }}>{i + 1}</span>; })}
      </div>
      <ol className="space-y-5">{LEVELS.map((l, k) => { const own = skills.flatMap((s, i) => (levelOf(s.value) === k ? [{ ...s, i }] : [])); return own.length > 0 && (
        <li key={l.name}><p className="mb-1.5 flex items-center gap-2 text-sm text-muted"><span aria-hidden className={cx("size-2.5 rounded-sm", DOT[k])} />{l.name}</p>
          <ul className="space-y-1">{own.map((s) => <li key={s.i} title={s.note} className="flex items-baseline gap-2 leading-snug"><span className="num w-4 shrink-0 text-sm font-semibold text-brand-strong">{s.i + 1}</span><span className="min-w-0 flex-1 font-medium break-words">{s.name}</span><span className="num shrink-0">{s.value}%</span></li>)}</ul></li>); })}</ol>
    </div>
  );
}

const METAL = [["var(--sunken)", "var(--line-strong)"], ["#e7b48a", "#7a3e12"], ["#cfd6e2", "#3d4a60"], ["#f7cf63", "#6b4300"], ["#a5b4fc", "#1e1b4b"]] as const;
/** A medal in the shape of a tower shield. Bronze, silver, gold, then our own indigo. Grey until the first step is reached. */
export function Medals({ items, icons }: { items: ReturnType<typeof medals>; icons: Record<string, Icon> }) {
  return <ul className="grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">{items.map((m) => { const [fill, ink] = METAL[m.rank]!, I = icons[m.key]!; return (
    <li key={m.key} className="flex items-center gap-4">
      <span aria-hidden className="relative grid h-14 w-12 shrink-0 place-items-center" style={{ color: ink }}><svg viewBox="0 0 48 56" className="absolute inset-0"><path d="M3 4h9v5h8V4h8v5h8V4h9v27c0 11-9 18-21 23C12 49 3 42 3 31z" fill={fill} stroke={ink} strokeOpacity={m.rank ? 0.28 : 0.5} strokeWidth="1.5" strokeLinejoin="round" strokeDasharray={m.rank ? undefined : "3 3"} /></svg><I filled={m.rank > 0} className="relative size-5.5" /></span>
      <div className="min-w-0 flex-1"><p className="flex items-baseline justify-between gap-3"><span className="font-semibold">{m.name}</span><span className="num shrink-0"><span className="font-semibold">{m.have}</span><span className="text-muted">{m.have < m.goal && `/${m.goal}`}</span></span></p><p className="mb-1.5 text-sm text-muted">{m.what}</p><Meter value={(m.have / m.goal) * 100} label={`${m.have} ${m.what}, ${m.have < m.goal ? `next medal at ${m.goal}` : "all medals earned"}`} /></div>
    </li>); })}</ul>;
}

/** Every question answered so far, as one bar. */
export function AnswerSplit({ correct, wrong, skipped }: { correct: number; wrong: number; skipped: number }) {
  const all = correct + wrong + skipped, part = (n: number) => `${Math.round((n / all) * 100)}%`;
  if (!all) return null;
  const rows = [["Right", correct, "bg-brand"], ["Wrong", wrong, "bg-danger"], ["Skipped", skipped, "bg-line-strong"]] as const;
  return (
    <div>
      <div className="flex h-4 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={rows.map(([k, n]) => `${k} ${n}`).join(", ")}>{rows.map(([k, n, c]) => n > 0 && <span key={k} className={cx("min-w-1", c)} style={{ flexGrow: n, flexBasis: 0 }} />)}</div>
      <dl className="mt-4 grid grid-cols-3 gap-4">{rows.map(([k, n, c]) => <div key={k}><dt className="flex items-center gap-2 text-sm text-muted"><span aria-hidden className={cx("size-2.5 rounded-sm", c)} />{k}</dt><dd className="num text-lg font-medium">{n} <span className="text-sm font-normal text-muted">{part(n)}</span></dd></div>)}</dl>
    </div>
  );
}

export const TopicList = ({ topics, showSubject }: { topics: Topic[]; showSubject: boolean }) => (
  <ul className="space-y-4">{topics.map((t) => <li key={t.subject + t.name}><p className="mb-1.5 flex justify-between gap-4"><span className="font-medium">{t.name}{showSubject && <span className="font-normal text-muted">, {t.subject}</span>}</span><span className="num shrink-0 text-muted">{t.right} of {t.total}</span></p><Meter value={(t.right / t.total) * 100} label={`${t.right} of ${t.total} right`} /></li>)}</ul>
);
