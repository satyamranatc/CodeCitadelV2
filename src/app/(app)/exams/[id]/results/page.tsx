import type { Metadata } from "next";
import Link from "@/components/link";
import { CsvButton } from "@/components/csv-button";
import { Badge, Empty, Facts, List, Meter, Row, TableWrap, td, th } from "@/components/ui";
import { fmtDateTime, fmtDuration } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { examForStaff } from "@/server/exams";
import { examResults } from "@/server/results";
export const metadata: Metadata = { title: "Results" };
export default async function Results({ params }: PageProps<"/exams/[id]/results">) {
  const user = await requirePageUser("teacher", "admin");
  const { id } = await params;
  const exam = await examForStaff(id, user), { rows, stats } = await examResults(exam);
  if (!rows.length) return <Empty title="No results yet">Results appear here as students submit.</Empty>;
  const done = rows.filter((r) => !r.toMark), avg = done.reduce((s, r) => s + r.percentage, 0) / (done.length || 1);
  const passed = done.filter((r) => r.score >= exam.passingMarks).length;
  const hardest = stats.filter((s) => s.right !== null).sort((a, b) => a.right! - b.right!);
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-5"><Facts items={[["Submitted", rows.length], ["Average", done.length ? `${Math.round(avg)}%` : "Waiting for marks"], ...(done.length ? [["Passed", `${passed} of ${done.length}`] as [string, string]] : []), ["To mark", rows.length - done.length]]} /><CsvButton name={`${exam.title} results`} rows={rows.map((r, i) => ({ Rank: i + 1, Student: r.name, Score: r.score, "Out of": r.total, Percent: r.percentage, "Time taken": fmtDuration(r.timeTaken), Attempt: r.attemptNo, Submitted: r.submittedAt ? fmtDateTime(r.submittedAt) : "", "Answers to mark": r.toMark, Activity: r.band }))} /></div>
      <List className="sm:hidden">{rows.map((r, i) => <Row key={r.id} href={`/attempts/${r.id}`} lead={<span className="num w-6 shrink-0 text-center font-semibold text-muted">{i + 1}</span>} title={r.name}
        sub={[fmtDuration(r.timeTaken), r.attemptNo > 1 && `attempt ${r.attemptNo}`, r.reason === "time" && "time ran out"].filter(Boolean).join(", ")}
        end={<span className="flex items-center gap-3">{r.band !== "low" && <Badge tone={r.band === "high" ? "danger" : "warn"}>{r.band === "high" ? "High" : "Medium"}</Badge>}{r.toMark ? <Badge tone="warn">{r.toMark} to mark</Badge> : <span><span className="num block font-semibold">{Math.round(r.percentage)}%</span><span className="num block text-sm text-muted">{r.score}/{r.total}</span></span>}</span>} />)}</List>
      <div className="max-sm:hidden"><TableWrap><thead><tr>{["Rank", "Student", "Score", "", "Time taken", "Activity", ""].map((h, i) => <th key={i} className={th}>{h || <span className="sr-only">{i === 3 ? "Percent" : "Open"}</span>}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.id}><td className={td}>{i + 1}</td><th scope="row" className={`${td} text-left font-medium`}>{r.name}{r.attemptNo > 1 && <span className="ml-2 text-sm font-normal text-muted">attempt {r.attemptNo}</span>}</th><td className={td}>{r.toMark ? <Badge tone="warn">{r.toMark} to mark</Badge> : `${r.score}/${r.total}`}</td><td className={td}>{Math.round(r.percentage)}%</td><td className={td}>{fmtDuration(r.timeTaken)}{r.reason === "time" && <span className="block text-sm text-muted">time ran out</span>}</td><td className={td}>{r.band === "low" ? <span className="text-muted">Low</span> : <Badge tone={r.band === "high" ? "danger" : "warn"}>{r.band === "high" ? "High" : "Medium"}</Badge>}</td><td className={`${td} text-right`}><Link className="font-medium text-brand-strong underline underline-offset-4" href={`/attempts/${r.id}`}>{r.toMark ? "Mark" : "Open"}</Link></td></tr>)}</tbody></TableWrap></div>
      <section><h2>Which questions were hard</h2><p className="mb-4 text-muted">Lowest share of correct answers first. Good ones to go over in class.</p><ol className="max-w-3xl">{hardest.map((s) => <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_3.5rem_3rem] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_3rem] sm:gap-4 border-t border-line py-3 first:border-0"><span className="line-clamp-2"><span className="num mr-2 text-muted">{s.n}</span>{s.text}</span><Meter value={s.right!} tone={s.right! < 40 ? "danger" : "brand"} label={`${s.right}% correct`} /><span className="num text-right font-medium">{s.right}%</span></li>)}</ol></section>
    </div>
  );
}
