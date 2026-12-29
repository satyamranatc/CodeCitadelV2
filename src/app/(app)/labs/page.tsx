import type { Metadata } from "next";
import { ArrowRight } from "@/components/icons";
import { CodingDays, LangMark } from "@/components/lab-bits";
import Link from "@/components/link";
import { asStudent, BackToManage, LabsReport, SeeAsStudent } from "@/components/manage-view";
import { RoadArt } from "@/components/roadmap-art";
import { Badge, cx, Empty, LinkButton, List, Meter, PageHeader, Panel, Row, Section } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { unlockOf } from "@/server/unlock";
import { dayKey, fmtAgo, fmtDateTime, plural } from "@/lib/format";
import { LANGS, labStats, langOf, spent } from "@/lib/labs";
import { isManagementRole, isStaffRole } from "@/lib/rbac";
import { labDays, labMarked, labProblems, labTasks, labWork, openLabs } from "@/server/labs";
export const metadata: Metadata = { title: "Labs" };

const Pick = ({ lang: l }: { lang: (typeof LANGS)[number] }) => (
  <li><Link href={`/labs/new?lang=${l.key}`} className="group flex min-h-18 items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition-[border-color,translate] duration-150 hover:-translate-y-0.5 hover:border-brand active:translate-y-0"><LangMark lang={l.key} className="size-12 text-lg" /><span className="min-w-0 leading-snug"><span className="block font-semibold group-hover:text-brand-strong">{l.name}</span><span className="block text-sm text-muted max-sm:hidden">{l.about}</span></span></Link></li>
);

const GRID = "grid grid-cols-2 gap-3 xl:grid-cols-3";
const about = (w: { lang: string; seconds: number; runs: number }) => [langOf(w.lang)?.name, w.seconds >= 60 && spent(w.seconds), w.runs > 0 && `run ${plural(w.runs, "time")}`].filter(Boolean).join(", ");

