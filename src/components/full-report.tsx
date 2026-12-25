import { Cover } from "@/components/cover";
import { CalendarClock, ClipboardList, Code2, Dumbbell, Flame, Trophy } from "@/components/icons";
import Link from "@/components/link";
import { ActivityMap, HowItCounts, InShort, Interviews, LatelyList, Months, NextSteps, PartCards, PartsWeb, PointsPanel, Stages, Totals } from "@/components/performance";
import { AnswerSplit, Medals, Progress, SkillWeb } from "@/components/report";
import { Avatar, Badge, cx, DateTile, LinkButton, List, Meter, Panel, Ring, Row, Section } from "@/components/ui";
import { dayKey, fmtDate, fmtDuration, fmtTimeShort, plural } from "@/lib/format";
import { gradeOf } from "@/lib/performance";
import { medals } from "@/lib/report-core";
import type { ReadyUser } from "@/lib/session";
import { performanceOf } from "@/server/performance";
import { effortOf, reportFor } from "@/server/report";

const Notes = ({ notes, className }: { notes: string[]; className?: string }) => <div className={className}><h2 className="mb-3">What the results show</h2><ul className="max-w-[72ch] list-disc space-y-2 pl-5 marker:text-brand">{notes.map((n) => <li key={n}>{n}</li>)}</ul></div>;

