import type { Metadata } from "next";
import Link from "@/components/link";
import { Badge, Empty, Meter, PageHeader, Panel } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { resultsForStudent } from "@/server/dashboard";
export const metadata: Metadata = { title: "Results" };
export default async function MyResults() {
  const user = await requirePageUser("student");
  await connectDb();
  const rows = await resultsForStudent(user.id);
  const subjects = [...new Set(rows.filter((r) => !r.pending).map((r) => r.exam?.subject).filter((s): s is string => Boolean(s)))].map((s) => { const own = rows.filter((r) => !r.pending && r.exam?.subject === s); return { s, avg: Math.round(own.reduce((n, r) => n + r.attempt.percentage, 0) / own.length), n: own.length }; }).sort((a, b) => a.avg - b.avg);
  if (!rows.length) return <><PageHeader title="Your results" /><Empty title="No results yet">Finish an exam or quiz and your marks will be kept here.</Empty></>;
  return (
    <><PageHeader title="Your results" />
      {subjects.length > 0 && <section className="mb-12 max-w-2xl"><h2 className="mb-3">Average by subject</h2><ul className="space-y-3">{subjects.map((x) => <li key={x.s} className="grid grid-cols-[minmax(0,9rem)_1fr_3rem] items-center gap-4"><span className="truncate font-medium">{x.s}</span><Meter value={x.avg} label={`${x.avg}%`} /><span className="num text-right font-medium">{x.avg}%</span></li>)}</ul></section>}
      <h2 className="mb-3">Every attempt</h2><Panel><ul>{rows.map(({ attempt: a, exam, pending }) => { const body = <><span className="min-w-0"><span className="block font-medium">{exam?.title ?? "Removed exam"}{(a.attemptNo ?? 1) > 1 && <span className="font-normal text-muted">, attempt {a.attemptNo}</span>}</span><span className="text-sm text-muted">{[exam?.subject, a.submittedAt && fmtDate(a.submittedAt)].filter(Boolean).join(", ")}</span></span>{pending ? <Badge tone="warn">Being marked</Badge> : <span className="num text-right"><span className="block text-lg font-semibold">{Math.round(a.percentage)}%</span><span className="text-sm text-muted">{a.score} of {a.totalMarks}</span></span>}</>; const cls = "flex min-h-18 items-center justify-between gap-4 px-5 py-3"; return <li key={String(a._id)} className="border-t border-line first:border-0">{exam ? <Link href={`/attempts/${a._id}`} className={`${cls} hover:bg-sunken`}>{body}</Link> : <div className={cls}>{body}</div>}</li>; })}</ul></Panel></>
  );
}
