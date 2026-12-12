import type { Metadata } from "next";
import Link from "@/components/link";
import { PrintButton } from "@/components/print-button";
import { AnswerSplit, Progress, TopicList } from "@/components/report";
import { Badge, cx, DateTile, Empty, Facts, List, Meter, PageHeader, Panel, Ring, Row, Section } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDate, fmtDuration, fmtTimeShort, plural } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { reportFor } from "@/server/report";
export const metadata: Metadata = { title: "Report card" };

export default async function ReportCard({ searchParams }: PageProps<"/results">) {
  const user = await requirePageUser("student"), { subject } = await searchParams;
  await connectDb();
  const r = await reportFor(user, typeof subject === "string" ? subject : undefined), { totals: t } = r;
  if (!r.rows.length) return <><PageHeader title="Report card" /><Empty title="Nothing here yet">Finish an exam or quiz. Your marks, feedback and charts will be kept here.</Empty></>;
  const chip = (href: string, label: string, on: boolean) => <Link key={label} href={href} aria-current={on ? "page" : undefined} className={cx("inline-flex min-h-11 items-center rounded-full border px-4 font-medium whitespace-nowrap transition-colors", on ? "border-brand bg-brand text-on-brand" : "border-line bg-surface text-muted hover:text-ink")}>{label}</Link>;
  return (
    <>
      <PageHeader title="Report card" lead={[r.student.name, r.student.roll, r.subject || r.student.className].filter(Boolean).join(", ")}><PrintButton /></PageHeader>
      {r.subjects.length > 1 && <nav aria-label="Subject" className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 print:hidden">{chip("/results", "All subjects", !r.subject)}{r.subjects.map((s) => chip(`/results?subject=${encodeURIComponent(s)}`, s, r.subject === s))}</nav>}
      {t.marked === 0 ? <p className="mb-8 rounded-2xl border border-line bg-surface px-5 py-4">Your answers are still being marked. Your charts appear here after that.</p> : <div className="mb-10 space-y-5">
        <Panel className="flex flex-wrap items-center gap-x-14 gap-y-6 p-5 sm:p-7">
          <div className="flex items-center gap-5"><Ring value={t.average} className="size-32 text-3xl" /><div><h2>Average score</h2><p className="text-muted">From {plural(t.marked, "result")}</p></div></div>
          <Facts items={[["Best", `${t.best}%`], ...(t.judged ? [["Passed", `${t.passed} of ${t.judged}`] as [string, string]] : []), ["Time in exams", fmtDuration(t.seconds)]]} />
        </Panel>
        {r.notes.length > 0 && <Panel className="p-5 sm:p-7"><h2 className="mb-3">What your results show</h2><ul className="max-w-[72ch] list-disc space-y-2 pl-5 marker:text-brand">{r.notes.map((n) => <li key={n}>{n}</li>)}</ul></Panel>}
        <div className="grid gap-5 lg:grid-cols-2">
          {r.progress.length > 1 && <Panel className="p-5 sm:p-7 lg:col-span-2"><h2 className="mb-6">Your scores over time</h2><Progress points={r.progress} /></Panel>}
          <Panel className="p-5 sm:p-7"><h2 className="mb-5">How you answered</h2><AnswerSplit {...t} /></Panel>
          {r.bySubject.length > 0 && !r.subject && <Panel className="p-5 sm:p-7"><h2 className="mb-5">By subject</h2><ul className="space-y-4">{r.bySubject.map((s) => <li key={s.name}><p className="mb-1.5 flex justify-between gap-4"><span className="min-w-0 truncate font-medium">{s.name}<span className="font-normal text-muted">, {plural(s.count, "result")}</span></span><span className="num font-medium">{s.average}%</span></p><Meter value={s.average} label={`${s.average}% average`} /></li>)}</ul></Panel>}
          {r.topics.weak.length > 0 && <Panel className="p-5 sm:p-7"><h2>Practise these first</h2><p className="mt-1 mb-5 text-muted">Questions you got right, from all your feedback.</p><TopicList topics={r.topics.weak} showSubject={!r.subject} /></Panel>}
          {r.topics.strong.length > 0 && <Panel className="p-5 sm:p-7"><h2>You know these well</h2><p className="mt-1 mb-5 text-muted">Questions you got right, from all your feedback.</p><TopicList topics={r.topics.strong} showSubject={!r.subject} /></Panel>}
        </div>
      </div>}
      <Section title="Past exams" end={<span className="num text-muted">{r.rows.length}</span>}><List>{r.rows.map((x) => <Row key={x.id} href={x.open ? `/attempts/${x.id}` : undefined}
        lead={x.pending ? <DateTile date={x.at} /> : <Ring value={x.percentage} className="size-12 text-sm" />}
        title={<>{x.title}{x.attemptNo > 1 && <span className="font-normal text-muted">, attempt {x.attemptNo}</span>}</>}
        sub={<><span className="block">{[x.subject, x.at && `${fmtDate(x.at)}, ${fmtTimeShort(x.at)}`].filter(Boolean).join(", ")}</span>{!x.pending && <span className="num block">{[`${x.correct} right`, `${x.wrong} wrong`, `${x.skipped} skipped`, `took ${fmtDuration(x.seconds)}`, x.classAverage !== null && `class average ${x.classAverage}%`].filter(Boolean).join(", ")}</span>}</>}
        end={x.pending ? <Badge tone="warn">Being marked</Badge> : <span className="flex flex-col items-end gap-1.5"><span className="num font-medium">{x.score} of {x.total}</span>{x.passed !== null && <Badge tone={x.passed ? "brand" : "neutral"}>{x.passed ? "Passed" : "Not passed"}</Badge>}{x.feedback && <span className="text-sm text-muted print:hidden">Feedback saved</span>}</span>} />)}</List></Section>
    </>
  );
}