/** Everything about one student on one page. `own` is false when a teacher is reading it: then nothing links to pages only the student can open. */
export async function FullReport({ student, own, subject, base }: { student: ReadyUser; own: boolean; subject?: string | undefined; base: string }) {
  const [r, p] = await Promise.all([reportFor(student, subject), performanceOf(student)]), { totals: t } = r, today = dayKey(new Date());
  // With too few topics to draw, the web shows subjects instead.
  const byTopic = r.topics.main.length >= 3, who = [r.student.roll, r.student.className].filter(Boolean).join(", "), all = !r.subject;
  const skills = byTopic ? r.topics.main.map((x) => ({ name: x.name, value: Math.round((x.right / x.total) * 100), note: `${x.right} of ${x.total} right, ${x.subject}` })) : r.subject ? [] : r.bySubject.slice(0, 8).map((x) => ({ name: x.name, value: x.average, note: plural(x.count, "result") }));
  const chip = (href: string, label: string, on: boolean) => <Link key={label} href={href} scroll={false} aria-current={on ? "page" : undefined} className={cx("inline-flex min-h-11 items-center rounded-full border px-4 font-medium whitespace-nowrap transition-colors", on ? "border-brand bg-brand text-on-brand" : "border-line bg-surface text-muted hover:text-ink")}>{label}</Link>;
  const given = r.rows.filter((x) => !x.practice), self = r.rows.filter((x) => x.practice);
  const past = (rows: typeof r.rows) => <List>{rows.map((x) => <Row key={x.id} href={x.open && own ? `/attempts/${x.id}` : undefined}
        lead={x.pending ? <DateTile date={x.at} /> : <Ring value={x.percentage} className="size-12 text-sm" />}
        title={<>{x.title}{x.attemptNo > 1 && <span className="font-normal text-muted">, attempt {x.attemptNo}</span>}</>}
        sub={<><span className="block">{[x.subject, x.at && `${fmtDate(x.at)}, ${fmtTimeShort(x.at)}`].filter(Boolean).join(", ")}</span>{!x.pending && <span className="num block">{[`${x.correct} right`, `${x.wrong} wrong`, `${x.skipped} skipped`, `took ${fmtDuration(x.seconds)}`, x.classAverage !== null && `class average ${x.classAverage}%`].filter(Boolean).join(", ")}</span>}</>}
        end={x.pending ? <Badge tone="warn">Being marked</Badge> : <span className="flex flex-col items-end gap-1.5"><span className="num font-medium">{x.score} of {x.total}</span>{x.passed !== null && <Badge tone={x.passed ? "brand" : "neutral"}>{x.passed ? "Passed" : "Not passed"}</Badge>}{x.feedback && <span className="text-sm text-muted print:hidden">Feedback saved</span>}</span>} />)}</List>;
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-12">
        <Cover id="brand" className="flex flex-col rounded-3xl p-6 text-center lg:col-span-4">
          <span className="relative mx-auto mt-2 grid size-44 place-items-center"><svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden><circle cx="50" cy="50" r="46" fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="5" />{p.overall ? <circle cx="50" cy="50" r="46" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" pathLength={100} strokeDasharray={`${p.overall} 100`} className="ring-fill" /> : null}</svg><Avatar name={r.student.name} photo={student.photo} className="size-36 bg-white! text-4xl text-[#4338ca]!" /></span>
          <h2 className="mt-5 text-2xl break-words">{r.student.name}</h2>{who && <p className="mt-0.5">{who}</p>}
          <p className="my-5 leading-tight">{p.overall === null ? "The overall score appears after the first class or question." : <><span className="num block text-5xl font-semibold [font-stretch:112%]">{p.overall}<span className="text-2xl">/100</span></span><span className="mt-1 block text-lg font-medium">{gradeOf(p.overall)}</span></>}</p>
          <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-white/25 pt-5">{[["Points", p.points.total], ["Questions", p.points.solved], ["Days in a row", p.streak]].map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-sm">{k}</dt><dd className="num text-xl font-semibold">{v}</dd></div>)}</dl>
        </Cover>
        <Panel className="p-5 sm:p-7 lg:col-span-8"><h2>The whole picture</h2><p className="mt-1 mb-6 max-w-[60ch] text-muted"><InShort parts={p.parts} own={own} /></p><PartsWeb parts={p.parts} /></Panel>
      </div>
      <section aria-label="Questions and points"><PointsPanel points={p.points} own={own} /></section>
      <section aria-label="Parts of the score"><PartCards parts={p.parts} linked={own} /><HowItCounts parts={p.parts} /></section>
      <section aria-label="Everything counted"><h2 className="mb-1 text-2xl">Everything counted so far</h2><p className="mb-4 text-muted">All the work on record, from the first day until now.</p><Totals totals={p.totals} /></section>
      {own && p.next.length > 0 && <Section title="What would help most" className="print:hidden"><NextSteps next={p.next} /></Section>}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-12">
        <Panel className="p-5 sm:p-7 lg:col-span-8"><h2 className="mb-5">Every day counts</h2><ActivityMap p={p} today={today} /></Panel>
        <Panel className="p-5 sm:p-7 lg:col-span-4"><h2 className="mb-4">Last 30 days</h2><Months month={p.month} /></Panel>
        <Panel className={cx("p-5 sm:p-7", p.lately.length ? "lg:col-span-7" : "lg:col-span-12")}><h2 className="mb-5">Workbook, stage by stage</h2><Stages logic={p.logic} linked={own} /></Panel>
        {p.lately.length > 0 && <Panel className="p-5 sm:p-7 lg:col-span-5"><h2 className="mb-2">Lately</h2><LatelyList items={p.lately} linked={own} /></Panel>}
      </div>
      <Panel className="p-5 sm:p-7"><h2>Interviews</h2><p className="mt-1 mb-6 text-muted">Practice interviews stand on their own and don’t change the overall score.</p>{p.interviews ? <Interviews talks={p.interviews} linked={own} /> : <div className="flex flex-wrap items-center justify-between gap-4"><p>No practice interview yet.</p>{own && <LinkButton href="/career" variant="secondary" size="sm" className="print:hidden">Try one</LinkButton>}</div>}</Panel>

      {(given.length > 0 || r.subject) && <section aria-label="Exams and quizzes">
        <h2 className="mb-1 text-2xl">Exams and quizzes</h2><p className="mb-4 text-muted">Counted on their own. They change neither the points nor the overall score.</p>
        {r.subjects.length > 1 && <nav aria-label="Subject" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 print:hidden">{chip(base, "All subjects", all)}{r.subjects.map((s) => chip(`${base}?subject=${encodeURIComponent(s)}`, s, r.subject === s))}</nav>}
        {t.marked === 0 ? <p className="rounded-2xl border border-line bg-surface px-5 py-4">{given.length ? "The answers are still being marked. The charts appear here after that." : "No exam from a teacher in this subject yet."}</p> : <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-12">
          <Panel className="p-5 sm:p-7 lg:col-span-4"><p className="leading-tight"><span className="num block text-4xl font-semibold [font-stretch:112%]">{t.average}%</span>average score</p><dl className="mt-5 mb-7 grid grid-cols-3 gap-2">{[["Results", t.marked], ["Best", `${t.best}%`], ["Passed", t.judged ? `${t.passed} of ${t.judged}` : "None yet"]].map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-sm text-muted">{k}</dt><dd className="num text-lg font-semibold">{v}</dd></div>)}</dl><h3 className="mb-4">How the questions went</h3><AnswerSplit {...t} /></Panel>
          {r.progress.length > 1 ? <Panel className="p-5 sm:p-7 lg:col-span-8"><h3 className="mb-6">Scores over time</h3><Progress points={r.progress} /></Panel> : <Panel className="p-5 sm:p-7 lg:col-span-8">{r.notes.length ? <Notes notes={r.notes} /> : <p className="text-muted">One more result and the scores over time appear here.</p>}</Panel>}
          {skills.length >= 3 && <Panel className="p-5 sm:p-7 lg:col-span-12"><h3>What {own ? "you know" : "they know"}</h3><p className="mt-1 mb-6 text-muted">{byTopic ? "From the questions answered right in each topic." : "The average in each subject."}</p><SkillWeb skills={skills} /></Panel>}
          {r.progress.length > 1 && r.notes.length > 0 && <Panel className="p-5 sm:p-7 lg:col-span-7"><Notes notes={r.notes} /></Panel>}
          {byTopic && r.bySubject.length > 1 && <Panel className={cx("p-5 sm:p-7", r.progress.length > 1 && r.notes.length ? "lg:col-span-5" : "lg:col-span-12")}><h3 className="mb-5">By subject</h3><ul className="space-y-4">{r.bySubject.map((s) => <li key={s.name}><p className="mb-1.5 flex justify-between gap-4"><span className="min-w-0 truncate font-medium">{s.name}<span className="font-normal text-muted">, {plural(s.count, "result")}</span></span><span className="num font-medium">{s.average}%</span></p><Meter value={s.average} label={`${s.average}% average`} /></li>)}</ul></Panel>}
        </div>}
      </section>}
      {all && <Panel className="p-5 sm:p-7"><h2 className="mb-6">Achievements</h2><Medals items={medals(effortOf(p, r.rows))} icons={{ exams: ClipboardList, high: Trophy, attended: CalendarClock, coded: Code2, solved: Dumbbell, streak: Flame }} /></Panel>}
      {given.length > 0 && <Section title="Past exams" end={<span className="num text-muted">{given.length}</span>}>{past(given)}</Section>}
      {self.length > 0 && <Section title="Practice exams" end={<span className="num text-muted">{self.length}</span>}><p className="mb-3 text-muted">The ones {own ? "you" : "they"} picked. Every right answer earns points, and a low score here never pulls the exam average down.</p>{past(self)}</Section>}
    </div>
  );
}
