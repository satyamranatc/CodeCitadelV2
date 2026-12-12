import type { Report, Topic } from "@/lib/app-api";
import { fmtDay } from "@/lib/format";
import Link from "./link";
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
          <Link href={`/attempts/${p.id}`} aria-label={`${p.title}: ${p.you}%${p.classAverage !== null ? `, class average ${p.classAverage}%` : ""}`} className="grid size-7 place-items-center rounded-full"><span className="size-3 rounded-full bg-brand ring-2 ring-surface transition-transform group-hover:scale-125" /></Link>
          <span aria-hidden className={cx("pointer-events-none absolute z-10 w-max max-w-52 rounded-lg bg-ink px-3 py-2 text-sm text-bg opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100", p.you > 60 ? "top-full" : "bottom-full", x(i) > 60 ? "right-0" : x(i) < 40 ? "left-0" : "left-1/2 -translate-x-1/2")}><span className="block font-medium">{p.title}</span><span className="num block">You {p.you}%{p.classAverage !== null && `, class ${p.classAverage}%`}</span></span>
        </li>)}</ol>
      </div>
      <div className="num mt-3 ml-11 mr-3 flex justify-between text-sm text-muted"><span>{points[0]?.at && fmtDay(points[0].at)}</span>{points.length > 1 && <span>{points.at(-1)?.at && fmtDay(points.at(-1)!.at!)}</span>}</div>
      {compare && <figcaption className="mt-3 flex flex-wrap gap-x-6 gap-y-1"><Key className="h-0.5 w-5 bg-brand">You</Key><Key className="w-5 border-t-2 border-dashed border-line-strong">Class average</Key></figcaption>}
    </figure>
  );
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
