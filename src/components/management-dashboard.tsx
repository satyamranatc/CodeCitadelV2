import { greeting } from "@/components/home";
import { DayBars } from "@/components/home-cards";
import { ArrowRight, Share } from "@/components/icons";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { Cards, Path, PlaceCard } from "@/components/institute";
import { pageUrl } from "@/components/teacher-picker";
import { Shortcuts } from "@/components/shortcuts";
import { Avatar, Badge, DateTile, Empty, LinkButton, List, Meter, PageHeader, Panel, Ring, Row, Section, type Tone } from "@/components/ui";
import { plural } from "@/lib/format";
import type { ReadyUser } from "@/lib/session";
import { today } from "@/server/attendance";
import { listClasses } from "@/server/classes";
import { attendanceHome, examsReport, managementHome, photosOf } from "@/server/management";

const PHASE = { open: ["brand", "Open"], upcoming: ["gold", "Coming up"], closed: ["neutral", "Finished"], draft: ["neutral", "Draft"] } as const;
type Home = Awaited<ReturnType<typeof managementHome>>;

/** One share out of a hundred, with its name and its number beside the bar. Every management page draws a share this way. */
export function Share100({ label, value }: { label: string; value: number | null }) {
  return <div><p className="mb-1.5 flex justify-between gap-3 text-sm"><span className="text-muted">{label}</span><span className="num font-semibold">{value === null ? <span className="font-normal text-muted">None yet</span> : `${value}%`}</span></p><Meter value={value ?? 0} label={`${label}: ${value === null ? "none yet" : `${value}%`}`} /></div>;
}
/** The three questions management asks about everything: do they come, do they practise, do they score. */
function Three({ came, practising, average, of }: { came: number | null; practising: number | null; average: number | null; of: Home }) {
  const items: [string, string, number | null][] = [["Come to class", "Attendance in 30 days", came], ["Practise", `${of.practised} of ${of.tracked} students this week`, practising], ["Score in exams", `Average of ${plural(of.papers, "paper")}`, average]];
  return <Panel className="mb-10 grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">{items.map(([name, about, v]) => <div key={name} className="flex items-center gap-4 p-5 sm:p-6"><Ring value={v ?? 0} className="size-20 text-lg">{v === null ? <span className="text-muted">–</span> : undefined}</Ring><div className="min-w-0"><h2 className="text-base!">{name}</h2><p className="text-sm text-muted">{about}</p></div></div>)}</Panel>;
}
const HelpList = ({ people, empty, about, tone }: { people: { id: string; name: string; photo?: string; classId: string; sub: string; mark?: string }[]; empty: string; about?: string; tone?: Tone }) => people.length
  ? <List>{people.map((s) => <Row key={s.id + s.classId} href={`/classes/${s.classId}/people/${s.id}`} lead={<Avatar name={s.name} photo={s.photo} />} title={s.name} sub={s.sub} end={s.mark && <Badge tone={tone}>{s.mark}</Badge>} aside={<Link href={`/share?to=${s.id}`} aria-label={`Share something with ${s.name}`} title="Share something useful" className="grid size-11 place-items-center rounded-lg text-brand-strong hover:bg-brand-soft"><Share className="size-5" /></Link>} />)}</List>
  : <Empty title={empty}>{about}</Empty>;

