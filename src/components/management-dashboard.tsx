import { greeting } from "@/components/home";
import { DayBars } from "@/components/home-cards";
import Link from "@/components/link";
import { Avatar, Badge, Choices, DateTile, Empty, LinkButton, List, Meter, PageHeader, Panel, Row, Section, TableWrap, td, th } from "@/components/ui";
import { plural } from "@/lib/format";
import type { ReadyUser } from "@/lib/session";
import { managementHome } from "@/server/management";

type Tab = "teachers" | "students";
const more = (href: string, label: string) => <Link href={href} className="rounded-lg px-2 py-1.5 font-medium text-brand-strong hover:bg-brand-soft">{label}</Link>;
const PHASE = { open: ["brand", "Open"], upcoming: ["gold", "Coming up"], closed: ["neutral", "Finished"], draft: ["neutral", "Draft"] } as const;

/** Management's home: one look at the teachers, one at the students. Nothing here changes anything. */
export async function ManagementHome({ user, tab, teacher }: { user: ReadyUser; tab: Tab; teacher: string }) {
  const d = await managementHome(user, teacher), { one } = d, url = (view: Tab, who = one?.id ?? "") => `/dashboard?${new URLSearchParams({ view, ...(who && { teacher: who }) })}`;
  const share = (n: number) => (d.papers ? Math.round((n / d.papers) * 100) : 0), score = (n: number | null) => (n === null ? "None yet" : `${n}%`);
  const facts: [string, string | number][] = tab === "teachers"
    ? [one ? ["Students", d.students] : ["Teachers", d.teachers.length], ["Classes", d.classes], ["Exam papers handed in", d.papers], ["Live classes held", d.live]]
    : [["Students", d.students], ["Practised this week", `${d.practised} of ${d.tracked}`], ["Exam average", score(d.average)], ["Exams open now", d.open]];
  return (
    <>
      <PageHeader title={one ? one.name : greeting(user.name)} lead={one ? "How this teacher's classes are going." : "How the institute is going. Numbers cover the last 30 days."}>
        {one ? <LinkButton variant="secondary" href={`/dashboard?view=${tab}`}>Everyone</LinkButton> : d.waiting > 0 && <LinkButton href="/admin/people">{plural(d.waiting, "teacher")} waiting</LinkButton>}
      </PageHeader>
      <div className="mb-6"><Choices label="Show" items={[{ href: url("teachers"), label: one ? "Teaching" : "Teachers", on: tab === "teachers" }, { href: url("students"), label: "Students", on: tab === "students" }]} /></div>
      <Panel className="mb-10 p-5 sm:p-6"><dl className="grid grid-cols-2 gap-x-5 gap-y-6 md:grid-cols-4">{facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end"><dt className="text-muted">{k}</dt><dd className="num text-2xl font-semibold [font-stretch:112%] sm:text-3xl">{v}</dd></div>)}</dl></Panel>

      {tab === "teachers" ? <>
        {!one && <div className="mb-10"><Section title="Teachers">{d.teachers.length ? <>
          <List className="sm:hidden">{d.teachers.map((t) => <Row key={t.id} href={url("teachers", t.id)} lead={<Avatar name={t.name} photo={t.photo} />} title={t.name} sub={`${plural(t.classes, "class", "classes")}, ${plural(t.students, "student")}`} end={t.average !== null && <span className="num font-semibold">{t.average}%</span>} />)}</List>
          <div className="max-sm:hidden"><TableWrap pin><thead><tr>{["Teacher", "Classes", "Students", "Exams", "Live classes", "Work given", "Exam average"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{d.teachers.map((t) => <tr key={t.id}>
            <th scope="row" className={`${td} text-left font-medium`}><Link href={url("teachers", t.id)} className="flex min-h-11 items-center gap-3 hover:text-brand-strong"><Avatar name={t.name} photo={t.photo} className="size-9 text-sm" />{t.name}</Link></th>
            {[t.classes, t.students, t.exams, t.live, t.shared].map((n, i) => <td key={i} className={`${td} num ${n ? "" : "text-muted"}`}>{n}</td>)}
            <td className={td}>{t.average === null ? <span className="text-muted">None yet</span> : <span className="flex items-center gap-3"><span className="num w-10 font-semibold">{t.average}%</span><span className="w-20"><Meter value={t.average} label={`${t.average}% average`} /></span></span>}</td>
          </tr>)}</tbody></TableWrap></div>
        </> : <Empty title="No teachers yet">Teachers show up here once they are let in.</Empty>}</Section></div>}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <Section title="Exam papers handed in"><Panel className="p-5 sm:p-6"><DayBars days={d.days} /></Panel></Section>
          <Section title="Latest exams">{d.exams.length ? <List>{d.exams.map((e) => <Row key={e.id} lead={<DateTile date={new Date(e.at)} />} title={e.title} sub={[!one && e.teacher, e.papers ? plural(e.papers, "paper") : "No papers yet"].filter(Boolean).join(", ")} end={e.average === null ? <Badge tone={PHASE[e.phase][0]}>{PHASE[e.phase][1]}</Badge> : <span className="num font-semibold">{e.average}%</span>} />)}</List> : <Empty title="No exams yet" />}</Section>
        </div>
      </> : <>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <Section title="Could use a hand">{d.low.length ? <List>{d.low.slice(0, 6).map((s) => <Row key={s.id} href={`/classes/${s.classId}/people/${s.id}`} lead={<Avatar name={s.name} photo={s.photo} />} title={s.name} sub={`${s.className}, ${plural(s.exams, "exam")}`} end={<Badge tone="danger">{s.average}% average</Badge>} />)}</List> : <Empty title="Nobody is falling behind">A student shows up here when two or more exams average below 50%.</Empty>}</Section>
          <Section title="Quiet this week" end={d.quiet.length > 6 && more("/students?show=quiet", `All ${d.quiet.length}`)}>{d.quiet.length ? <List>{d.quiet.slice(0, 6).map((s) => <Row key={s.id} href={`/classes/${s.classId}/people/${s.id}`} lead={<Avatar name={s.name} photo={s.photo} />} title={s.name} sub={s.className} />)}</List> : <Empty title="Everyone practised this week" />}</Section>
          <Section title="Practising the most" end={more("/students", "All students")}>{d.keen.length ? <List>{d.keen.map((s) => <Row key={s.id} href={`/classes/${s.classId}/people/${s.id}`} lead={<Avatar name={s.name} photo={s.photo} />} title={s.name} sub={s.className} end={<span className="num text-muted">{s.week} solved</span>} />)}</List> : <Empty title="No practice yet this week" />}</Section>
          <Section title="Exam scores"><Panel className="p-5 sm:p-6">{d.papers ? <ul className="space-y-5">{d.bands.map((b) => <li key={b.label}><p className="mb-2 flex justify-between gap-3"><span className="font-medium">{b.label}</span><span className="num text-muted">{plural(b.count, "paper")}</span></p><Meter value={share(b.count)} label={`${b.label}: ${share(b.count)}%`} /></li>)}</ul> : <p className="text-muted">Scores show up here once exams are handed in.</p>}</Panel></Section>
        </div>
      </>}
    </>
  );
}
