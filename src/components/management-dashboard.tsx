import { greeting } from "@/components/home";
import { DayBars } from "@/components/home-cards";
import { ArrowRight, Share } from "@/components/icons";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { pageUrl, TeacherPicker } from "@/components/teacher-picker";
import { Avatar, Badge, DateTile, Empty, LinkButton, List, Meter, PageHeader, Panel, Ring, Row, Section, type Tone } from "@/components/ui";
import { plural } from "@/lib/format";
import type { ReadyUser } from "@/lib/session";
import { today } from "@/server/attendance";
import { listClasses } from "@/server/classes";
import { attendanceHome, managementHome, teacherList } from "@/server/management";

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
    [d.waiting, "Teachers waiting to be let in", "Approve them to let them work", "/admin/people", "bg-warn-soft text-warn"], [missed.length, "Classes without attendance today", missed.map((x) => `${x.name}, ${x.teacher}`).slice(0, 2).join("; "), "/attendance", "bg-warn-soft text-warn"],
    [att.calls.length, "Students missing class", "Three in a row, or below 75%", "/attendance", "bg-danger-soft text-danger"], [d.low.length, "Students low in exams", "Below 50% over two exams or more", "/exams", "bg-danger-soft text-danger"], [d.quiet.length, "Students who didn't practise", "Nothing in the last seven days", "/students?show=quiet", "bg-brand-soft text-brand-strong"],
  ] as [number, string, string, string, string][]).filter(([n]) => n > 0);
  return (
    <>
      <PageHeader title={greeting(user.name)} lead="How the institute is doing, teacher by teacher."><LinkButton href="/share"><Share />Share with students</LinkButton></PageHeader>
      {three}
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

const ExamList = ({ exams, teacher }: { exams: Home["exams"]; teacher?: boolean }) => exams.length
  ? <List>{exams.map((e) => <Row key={e.id} lead={<DateTile date={new Date(e.at)} />} title={e.title} sub={[teacher && e.teacher, e.subject, e.papers ? plural(e.papers, "paper") : "No papers in 30 days"].filter(Boolean).join(", ")} end={e.average === null ? <Badge tone={PHASE[e.phase][0]}>{PHASE[e.phase][1]}</Badge> : <span className="flex w-28 items-center gap-3 sm:w-40"><span className="flex-1"><Meter value={e.average} label={`${e.average}% average`} /></span><span className="num w-10 font-semibold">{e.average}%</span></span>} />)}</List>
  : <Empty title="No exams yet" />;

/** Exams for management: how they went, never the papers themselves. */
export async function ManagementExams({ user, teacher }: { user: ReadyUser; teacher: string }) {
  const [d, teachers] = await Promise.all([managementHome(user, teacher), teacherList()]), share = (n: number) => (d.papers ? Math.round((n / d.papers) * 100) : 0);
  return (
    <>
      <PageHeader title="Exams" art={<RoadArt name="target" />} lead="How exams went in the last 30 days, for everyone or one teacher." />
      <div className="mb-6"><TeacherPicker teachers={teachers} on={d.one?.id ?? ""} url={(t) => pageUrl("/exams", { teacher: t })} /></div>
      <div className="mb-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Section title="How students score"><Panel className="p-5 sm:p-6">{d.papers ? <><p className="mb-6 flex items-center gap-4"><Ring value={d.average ?? 0} className="size-20 text-lg" /><span className="text-muted">Average of {plural(d.papers, "paper")}</span></p><ul className="space-y-4">{d.bands.map((b) => <li key={b.label}><p className="mb-1.5 flex justify-between gap-3 text-sm"><span>{b.label}</span><span className="num text-muted">{plural(b.count, "paper")}</span></p><Meter value={share(b.count)} label={`${b.label}: ${share(b.count)}%`} /></li>)}</ul></> : <p className="text-muted">Scores show up here once exams are handed in.</p>}</Panel></Section>
        <Section title="Low in exams"><HelpList people={d.low.slice(0, 6).map((s) => ({ ...s, sub: `${s.className}, ${plural(s.exams, "exam")}`, mark: `${s.average}% average` }))} tone="danger" empty="Nobody is falling behind" about="A student shows up here when two or more exams average below 50%." /></Section>
      </div>
      <Section title="Exams"><ExamList exams={d.exams} teacher={!d.one} /></Section>
    </>
  );
}

/** Attendance of the whole institute, by day, by teacher and by class. */
export async function ManagementAttendance({ teacher }: { teacher: string }) {
  const d = await attendanceHome(teacher), top = 100, last = d.days.length - 1;
  return (
    <>
      <PageHeader title="Attendance" art={<RoadArt name="table" />} lead="Who comes to class, over the last 30 days." />
      <div className="mb-6"><TeacherPicker teachers={d.teachers} on={d.one?.id ?? ""} url={(t) => pageUrl("/attendance", { teacher: t })} /></div>
      {!d.held ? <Empty title="No attendance taken yet">Numbers show up here once teachers take attendance.</Empty> : <>
        <Panel className="mb-10 grid gap-6 p-5 sm:p-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-10">
          <div className="flex items-center gap-4 lg:flex-col lg:justify-center lg:text-center"><Ring value={d.percent ?? 0} className="size-24 text-xl lg:size-32 lg:text-2xl" /><p className="text-muted">came, in {plural(d.held, "class", "classes")}</p></div>
          <div><h2 className="mb-4 text-base!">Day by day</h2><ol className="flex h-36 items-end gap-1 border-b border-line sm:gap-2">{d.days.map((x, i) => <li key={x.at} tabIndex={0} aria-label={`${new Date(x.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}: ${x.percent === null ? "no class" : `${x.here} of ${x.of} came`}`} className="flex h-full flex-1 flex-col items-center justify-end">{x.percent !== null && <span className="num mb-1 text-xs text-muted max-sm:hidden">{x.percent}%</span>}<span className={`grow-y block w-full max-w-9 rounded-t-md ${x.percent === null ? "bg-line" : i === last ? "bg-brand" : "bg-brand-pale"}`} style={{ height: x.percent === null ? "2px" : `${Math.max(4, (x.percent / top) * 84)}%` }} /></li>)}</ol><p className="mt-2 flex justify-between text-sm text-muted"><span>Two weeks ago</span><span>Today</span></p></div>
        </Panel>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <div className="space-y-10">
            {!d.one && <Section title="By teacher"><List>{d.byTeacher.map((t) => <Row key={t.id} href={`/attendance?teacher=${t.id}`} lead={<Avatar name={t.name} photo={t.photo} />} title={t.name} sub={plural(t.held, "class", "classes") + " marked"} end={<Bar value={t.percent} />} />)}</List></Section>}
            <Section title="By class"><List>{d.byClass.map((c) => <Row key={c.id} href={`/classes/${c.id}/people`} title={c.name} sub={`${plural(c.students, "student")}, ${plural(c.held, "class", "classes")} marked`} end={<Bar value={c.percent} />} />)}</List></Section>
          </div>
          <Section title={d.calls.length ? `Give a call (${d.calls.length})` : "Give a call"}><HelpList people={d.calls.slice(0, 20).map((s) => ({ ...s, sub: s.className, mark: s.missed >= 3 ? `Missed last ${s.missed}` : `${s.percent}% came` }))} tone="warn" empty="Everyone is coming" about="A student shows up here after missing three classes in a row, or coming to less than 75%." /></Section>
        </div>
      </>}
    </>
  );
}
const Bar = ({ value }: { value: number | null }) => value === null ? <span className="text-sm text-muted">None yet</span> : <span className="flex w-28 items-center gap-3 sm:w-36"><span className="flex-1"><Meter value={value} label={`${value}% came`} /></span><span className="num w-10 font-semibold">{value}%</span></span>;
