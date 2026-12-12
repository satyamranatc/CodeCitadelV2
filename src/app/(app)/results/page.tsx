import type { Metadata } from "next";
import { ScoreBars } from "@/components/home";
import { Badge, DateTile, Empty, List, Meter, PageHeader, Panel, Ring, Row, Section } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDate, plural } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { resultsForStudent } from "@/server/dashboard";
export const metadata: Metadata = { title: "Results" };
export default async function MyResults() {
  const user = await requirePageUser("student");
  await connectDb();
  const rows = await resultsForStudent(user.id);
  const marked = rows.filter((r) => !r.pending), average = marked.length ? marked.reduce((n, r) => n + r.attempt.percentage, 0) / marked.length : 0;
  const subjects = [...new Set(rows.filter((r) => !r.pending).map((r) => r.exam?.subject).filter((s): s is string => Boolean(s)))].map((s) => { const own = rows.filter((r) => !r.pending && r.exam?.subject === s); return { s, avg: Math.round(own.reduce((n, r) => n + r.attempt.percentage, 0) / own.length), n: own.length }; }).sort((a, b) => a.avg - b.avg);
  if (!rows.length) return <><PageHeader title="Your results" /><Empty title="No results yet">Finish an exam or quiz and your marks will be kept here.</Empty></>;
  return (
    <><PageHeader title="Your results" lead={marked.length ? `${plural(marked.length, "result")} so far.` : "Your answers are still being marked."} />
      {marked.length > 0 && <Panel className="mb-10 grid gap-x-12 gap-y-8 p-5 sm:p-7 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex items-center gap-5"><Ring value={average} className="size-32 text-3xl" /><div><h2>Average</h2><p className="text-muted">Best {Math.round(Math.max(...marked.map((r) => r.attempt.percentage)))}%</p></div></div>
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-2"><section><h2 className="mb-4 text-base!">By subject</h2><ul className="space-y-4">{subjects.map((x) => <li key={x.s}><p className="mb-1.5 flex justify-between gap-4"><span className="truncate font-medium">{x.s}</span><span className="num font-medium">{x.avg}%</span></p><Meter value={x.avg} label={`${x.avg}%`} /></li>)}</ul></section>
          {marked.length > 2 && <section><h2 className="mb-4 text-base!">Latest scores</h2><ScoreBars scores={marked.slice(0, 10).reverse().map(({ attempt, exam }) => ({ href: `/attempts/${attempt._id}`, title: exam?.title ?? "Removed exam", value: Math.round(attempt.percentage) }))} /></section>}</div>
      </Panel>}
      <Section title="Every attempt"><List>{rows.map(({ attempt: a, exam, pending }) => <Row key={String(a._id)} href={exam ? `/attempts/${a._id}` : undefined} lead={pending ? <DateTile date={a.submittedAt} /> : <Ring value={a.percentage} className="size-12 text-sm" />} title={<>{exam?.title ?? "Removed exam"}{(a.attemptNo ?? 1) > 1 && <span className="font-normal text-muted">, attempt {a.attemptNo}</span>}</>} sub={[exam?.subject, a.submittedAt && fmtDate(a.submittedAt)].filter(Boolean).join(", ")} end={pending ? <Badge tone="warn">Being marked</Badge> : <span className="num text-sm text-muted">{a.score} of {a.totalMarks}</span>} />)}</List></Section></>
  );
}
