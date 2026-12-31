import { addDays, atNoon, LOW, type Mark } from "@/lib/attendance";
import { monthOf, sheetUrl } from "@/lib/attendance-sheet";
import { isNarrowed, oldest, PERIODS, viewUrl, type AttendanceView } from "@/lib/attendance-view";
import { dayParts, fmtDay, plural } from "@/lib/format";
import { attendanceReport, photosOf, type AttendanceReport, type AttendanceStudent } from "@/server/management";
import { AttendanceFilters, OneDay } from "./attendance-filters";
import { ArrowRight, ChevronLeft, ChevronRight, Share } from "./icons";
import Link from "./link";
import { Roll, RollBar } from "./management/charts";
import { RoadArt } from "./roadmap-art";
import { Avatar, Badge, Choices, cx, Empty, FIRST, LinkButton, List, Meter, PageHeader, Panel, Ring, Row, type Tone } from "./ui";

type To = (change?: Partial<AttendanceView>) => string;
const MARK: Record<Mark, [string, Tone]> = { offline: ["Offline", "brand"], present: ["Offline", "brand"], late: ["Late", "warn"], online: ["Online", "gold"], absent: ["Absent", "danger"], off: ["Off", "neutral"] };
const many = (n: number) => n.toLocaleString("en-IN"), day = (d: string) => fmtDay(atNoon(d));

/** Attendance of the whole institute. First the answer in one look, then the people and classes behind each number. */
export async function ManagementAttendance({ view: asked, today }: { view: AttendanceView; today: string }) {
  const d = await attendanceReport(asked), view = { ...asked, teacher: d.teacher?.id ?? "", cls: d.cls?.id ?? "" }, to: To = (change) => viewUrl(view, change);
  const single = view.days === 1, nobody = Boolean(view.q) && !d.students.length;
  return (
    <>
      <PageHeader title="Attendance" art={<RoadArt name="table" />} lead="Who comes to class, who is staying away, and where attendance wasn't marked.">{d.any && <LinkButton variant="secondary" href={sheetUrl({ month: monthOf(d.to), teacher: view.teacher, cls: view.cls })}>Open the month sheet</LinkButton>}</PageHeader>
      {!d.any ? <Empty title="No classes yet">Attendance shows up here once teachers have classes and mark who came.</Empty> : <>
        <div className="mb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <Choices label="Period" items={PERIODS.map((p) => ({ href: to({ days: p.days, day: "", status: p.days === 1 && view.status === "call" ? "" : view.status }), label: p.label, on: view.days === p.days && !view.day }))} />
            {isNarrowed(view) && <LinkButton variant="quiet" href="/attendance" scroll={false}>Clear filters</LinkButton>}
          </div>
          <AttendanceFilters view={view} teachers={d.teachers.map(({ id, name }) => ({ id, name }))} classes={d.options} />
        </div>
        {single && <DayStep view={view} today={today} to={to} />}
        {nobody ? <Empty title="No student found" action={<LinkButton variant="secondary" href={to({ q: "" })}>Clear the search</LinkButton>}>Try part of the name or roll number{(view.teacher || view.cls) && ", or look in all classes"}.</Empty> : <><Glance d={d} view={view} to={to} /><Behind d={d} view={view} to={to} /></>}
      </>}
    </>
  );
}

/** From one day to the next, for when somebody asks "what about Monday?". */
function DayStep({ view, today, to }: { view: AttendanceView; today: string; to: To }) {
  const at = view.day || today, p = dayParts(atNoon(at)), box = "grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface";
  const arrow = (n: 1 | -1) => { const next = addDays(at, n), I = n < 0 ? ChevronLeft : ChevronRight; return next < oldest(today) || next > today ? <span aria-hidden className={cx(box, "opacity-40")}><I className="size-5" /></span> : <Link scroll={false} href={to({ days: 1, day: next === today ? "" : next })} aria-label={n < 0 ? "Earlier day" : "Later day"} className={cx(box, "transition-[background-color,scale] hover:bg-sunken active:scale-95")}><I className="size-5" /></Link>; };
  return <div className="mb-4 flex flex-wrap items-center gap-3">{arrow(-1)}<h2 className="px-1 text-center" aria-live="polite">{at === today ? "Today" : p.weekday}, {p.day} {p.month}</h2>{arrow(1)}<span className="sm:ml-auto"><OneDay view={view} today={today} /></span></div>;
}

