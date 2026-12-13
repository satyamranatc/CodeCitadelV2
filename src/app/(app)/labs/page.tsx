import type { Metadata } from "next";
import { ArrowRight } from "@/components/icons";
import { CodingDays, LangMark } from "@/components/lab-bits";
import Link from "@/components/link";
import { Avatar, Empty, List, Meter, PageHeader, Panel, Row, Section, TableWrap, td, th } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { unlockOf } from "@/server/unlock";
import { dayKey, fmtAgo, fmtDateTime, fmtDay, plural } from "@/lib/format";
import { LANGS, labStats, langOf, spent } from "@/lib/labs";
import { labDays, labProblems, labStudents, labTasks, labWork, openLabs } from "@/server/labs";
export const metadata: Metadata = { title: "Labs" };

const Pick = ({ lang: l }: { lang: (typeof LANGS)[number] }) => (
  <li><Link href={`/labs/new?lang=${l.key}`} className="group flex min-h-18 items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition-[border-color,translate] duration-150 hover:-translate-y-0.5 hover:border-brand active:translate-y-0"><LangMark lang={l.key} className="size-12 text-lg" /><span className="min-w-0 leading-snug"><span className="block font-semibold group-hover:text-brand-strong">{l.name}</span><span className="block text-sm text-muted max-sm:hidden">{l.about}</span></span></Link></li>
);

export default async function Labs() {
  const user = await openLabs();
  if (!user) return <><PageHeader title="Labs" /><Empty title="Labs is closed during your exam">It opens again as soon as you submit.</Empty></>;
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) {
    const work = await labProblems(user);
    return <><PageHeader title="Labs" />{work.length > 0 && <Section title="Problems from your teacher" className="mb-8"><List>{work.map((p) => <Row key={p.id} href={`/labs/${p.id}`} lead={<LangMark lang={p.lang} />} title={p.title} sub={[p.where, p.due && `due ${fmtDateTime(p.due)}`].filter(Boolean).join(", ")} />)}</List></Section>}<Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Labs" /></Panel></>;
  }
  const staff = user.role !== "student", [days, work, tasks, students, problems] = await Promise.all([labDays(user.id), labWork(user), labTasks(user), staff ? labStudents(user) : [], labProblems(user)]);
  const today = dayKey(new Date()), s = labStats(days, today), top = s.langs.filter(([, v]) => v >= 60).slice(0, 4), grid = "grid grid-cols-2 gap-3 xl:grid-cols-3";
  const facts: [string, string | number][] = [["This week", spent(s.week)], ["Days in a row", s.streak], ["Lines written", s.lines.toLocaleString("en-IN")], ["Times run", s.runs.toLocaleString("en-IN")]];
  return (
    <>
      <PageHeader title="Labs" lead="Write code and run it right here. There's nothing to install." />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-10">
          {problems.length > 0 && <Section title="Problems to solve"><List>{problems.map((p) => <Row key={p.id} href={`/labs/${p.id}`} lead={<LangMark lang={p.lang} />} title={p.title} sub={[p.where, p.due && `due ${fmtDateTime(p.due)}`].filter(Boolean).join(", ")} end={p.points && <span className="text-sm text-muted">{plural(p.points, "point")}</span>} />)}</List></Section>}
          <Section title="Start something new"><ul className={grid}>{LANGS.slice(0, 6).map((l) => <Pick key={l.key} lang={l} />)}</ul><details className="mt-3"><summary className="inline-flex min-h-11 cursor-pointer items-center rounded-lg px-2 font-medium text-brand-strong hover:bg-brand-soft">{LANGS.length - 6} more languages</summary><ul className={`mt-2 ${grid}`}>{LANGS.slice(6).map((l) => <Pick key={l.key} lang={l} />)}</ul></details></Section>
          {tasks.length > 0 && <Section title="Practise what you learnt in class"><ul className="grid gap-3 sm:grid-cols-2">{tasks.map((t) => <li key={t.day}><Link href={`/labs/new?class=${t.class}&day=${t.day}`} className="group flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-brand"><span className="text-sm text-muted">{t.where}</span><span className="mt-0.5 font-semibold">{t.title}</span><span className="mt-2 flex-1">{t.text}</span><span className="mt-3 flex items-center gap-1.5 font-medium text-brand-strong">Try it in {langOf(t.lang)!.name}<ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" /></span></Link></li>)}</ul></Section>}
          {work.length > 0 && <Section title="Your programs"><List>{work.map((w) => <Row key={w.id} href={`/labs/${w.id}`} lead={<LangMark lang={w.lang} />} title={w.title} sub={[langOf(w.lang)?.name, w.seconds >= 60 && spent(w.seconds), w.runs > 0 && `run ${plural(w.runs, "time")}`].filter(Boolean).join(", ")} end={<span className="text-sm text-muted">{fmtAgo(w.at)}</span>} />)}</List></Section>}
        </div>
        <aside className="lg:sticky lg:top-9">
          <Panel className="p-5 sm:p-6">
            <h2>Your coding</h2>
            <p className="mt-3"><span className="num block text-4xl font-semibold [font-stretch:112%]">{spent(s.today)}</span><span className="text-muted">today</span></p>
            <dl className="my-5 grid grid-cols-2 gap-x-4 gap-y-4 border-y border-line py-5">{facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-sm text-muted">{k}</dt><dd className="num text-xl font-semibold">{v}</dd></div>)}</dl>
            <CodingDays days={days} today={today} />
            <p className="mt-4">{s.month ? `You coded on ${plural(s.month, "day")} of the last 30.` : "Code for a minute and today's square fills in."}</p>
            {top.length > 0 && <ul className="mt-5 space-y-3 border-t border-line pt-5">{top.map(([k, v]) => <li key={k}><span className="mb-1 flex justify-between gap-3"><span className="font-medium">{langOf(k)?.name ?? k}</span><span className="num text-muted">{spent(v)}</span></span><Meter value={(v / s.total) * 100} label={`${langOf(k)?.name ?? k}, ${spent(v)}`} /></li>)}</ul>}
          </Panel>
        </aside>
      </div>
      {staff && <Section title={user.role === "admin" ? "Students" : "Your students"} className="mt-12"><p className="-mt-2 mb-4 text-muted">Practice in the last 30 days. Their code stays private to them.</p>{students.length ? <TableWrap pin><thead><tr>{["Student", "Time", "Days coded", "Lines written", "Times run", "Mostly in", "Last coded"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{students.map((p) => <tr key={p.id}><th scope="row" className={`${td} text-left font-medium`}><span className="flex items-center gap-3"><Avatar name={p.name} photo={p.photo} className="size-8 text-xs" />{p.name}</span></th><td className={`${td} num font-semibold whitespace-nowrap`}>{p.seconds ? spent(p.seconds) : "None yet"}</td><td className={`${td} num`}>{p.days} of 30</td><td className={`${td} num`}>{p.lines}</td><td className={`${td} num`}>{p.runs}</td><td className={td}>{p.lang ? langOf(p.lang)?.name : ""}</td><td className={`${td} whitespace-nowrap`}>{p.last ? (p.last === today ? "Today" : fmtDay(p.last)) : ""}</td></tr>)}</tbody></TableWrap> : <Empty title="No students yet">Their practice shows up here once they join your class.</Empty>}</Section>}
    </>
  );
}
