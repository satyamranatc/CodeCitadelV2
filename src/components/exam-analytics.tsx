import { MAX_LEAVES } from "@/lib/exam-core";
import { average, BANDS, mostWrong, spread, type QuestionStat } from "@/lib/exam-stats";
import { plural } from "@/lib/format";
import Link from "./link";
import { Badge, cx, Meter, Panel, Ring } from "./ui";

export interface ResultRow { id: string; name: string; percentage: number; score: number; toMark: number; band: "high" | "medium" | "low"; leaves: number; reason: string }

/** Class average first, then what most of the class got wrong, then a short look at who left the exam. */
export function ExamAnalytics({ examId, rows, stats, passMarks, total, watched }: { examId: string; rows: ResultRow[]; stats: QuestionStat[]; passMarks: number; total: number; watched: boolean }) {
  const done = rows.filter((r) => !r.toMark), percents = done.map((r) => r.percentage), avg = average(percents), passed = done.filter((r) => r.score >= passMarks).length;
  const bars = spread(percents), tall = Math.max(1, ...bars), hard = mostWrong(stats), top = hard.slice(0, 5), rest = hard.slice(5);
  const left = rows.filter((r) => r.leaves > 0 || r.band !== "low").sort((a, b) => b.leaves - a.leaves || Number(b.band === "high") - Number(a.band === "high"));
  const pass = total ? Math.round((passMarks / total) * 100) : 0;
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Panel className="p-5 sm:p-6"><h2>Class average</h2>
        {avg === null ? <p className="mt-3 text-muted">The average shows here once the answers are marked.</p> : <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-5"><Ring value={avg} className="size-36"><strong className="block text-4xl font-semibold">{avg}%</strong></Ring>
          <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-4">{([["Passed", `${passed} of ${done.length}`], ["Pass mark", `${pass}%`], ["Highest", `${Math.round(Math.max(...percents))}%`], ["Lowest", `${Math.round(Math.min(...percents))}%`]] as const).map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="num text-xl font-semibold whitespace-nowrap">{v}</dd></div>)}</dl></div>}
        {avg !== null && rows.length > done.length && <p className="mt-4 text-sm text-muted">{plural(rows.length - done.length, "student")} not counted yet, because some answers still need marking.</p>}
      </Panel>
      <Panel className="flex flex-col p-5 sm:p-6"><h2>How the class scored</h2><p className="text-muted">Number of students in each range of marks</p>
        <ol className="mt-6 grid flex-1 grid-cols-5">{bars.map((n, i) => <li key={BANDS[i]} title={`${plural(n, "student")} scored ${BANDS[i]}%`} className="flex min-h-44 flex-col text-center"><span className="flex flex-1 flex-col justify-end border-b border-line-strong"><span className={cx("num mb-1 font-semibold", !n && "text-muted")}>{n}</span>{n > 0 && <span aria-hidden className="grow-y mx-auto w-3/5 max-w-12 rounded-t bg-brand" style={{ height: `${(n / tall) * 78}%` }} />}</span><span className="num mt-2 text-xs text-muted sm:text-sm">{BANDS[i]}<span className="sr-only"> percent</span></span></li>)}</ol>
      </Panel>
      <Panel className="p-5 sm:p-6 lg:col-span-2"><h2>Questions most students got wrong</h2>
        {!hard.length ? <p className="mt-2 text-muted">{stats.some((s) => s.marked) ? "Nobody got a question wrong." : "This shows once the answers are marked."}</p> : <><p className="text-muted">Start your next class with the first one.</p>
          <ol className="mt-4">{top.map((s) => <Wrong key={s.id} s={s} />)}</ol>
          {rest.length > 0 && <details><summary className="min-h-11 border-t border-line py-3 font-medium text-brand-strong">Show {plural(rest.length, "more question")}</summary><ol>{rest.map((s) => <Wrong key={s.id} s={s} />)}</ol></details>}</>}
      </Panel>
      {watched && <Panel className="p-5 sm:p-6 lg:col-span-2"><div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h2>Monitoring</h2><Link href={`/exams/${examId}/monitor`} className="font-medium text-brand-strong underline underline-offset-4">Open the full monitor</Link></div>
        {!left.length ? <p className="mt-2 text-muted">Nobody left the exam, and nothing else needs a look.</p> : <><p className="text-muted">{plural(rows.filter((r) => r.leaves > 0).length, "student")} left the exam at least once. These are signs to check, not proof.</p>
          <ul className="mt-3 grid grid-cols-1 gap-x-10 sm:grid-cols-2">{left.slice(0, 8).map((r) => <li key={r.id} className="border-t border-line"><Link href={`/attempts/${r.id}`} className="flex min-h-12 items-center gap-3 py-2 hover:text-brand-strong"><span className="min-w-0 flex-1 truncate font-medium">{r.name}</span><span className="text-sm text-muted">{r.reason === "left" ? `Ended, left more than ${MAX_LEAVES} times` : r.leaves ? `Left ${plural(r.leaves, "time")}` : "Other activity"}</span>{r.band !== "low" && <Badge tone={r.band === "high" ? "danger" : "warn"}>{r.band === "high" ? "High" : "Medium"}</Badge>}</Link></li>)}</ul>
          {left.length > 8 && <p className="mt-3 text-sm text-muted">And {left.length - 8} more in the full monitor.</p>}</>}
      </Panel>}
    </div>
  );
}
const Wrong = ({ s }: { s: QuestionStat }) => (
  <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 border-t border-line py-3.5 first:border-0 sm:grid-cols-[minmax(0,1fr)_14rem_3.5rem]">
    <div className="min-w-0 max-sm:col-span-2"><p className="line-clamp-2 font-medium"><span className="num mr-2 text-muted">{s.n}</span>{s.text}</p>
      <p className="mt-0.5 text-sm text-muted">{s.wrong} of {s.marked} got it wrong{s.skipped > 0 && `, ${s.skipped} left it empty`}{s.trap && <>. Most chose {s.trap.id}: <span className="text-ink">{s.trap.text.slice(0, 80)}</span></>}</p></div>
    <Meter value={s.wrongPercent!} tone="danger" label={`${s.wrongPercent}% got it wrong`} /><span className="num text-right font-semibold">{s.wrongPercent}%</span>
  </li>
);