/** The answer in one look: how many came, how it moved, and three things that may need somebody. */
function Glance({ d, view, to }: { d: AttendanceReport; view: AttendanceView; to: To }) {
  const single = view.days === 1, up = d.change;
  const tiles: [n: number, label: string, sub: string, href: string, tone: string][] = [
    single ? [d.absent, "Absent", d.absent ? "Missed a class on this day" : d.held ? "Nobody missed a class" : "Nothing marked", to({ view: "students", status: "absent" }), "text-danger"]
      : [d.calls, d.calls === 1 ? "Student to call" : "Students to call", `Missed three in a row, or came below ${LOW}%`, to({ view: "students", status: "call" }), "text-danger"],
    [d.low, d.low === 1 ? "Low class" : "Low classes", `Fewer than ${LOW}% came`, to({ view: "classes", status: "low" }), "text-danger"],
    [d.missing, "Not marked", single ? "Classes without attendance" : "Class days without attendance", to({ view: "unmarked", status: "" }), "text-warn"],
  ];
  return (
    <section aria-label="At a glance" className="mb-10">
      <Panel className={cx("grid gap-6 p-5 sm:p-6", !single && "lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10")}>
        <div className={cx("flex items-center gap-5", !single && "lg:flex-col lg:justify-center lg:gap-3 lg:text-center")}>
          <Ring value={d.percent ?? 0} className="size-24 text-xl lg:size-32 lg:text-2xl">{d.percent === null ? <span className="text-muted">–</span> : undefined}</Ring>
          <div className="min-w-0">{d.percent === null ? <p className="font-medium">No attendance marked</p> : <>
            <p className="num font-medium">{many(d.here)} of {many(d.of)} came</p>
            <p className="num text-sm text-muted">In {plural(d.held, "class", "classes")}</p>
            <Roll of={d.split} className={cx("mt-1.5", !single && "lg:justify-center")} />
            {up !== null && <p className={cx("num mt-1 text-sm", up < 0 ? "text-danger" : up > 0 ? "text-brand-strong" : "text-muted")}>{up === 0 ? "Same as" : `${plural(Math.abs(up), "point")} ${up > 0 ? "up on" : "down on"}`} the {view.days} days before</p>}
          </>}</div>
        </div>
        {!single && <Bars d={d} to={to} />}
      </Panel>
      <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">{tiles.map(([n, label, sub, href, tone]) => (
        <li key={label}><Link href={`${href}#list`} className="group flex h-full items-center gap-4 rounded-2xl border border-line bg-surface px-5 py-4 transition-colors hover:bg-sunken sm:items-start">
          <span className="flex min-w-0 flex-1 items-center gap-4 sm:block"><span className={cx("num block min-w-12 text-3xl font-semibold [font-stretch:112%]", n > 0 ? tone : "text-muted")}>{n}</span><span className="block min-w-0"><span className="block font-medium">{label}</span><span className="block text-sm text-muted">{sub}</span></span></span>
          <ArrowRight aria-hidden className="size-5 shrink-0 text-brand-strong transition-transform group-hover:translate-x-1" />
        </Link></li>
      ))}</ul>
    </section>
  );
}
/** How many came, day by day. A bar opens its day. Over 90 days each bar is a week. */
function Bars({ d, to }: { d: AttendanceReport; to: To }) {
  const last = d.chart.length - 1, weeks = d.chart.some((x) => x.from !== x.to);
  return (
    <div className="min-w-0"><h2 className="mb-6 text-base!">{weeks ? "Week by week" : "Day by day"}</h2>
      <ol className={cx("flex h-32 items-end border-b border-line lg:h-36", last > 20 ? "gap-0.5 sm:gap-1" : "gap-1.5 sm:gap-3")}>{d.chart.map((x, i) => {
        const when = x.from === x.to ? day(x.from) : `${day(x.from)} to ${day(x.to)}`, said = x.percent === null ? "no attendance" : `${x.percent}%, ${x.here} of ${x.of} came`;
        const bar = <span className={cx("grow-y block w-full rounded-t-sm transition-colors", x.percent === null ? "bg-line" : "bg-brand-mid group-hover:bg-brand")} style={{ height: x.percent === null ? "3px" : `${Math.max(x.percent, 3)}%` }} />;
        return <li key={x.from} className="group relative flex h-full max-w-14 flex-1 items-end">
          {x.percent !== null && !weeks ? <Link scroll={false} href={to({ days: 1, day: x.from === d.today ? "" : x.from, status: "" })} aria-label={`${when}: ${said}`} className="flex size-full items-end">{bar}</Link> : <span role="img" aria-label={`${when}: ${said}`} className="flex size-full items-end">{bar}</span>}
          <span aria-hidden className={cx("num pointer-events-none absolute bottom-full z-10 mb-1 w-max rounded-md bg-ink px-2 py-1 text-sm text-bg opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100", i > last / 2 ? "right-0" : "left-0")}>{when}: {said}</span>
        </li>;
      })}</ol>
      <p className="num mt-2 flex justify-between text-sm text-muted"><span>{day(d.from)}</span><span>Today</span></p>
    </div>
  );
}