export default async function Labs({ searchParams }: PageProps<"/labs">) {
  const user = await openLabs();
  if (!user) return <><PageHeader title="Labs" art={<RoadArt name="robot" />} /><Empty title="Labs is closed during your exam">It opens again as soon as you submit.</Empty></>;
  const sp = await searchParams, staff = isStaffRole(user.role);
  if (staff && !asStudent(sp)) return <><PageHeader title="Labs" art={<RoadArt name="robot" />} lead={`Who is writing code, in which language, and how the coding problems ${isManagementRole(user.role) ? "teachers" : "you"} gave are going.`}><SeeAsStudent href="/labs" /></PageHeader><LabsReport user={user} sp={sp} /></>;
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) {
    const work = await labProblems(user);
    return <><PageHeader title="Labs" art={<RoadArt name="robot" />} />{work.length > 0 && <Section title="Problems from your teacher" className="mb-8"><List>{work.map((p) => <Row key={p.id} href={`/labs/${p.id}`} lead={<LangMark lang={p.lang} />} title={p.title} sub={[p.where, p.due && `due ${fmtDateTime(p.due)}`].filter(Boolean).join(", ")} />)}</List></Section>}<Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Labs" /></Panel></>;
  }
  const [days, work, tasks, problems, marked] = await Promise.all([labDays(user.id), labWork(user), labTasks(user), labProblems(user), labMarked(user)]);
  const today = dayKey(new Date()), s = labStats(days, today), top = s.langs.filter(([, v]) => v >= 60).slice(0, 4), last = work[0];
  const facts: [string, string | number][] = [["This week", spent(s.week)], ["Days in a row", s.streak], ["Lines written", s.lines.toLocaleString("en-IN")], ["Times run", s.runs.toLocaleString("en-IN")]];
  return (
    <>
      {staff && <BackToManage href="/labs" />}
      <PageHeader title="Labs" art={<RoadArt name="robot" />} lead="Write code and run it right here. There's nothing to install."></PageHeader>
      <div className={cx("grid grid-cols-[minmax(0,1fr)] items-start gap-x-10 gap-y-10", !staff && "lg:grid-cols-[minmax(0,1fr)_20rem]")}>
        <div className="space-y-10">
          {last && <Panel className="flex flex-wrap items-center gap-4 p-5 sm:p-6"><LangMark lang={last.lang} className="size-14 text-xl" /><div className="min-w-0 flex-1 basis-44"><p className="text-sm text-muted">Carry on, {fmtAgo(last.at)}</p><h2 className="truncate text-2xl">{last.title}</h2><p className="text-muted">{about(last)}</p></div><LinkButton href={`/labs/${last.id}`} className="max-sm:w-full">Open<ArrowRight aria-hidden /></LinkButton></Panel>}
          {problems.length > 0 && <Section title="From your teacher" end={<span className="text-sm text-muted">{plural(problems.length, "problem")} to solve</span>}><List>{problems.map((p) => <Row key={p.id} href={`/labs/${p.id}`} lead={<LangMark lang={p.lang} />} title={p.title} sub={[p.where, p.due && `due ${fmtDateTime(p.due)}`].filter(Boolean).join(", ")} end={p.points && <Badge tone="brand">{plural(p.points, "point")}</Badge>} />)}</List></Section>}
          {tasks.length > 0 && <Section title="Practise what you learnt in class"><ul className="grid gap-3 sm:grid-cols-2">{tasks.map((t) => <li key={t.day}><Link href={`/labs/new?class=${t.class}&day=${t.day}`} className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-brand"><span className="text-sm text-muted">{t.where}</span><span className="mt-0.5 font-semibold">{t.title}</span><span className="mt-2 flex-1">{t.text}</span><span className="mt-3 flex items-center gap-1.5 font-medium text-brand-strong">Try it in {langOf(t.lang)!.name}<ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" /></span></Link></li>)}</ul></Section>}
          <Section title="Start something new"><ul className={GRID}>{LANGS.slice(0, 6).map((l) => <Pick key={l.key} lang={l} />)}</ul><details className="mt-3"><summary className="inline-flex min-h-11 cursor-pointer items-center rounded-lg px-2 font-medium text-brand-strong hover:bg-brand-soft">{LANGS.length - 6} more languages</summary><ul className={cx("mt-2", GRID)}>{LANGS.slice(6).map((l) => <Pick key={l.key} lang={l} />)}</ul></details></Section>
          {marked.length > 0 && <Section title="Marked"><List>{marked.map((m) => <Row key={m.id} href={`/labs/${m.id}`} lead={<LangMark lang={m.lang} />} title={m.title} sub={`${m.passed} of ${m.total} tests passed${m.passed < m.total && !m.closed ? ", you can still improve it" : ""}`} end={m.grade !== null && m.points ? <span className="num"><span className={cx("text-lg font-semibold", m.grade === m.points && "text-brand-strong")}>{m.grade}</span><span className="text-muted"> of {m.points}</span></span> : <span className="text-sm text-muted">{m.points ? "With your teacher" : ""}</span>} />)}</List></Section>}
          {work.length > 1 && <Section title="Your programs"><List>{work.slice(1).map((w) => <Row key={w.id} href={`/labs/${w.id}`} lead={<LangMark lang={w.lang} />} title={w.title} sub={about(w)} end={<span className="text-sm text-muted">{w.points !== null && <span className="num block font-semibold text-ink">{w.points} of 10</span>}{fmtAgo(w.at)}</span>} />)}</List></Section>}
        </div>
        {!staff && <aside className="lg:sticky lg:top-9">
          <Panel className="p-5 sm:p-6">
            <h2>Your coding</h2>
            <p className="mt-3"><span className="num block text-4xl font-semibold [font-stretch:112%]">{spent(s.today)}</span><span className="text-muted">today</span></p>
            <dl className="my-5 grid grid-cols-2 gap-x-4 gap-y-4 border-y border-line py-5">{facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-sm text-muted">{k}</dt><dd className="num text-xl font-semibold">{v}</dd></div>)}</dl>
            <CodingDays days={days} today={today} />
            <p className="mt-4">{s.month ? `You coded on ${plural(s.month, "day")} of the last 30.` : "Code for a minute and today's square fills in."}</p>
            {top.length > 0 && <ul className="mt-5 space-y-3 border-t border-line pt-5">{top.map(([k, v]) => <li key={k}><span className="mb-1 flex justify-between gap-3"><span className="font-medium">{langOf(k)?.name ?? k}</span><span className="num text-muted">{spent(v)}</span></span><Meter value={(v / s.total) * 100} label={`${langOf(k)?.name ?? k}, ${spent(v)}`} /></li>)}</ul>}
          </Panel>
        </aside>}
      </div>
    </>
  );
}