/** Management's home. Three circles, what needs a look today, and every teacher side by side. Opening a teacher shows the same page for them alone. */
export async function ManagementHome({ user, teacher }: { user: ReadyUser; teacher: string }) {
  const [d, att, classes] = await Promise.all([managementHome(user, teacher), attendanceHome(teacher), listClasses(user)]), { one } = d;
  const low = d.low.slice(0, 5).map((s) => ({ ...s, sub: `${s.className}, ${plural(s.exams, "exam")}`, mark: `${s.average}% average` })), calls = att.calls.slice(0, 5).map((s) => ({ ...s, sub: s.className, mark: s.missed >= 3 ? `Missed last ${s.missed}` : `${s.percent}% came` }));
  const three = <Three came={d.came} practising={d.practising} average={d.average} of={d} />, graph = <Section title="Exam papers handed in"><Panel className="p-5 sm:p-6"><DayBars days={d.days} /></Panel></Section>;
  if (one) return (
    <>
      <PageHeader title={one.name} art={<Avatar name={one.name} photo={one.photo} className="size-full! text-xl" />} lead={`${plural(one.classes, "class", "classes")}, ${plural(d.students, "student")}, ${plural(one.live, "live class", "live classes")} in 30 days.`}><LinkButton variant="secondary" href="/dashboard?view=teachers">All teachers</LinkButton></PageHeader>
      {three}
      <nav aria-label={`More about ${one.name}`} className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">{([["Students", "/students"], ["Attendance", "/attendance"], ["Timetable", "/timetable"], ["Exams", "/exams"]] as const).map(([label, path]) => <Link key={path} href={user.role === "admin" && path === "/exams" ? path : `${path}?teacher=${one.id}`} className="group flex min-h-14 items-center justify-between rounded-2xl border border-line bg-surface px-5 font-medium transition-colors hover:bg-sunken">{label}<ArrowRight className="size-5 text-brand-strong transition-transform group-hover:translate-x-1" /></Link>)}</nav>
      <Section title="Classes" className="mb-10">{d.own.length ? <ul className="grid gap-4 md:grid-cols-2">{d.own.map((c) => <li key={c.id}><Link href={`/classes/${c.id}/people`} className="block rounded-2xl border border-line bg-surface p-5 transition-colors hover:bg-sunken"><h3>{c.name}</h3><p className="mb-4 text-sm text-muted">{plural(c.students, "student")}</p><div className="space-y-3"><Share100 label="Come to class" value={c.came} /><Share100 label="Practise" value={c.practising} /></div></Link></li>)}</ul> : <Empty title="No classes yet" />}</Section>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Section title="Low in exams"><HelpList people={low} tone="danger" empty="Nobody is falling behind" about="A student shows up here when two or more exams average below 50%." /></Section>
        <Section title="Missing class"><HelpList people={calls} tone="warn" empty="Everyone is coming" about="A student shows up here after missing three classes in a row, or coming to less than 75%." /></Section>
        {graph}<Section title="Latest exams"><ExamList exams={d.exams.slice(0, 5)} /></Section>
      </div>
    </>
  );
  // What somebody should do today, worst first. Nothing to do means nothing here.
  const missed = (await today(classes)).filter((x) => x.phase === "over" && !x.register && x.students > 0);
  const todo: [n: number, title: string, sub: string, href: string, tone: string][] = ([
    [d.waiting, "Teachers waiting to be let in", "Approve them to let them work", "/admin/people", "bg-warn-soft text-warn"], [missed.length, "Classes without attendance today", missed.map((x) => `${x.name}, ${x.teacher}`).slice(0, 2).join("; "), "/attendance?days=1&view=unmarked", "bg-warn-soft text-warn"],
    [att.away, "Students missing class", "Three in a row, or below 75%", "/attendance?status=call", "bg-danger-soft text-danger"], [d.low.length, "Students low in exams", "Below 50% over two exams or more", "/exams", "bg-danger-soft text-danger"], [d.quiet.length, "Students who didn't practise", "Nothing in the last seven days", "/students?show=quiet", "bg-brand-soft text-brand-strong"],
  ] as [number, string, string, string, string][]).filter(([n]) => n > 0);
  return (
    <>
      <PageHeader title={greeting(user.name)} lead="How the institute is doing, teacher by teacher."><LinkButton href="/share"><Share />Share with students</LinkButton></PageHeader>
      {three}
      <Shortcuts role={user.role} className="mb-10" />
      <div className="mb-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Section title="Needs a look">{todo.length ? <List>{todo.map(([n, title, sub, href, tone]) => <Row key={title} href={href} lead={<span className={`num grid size-11 shrink-0 place-items-center rounded-xl text-lg font-semibold ${tone}`}>{n}</span>} title={title} sub={sub} />)}</List> : <Empty title="All calm today">Nothing is waiting for you.</Empty>}</Section>
        {graph}
      </div>
      <Section title="Teachers">{d.teachers.length ? <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{d.teachers.map((t) => <li key={t.id}><Link href={`/dashboard?view=teachers&teacher=${t.id}`} className="group block h-full rounded-2xl border border-line bg-surface p-5 transition-colors hover:bg-sunken">
        <span className="mb-5 flex items-center gap-3"><Avatar name={t.name} photo={t.photo} className="size-12 text-base" /><span className="min-w-0 flex-1 leading-snug"><span className="block truncate font-semibold">{t.name}</span><span className="block text-sm text-muted">{plural(t.classes, "class", "classes")}, {plural(t.students, "student")}</span></span><ArrowRight className="size-5 shrink-0 text-brand-strong transition-transform group-hover:translate-x-1" /></span>
        <div className="space-y-3.5"><Share100 label="Come to class" value={t.came} /><Share100 label="Practise" value={t.practising} /><Share100 label="Score in exams" value={t.average} /></div>
        <p className="num mt-4 border-t border-line pt-3 text-sm text-muted">{plural(t.live, "live class", "live classes")}, {plural(t.exams, "exam")}, {t.shared} homework in 30 days</p>
      </Link></li>)}</ul> : <Empty title="No teachers yet">Teachers show up here once they are let in.</Empty>}</Section>
    </>
  );
}

type Exams = Awaited<ReturnType<typeof examsReport>>;
const ExamList = ({ exams }: { exams: Exams["exams"] }) => exams.length
  ? <List>{exams.map((e) => <Row key={e.id} lead={<DateTile date={new Date(e.at)} />} title={e.title} sub={[e.subject, e.papers ? plural(e.papers, "paper") : e.phase !== "upcoming" && "no papers in 30 days"].filter(Boolean).join(", ")} end={e.average === null ? <Badge tone={PHASE[e.phase][0]}>{PHASE[e.phase][1]}</Badge> : <Score value={e.average} />} />)}</List>
  : <Empty title="No exams yet" />;