/** Who and what the numbers are made of, one list at a time. */
async function Behind({ d, view, to }: { d: AttendanceReport; view: AttendanceView; to: To }) {
  const single = view.days === 1, both = d.byTeacher.length > 1, shown = view.view === "teachers" && !both ? "students" : view.view, count = (n: number) => <span className="num ml-1.5 text-sm text-muted">{n}</span>;
  const tab = (id: AttendanceView["view"], label: string, n: number) => ({ href: to({ view: id, status: "" }), on: shown === id, label: <>{label}{count(n)}</> });
  const some = (status: AttendanceView["status"], label: string, n: number) => ({ href: to({ status }), on: view.status === status, label: <>{label}{count(n)}</> });
  return (
    <section id="list" aria-label="Details" className="scroll-mt-20">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Choices label="Look at" items={[tab("students", "Students", d.students.length), tab("classes", "Classes", d.classes.length), tab("unmarked", "Not marked", d.missing), ...(both ? [tab("teachers", "Teachers", d.byTeacher.length)] : [])]} />
        {shown === "students" && <Choices label="Which students" items={[some("", "Everyone", d.students.length), ...(single ? [] : [some("call", "To call", d.calls)]), some("absent", single ? "Absent" : "Missed a class", d.absent)]} />}
        {shown === "classes" && <Choices label="Which classes" items={[some("", "All", d.classes.length), some("low", `Below ${LOW}%`, d.low)]} />}
      </div>
      {shown === "students" ? <Students d={d} view={view} to={to} /> : shown === "classes" ? <Classes d={d} view={view} to={to} /> : shown === "teachers" ? <Teachers d={d} to={to} /> : <Unmarked d={d} single={single} />}
    </section>
  );
}

async function Students({ d, view, to }: { d: AttendanceReport; view: AttendanceView; to: To }) {
  const rows = d.students.filter((s) => (view.status === "call" ? s.call : view.status === "absent" ? s.absent > 0 : true)), pages = Math.max(1, Math.ceil(rows.length / FIRST)), page = Math.min(view.page, pages), shown = rows.slice((page - 1) * FIRST, page * FIRST);
  if (!rows.length) return !d.students.length ? <Empty title="No students here yet">Students show up here once they join a class.</Empty> : !d.held ? <Empty title="No attendance marked">Nothing was saved for this choice, so nobody can be counted as absent.</Empty>
    : view.status === "call" ? <Empty title="Nobody needs a call">A student shows up here after missing three classes in a row, or coming to less than {LOW}%.</Empty> : <Empty title="Nobody was absent">Everyone who was marked came to class.</Empty>;
  const photos = await photosOf(shown.map((s) => s.id));
  return (
    <>
      <List>{shown.map((s) => <Row key={s.id} href={`/classes/${s.classId}/people/${s.id}`} lead={<Avatar name={s.name} photo={photos.get(s.id)} />} title={s.name} sub={<StudentNote s={s} single={view.days === 1} />} end={view.days === 1 && s.mark ? <Badge tone={MARK[s.mark][1]}>{MARK[s.mark][0]}</Badge> : <Came value={s.percent} empty={s.off ? "Off" : "Not marked"} />}
        aside={<Link href={`/share?to=${s.id}`} aria-label={`Share something with ${s.name}`} title="Share something useful" className="grid size-11 place-items-center rounded-lg text-brand-strong hover:bg-brand-soft"><Share className="size-5" /></Link>} />)}</List>
      {pages > 1 && <nav aria-label="Pages" className="mt-5 flex items-center justify-center gap-4">{page > 1 && <LinkButton variant="secondary" href={`${to({ page: page - 1 })}#list`}>Back</LinkButton>}<span className="num text-muted">Page {page} of {pages}</span>{page < pages && <LinkButton variant="secondary" href={`${to({ page: page + 1 })}#list`}>Next</LinkButton>}</nav>}
    </>
  );
}
function StudentNote({ s, single }: { s: AttendanceStudent; single: boolean }) {
  const missed = !single && s.missed >= 3;
  return <>{/* A phone has room for one of the two, and the reason to call matters more. */}<span className={cx("block", missed && "max-sm:hidden")}>{s.classes.join(", ")}</span>{!single && s.held > 0 && <span className="num block">{missed && <span className="font-medium text-danger">Missed the last {s.missed}{s.classes.length > 1 && ` in ${s.missedIn}`}. </span>}Came to {s.attended} of {s.held}</span>}</>;
}

