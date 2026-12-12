import type { Metadata } from "next";
import { Cover } from "@/components/cover";
import { CalendarClock, ClipboardList, Clock, Code2, HelpCircle, Trophy } from "@/components/icons";
import Link from "@/components/link";
import { PrintButton } from "@/components/print-button";
import { AnswerSplit, Medals, Progress, SkillWeb } from "@/components/report";
import { Avatar, Badge, cx, DateTile, Empty, List, Meter, PageHeader, Panel, Ring, Row, Section } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { fmtDate, fmtDuration, fmtTimeShort, plural } from "@/lib/format";
import { spent } from "@/lib/labs";
import { medals } from "@/lib/report-core";
import { requirePageUser } from "@/lib/session";
import { effortOf, reportFor } from "@/server/report";
export const metadata: Metadata = { title: "Report card" };

const Notes = ({ notes, className }: { notes: string[]; className?: string }) => <div className={className}><h2 className="mb-3">What your results show</h2><ul className="max-w-[72ch] list-disc space-y-2 pl-5 marker:text-brand">{notes.map((n) => <li key={n}>{n}</li>)}</ul></div>;

export default async function ReportCard({ searchParams }: PageProps<"/results">) {
  const user = await requirePageUser("student"), { subject } = await searchParams;
  await connectDb();
  const r = await reportFor(user, typeof subject === "string" ? subject : undefined), { totals: t } = r;
  if (!r.rows.length) return <><PageHeader title="Report card" /><Empty title="Nothing here yet">Finish an exam or quiz. Your marks, feedback and charts will be kept here.</Empty></>;
  // With too few topics to draw, the web shows subjects instead.
  const byTopic = r.topics.main.length >= 3, who = [r.student.roll, r.student.className].filter(Boolean).join(", ");
  const skills = byTopic ? r.topics.main.map((x) => ({ name: x.name, value: Math.round((x.right / x.total) * 100), note: `${x.right} of ${x.total} right, ${x.subject}` })) : r.subject ? [] : r.bySubject.slice(0, 8).map((x) => ({ name: x.name, value: x.average, note: plural(x.count, "result") }));
  // Medals and effort are about everything a student does, so they leave the page when one subject is chosen.
  const life = r.subject ? null : await effortOf(user, r.rows);
  const chip = (href: string, label: string, on: boolean) => <Link key={label} href={href} aria-current={on ? "page" : undefined} className={cx("inline-flex min-h-11 items-center rounded-full border px-4 font-medium whitespace-nowrap transition-colors", on ? "border-brand bg-brand text-on-brand" : "border-line bg-surface text-muted hover:text-ink")}>{label}</Link>;
  return (
    <>
      <PageHeader title="Report card" lead={r.subject || undefined}><PrintButton /></PageHeader>
      {r.subjects.length > 1 && <nav aria-label="Subject" className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 print:hidden">{chip("/results", "All subjects", !r.subject)}{r.subjects.map((s) => chip(`/results?subject=${encodeURIComponent(s)}`, s, r.subject === s))}</nav>}
      {t.marked === 0 ? <p className="mb-8 rounded-2xl border border-line bg-surface px-5 py-4">Your answers are still being marked. Your charts appear here after that.</p> : <div className="mb-10 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-12">
        <Cover id="brand" className="flex flex-col rounded-3xl p-6 text-center lg:col-span-4">
          <h2 className="text-2xl break-words">{r.student.name}</h2>{who && <p className="mt-1">{who}</p>}
          <span className="relative mx-auto mt-6 grid size-40 place-items-center"><svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden><circle cx="50" cy="50" r="45" fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="6" />{t.average > 0 && <circle cx="50" cy="50" r="45" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" pathLength={100} strokeDasharray={`${t.average} 100`} className="ring-fill" />}</svg><Avatar name={r.student.name} photo={user.photo} className="size-32 bg-white! text-4xl text-[#4338ca]!" /></span>
          <p className="my-5 leading-tight"><span className="num block text-4xl font-semibold [font-stretch:112%]">{t.average}%</span>average score</p>
          <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-white/25 pt-5">{[["Results", t.marked], ["Best", `${t.best}%`], ["Passed", t.judged ? `${t.passed} of ${t.judged}` : "None yet"]].map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt>{k}</dt><dd className="num text-xl font-semibold">{v}</dd></div>)}</dl>
        </Cover>
        {skills.length >= 3 ? <Panel className="p-5 sm:p-7 lg:col-span-8"><h2>What you know</h2><p className="mt-1 mb-6 text-muted">{byTopic ? "From the questions you got right in each topic." : "Your average in each subject."}</p><SkillWeb skills={skills} /></Panel>
          : <Panel className="flex flex-col p-5 sm:p-7 lg:col-span-8"><h2 className="mb-5">How you answered</h2><AnswerSplit {...t} />{r.notes.length > 0 ? <Notes notes={r.notes} className="mt-8" /> : <p className="mt-8 text-muted">Take a few more exams to see which topics you know best.</p>}</Panel>}
        {r.progress.length > 1 && <Panel className={cx("p-5 sm:p-7", r.subject ? "lg:col-span-12" : "lg:col-span-5")}><h2 className="mb-6">Your scores over time</h2><Progress points={r.progress} /></Panel>}
        {life && <Panel className={cx("p-5 sm:p-7", r.progress.length > 1 ? "lg:col-span-4" : "lg:col-span-7")}><h2 className="mb-6">Achievements</h2><Medals items={medals(life.deeds)} icons={{ exams: ClipboardList, high: Trophy, attended: CalendarClock, coded: Code2 }} /></Panel>}
        {life && <Panel className={cx("overflow-hidden", r.progress.length > 1 ? "lg:col-span-3" : "lg:col-span-5")}><h2 className="px-5 pt-5 pb-3 sm:pt-7">Your effort</h2><dl>{([[Clock, "Time in exams", spent(t.seconds)], [HelpCircle, "Questions answered", t.correct + t.wrong], [Code2, "Coding in Labs", spent(life.coding)], [CalendarClock, "Attendance", life.came ? `${Math.round((life.came.attended / life.came.held) * 100)}%` : "Not taken yet"]] as const).map(([I, k, v]) => <div key={k} className="flex items-center gap-3 border-t border-line px-5 py-4"><I className="size-5 shrink-0 text-muted" /><dt className="min-w-0 flex-1 leading-snug text-muted">{k}</dt><dd className="num text-right font-semibold">{v}</dd></div>)}</dl></Panel>}
        {skills.length >= 3 && <Panel className={cx("p-5 sm:p-7", r.notes.length ? "lg:col-span-5" : "lg:col-span-12")}><h2 className="mb-5">How you answered</h2><AnswerSplit {...t} /></Panel>}
        {skills.length >= 3 && r.notes.length > 0 && <Panel className="p-5 sm:p-7 lg:col-span-7"><Notes notes={r.notes} /></Panel>}
        {byTopic && r.bySubject.length > 1 && <Panel className="p-5 sm:p-7 lg:col-span-12"><h2 className="mb-5">By subject</h2><ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">{r.bySubject.map((s) => <li key={s.name}><p className="mb-1.5 flex justify-between gap-4"><span className="min-w-0 truncate font-medium">{s.name}<span className="font-normal text-muted">, {plural(s.count, "result")}</span></span><span className="num font-medium">{s.average}%</span></p><Meter value={s.average} label={`${s.average}% average`} /></li>)}</ul></Panel>}
      </div>}
      <Section title="Past exams" end={<span className="num text-muted">{r.rows.length}</span>}><List>{r.rows.map((x) => <Row key={x.id} href={x.open ? `/attempts/${x.id}` : undefined}
        lead={x.pending ? <DateTile date={x.at} /> : <Ring value={x.percentage} className="size-12 text-sm" />}
        title={<>{x.title}{x.attemptNo > 1 && <span className="font-normal text-muted">, attempt {x.attemptNo}</span>}</>}
        sub={<><span className="block">{[x.subject, x.at && `${fmtDate(x.at)}, ${fmtTimeShort(x.at)}`].filter(Boolean).join(", ")}</span>{!x.pending && <span className="num block">{[`${x.correct} right`, `${x.wrong} wrong`, `${x.skipped} skipped`, `took ${fmtDuration(x.seconds)}`, x.classAverage !== null && `class average ${x.classAverage}%`].filter(Boolean).join(", ")}</span>}</>}
        end={x.pending ? <Badge tone="warn">Being marked</Badge> : <span className="flex flex-col items-end gap-1.5"><span className="num font-medium">{x.score} of {x.total}</span>{x.passed !== null && <Badge tone={x.passed ? "brand" : "neutral"}>{x.passed ? "Passed" : "Not passed"}</Badge>}{x.feedback && <span className="text-sm text-muted print:hidden">Feedback saved</span>}</span>} />)}</List></Section>
    </>
  );
}