const Score = ({ value }: { value: number }) => <span className="flex w-24 items-center gap-3 sm:w-40"><span className="flex-1 max-sm:hidden"><Meter value={value} tone={value < 50 ? "danger" : "brand"} label={`${value}% average`} /></span><span className={`num w-full text-right font-semibold sm:w-10 ${value < 50 ? "text-danger" : ""}`}>{value}%</span></span>;

/** Exams for management, one step at a time: every teacher, their classes, then one class with its exams and students. How they went, never the papers themselves. */
export async function ManagementExams({ teacher, cls }: { teacher: string; cls: string }) {
  const d = await examsReport(teacher, cls), share = (n: number) => (d.papers ? Math.round((n / d.papers) * 100) : 0), url = (t?: string, c?: string) => pageUrl("/exams", { teacher: t, class: c });
  const foot = (p: { papers: number; open: number }) => `${p.papers ? `${plural(p.papers, "paper")} handed in` : "No papers yet"}${p.open ? `, ${p.open} open now` : ""}`;
  const photos = await photosOf([...d.students, ...d.low.slice(0, 6)].map((s) => s.id));
  return (
    <>
      <PageHeader title="Exams" art={<RoadArt name="target" />} lead="How exams went in the last 30 days. Open a teacher, then a class." />
      {d.teacher && <Path steps={[["All teachers", url()], [d.teacher.name, url(d.teacher.id)], ...(d.cls ? [[d.cls.name, url(d.teacher.id, d.cls.id)] as [string, string]] : [])]} />}
      <Panel className="mb-10 grid gap-6 p-5 sm:p-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-12">
        <div className="flex items-center gap-5"><Ring value={d.average ?? 0} className="size-24 text-xl">{d.average === null ? <span className="text-muted">–</span> : undefined}</Ring><div><p className="font-medium">{d.average === null ? "No scores yet" : "Average score"}</p><p className="num text-sm text-muted">{plural(d.papers, "paper")} from {plural(d.given, "exam")}</p>{d.open > 0 && <p className="num text-sm text-brand-strong">{d.open} open now</p>}</div></div>
        {d.papers > 0 && <ul className="grid gap-4 sm:grid-cols-3 sm:gap-6">{d.bands.map((b) => <li key={b.label}><p className="mb-1.5 flex justify-between gap-3 text-sm"><span>{b.label}</span><span className="num text-muted">{plural(b.count, "paper")}</span></p><Meter value={share(b.count)} label={`${b.label}: ${share(b.count)}%`} /></li>)}</ul>}
      </Panel>
      {!d.teacher ? <Section title="Teachers" className="mb-10">{d.teachers.length ? <Cards>{d.teachers.map((t) => <PlaceCard key={t.id} person id={t.id} name={t.name} photo={t.photo} href={url(t.id)} sub={`${plural(t.exams, "exam")} in 30 days`} foot={foot(t)}><Share100 label="Average score" value={t.average} /></PlaceCard>)}</Cards> : <Empty title="No teachers yet" />}</Section>
        : !d.cls ? <>
          <Section title="Classes" className="mb-10">{d.classes.length ? <Cards>{d.classes.map((c) => <PlaceCard key={c.id} id={c.id} name={c.name} href={url(d.teacher!.id, c.id)} sub={`${plural(c.students, "student")}, ${plural(c.exams, "exam")}`} foot={foot(c)}><Share100 label="Average score" value={c.average} /></PlaceCard>)}</Cards> : <Empty title="No classes yet" />}</Section>
          {d.others.length > 0 && <Section title="Not for one class" className="mb-10"><ExamList exams={d.others} /></Section>}
        </> : <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <Section title="Exams">{d.exams.length ? <ExamList exams={d.exams} /> : <Empty title="No exams for this class yet" />}</Section>
          <Section title="Students">{d.students.length ? <List>{d.students.map((s) => <Row key={s.id} href={`/classes/${d.cls!.id}/people/${s.id}`} lead={<Avatar name={s.name} photo={photos.get(s.id)} />} title={s.name} sub={d.given ? `Took ${s.taken} of ${plural(d.given, "exam")}` : "No exam in 30 days"} end={s.average === null ? <span className="text-sm text-muted">No score</span> : <Score value={s.average} />} />)}</List> : <Empty title="No students yet" />}</Section>
        </div>}
      {!d.cls && <Section title="Low in exams"><HelpList people={d.low.slice(0, 6).map((s) => ({ ...s, photo: photos.get(s.id), sub: `${s.className}, ${plural(s.exams, "exam")}`, mark: `${s.average}% average` }))} tone="danger" empty="Nobody is falling behind" about="A student shows up here when two or more exams average below 50%." /></Section>}
    </>
  );
}