function Classes({ d, view, to }: { d: AttendanceReport; view: AttendanceView; to: To }) {
  const rows = view.status === "low" ? d.classes.filter((c) => c.percent !== null && c.percent < LOW) : d.classes;
  if (!rows.length) return view.status === "low" ? <Empty title={d.held ? "No class is low" : "No attendance marked"}>A class shows up here when fewer than {LOW}% of its students came.</Empty> : <Empty title="No classes here yet" />;
  return <List>{rows.map((c) => <Row key={c.id} href={`${to({ teacher: c.teacherId, cls: c.id, view: "students", status: "" })}#list`} title={c.name} sub={<><span className="block">{[c.teacher, plural(c.students, "student"), view.days > 1 && `${plural(c.held, "class", "classes")} marked`].filter(Boolean).join(", ")}</span>{c.last && <span className="mt-1.5 block max-w-md"><RollBar of={c.last} /><span className="mt-1 flex flex-wrap gap-x-3"><Roll of={c.last} className="text-ink" />{view.days > 1 && <span>on {day(c.last.day)}</span>}</span></span>}</>} end={<Came value={c.percent} />} />)}</List>;
}
const Teachers = ({ d, to }: { d: AttendanceReport; to: To }) => <List>{d.byTeacher.map((t) => <Row key={t.id} href={`${to({ teacher: t.id, cls: "", view: "classes", status: "" })}#list`} lead={<Avatar name={t.name} photo={t.photo} />} title={t.name} sub={[plural(t.classes, "class", "classes"), `${t.held} marked`, t.unmarked > 0 && `${t.unmarked} not marked`].filter(Boolean).join(", ")} end={<Came value={t.percent} />} />)}</List>;

/** The days a class should have met with nothing saved. Read from the timetable as it is now, and it says so. */
function Unmarked({ d, single }: { d: AttendanceReport; single: boolean }) {
  const all = d.classes.filter((c) => c.students > 0).length, note = d.untimed > 0 && `${plural(d.untimed, "class has", "classes have")} no timings, so missed days can't be seen there.`;
  if (!d.unmarked.length) return all > 0 && d.untimed === all ? <Empty title="No timings to check against">{note}</Empty> : <Empty title="Nothing is missing">Every class on the timetable was marked. {note}</Empty>;
  return (
    <>
      <List>{d.unmarked.map((c) => { const latest = c.unmarked.slice(-4).reverse().map(day), more = c.unmarked.length - latest.length; return <Row key={c.id} title={c.name} sub={<><span className="block">{c.teacher}</span>{!single && <span className="num block">{latest.join(", ")}{more > 0 && ` and ${more} more`}</span>}</>} end={<Badge tone="warn">{single ? "Not marked" : plural(c.unmarked.length, "day")}</Badge>} />; })}</List>
      <p className="mt-3 text-sm text-muted">Worked out from each class&rsquo;s timetable as it is today. Days saved as &ldquo;no class&rdquo; don&rsquo;t count. {note}</p>
    </>
  );
}
const Came = ({ value, empty = "Not marked" }: { value: number | null; empty?: string }) => value === null ? <span className="text-sm text-muted">{empty}</span> : <span className="flex items-center gap-3 sm:w-36"><span className="flex-1 max-sm:hidden"><Meter value={value} tone={value < LOW ? "danger" : "brand"} label={`${value}% came`} /></span><span className="num w-10 font-semibold">{value}%</span></span>;
