import type { Metadata } from "next";
import { Path } from "@/components/institute";
import { pageUrl, TeacherPicker, type TeacherOption } from "@/components/teacher-picker";
import { SlotCard } from "@/components/timetable";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { Avatar, Badge, Choices, cx, Empty, LinkButton, List, LiveDot, PageHeader, Panel, Row, Section, TableWrap, td, th } from "@/components/ui";
import { dayParts, plural } from "@/lib/format";
import { colorOf } from "@/components/cover";
import { clock, dayNames, grouped, span } from "@/lib/attendance";
import { isManagementRole, seesInstitute } from "@/lib/rbac";
import { isStaff, requirePageUser } from "@/lib/session";
import { weekOf } from "@/server/attendance";
import { listClasses, type ClassCard } from "@/server/classes";
export const metadata: Metadata = { title: "Timetable" };
export default async function Timetable({ searchParams }: PageProps<"/timetable">) {
  const user = await requirePageUser(), staff = isStaff(user), looks = isManagementRole(user.role), [all, { teacher, view }] = await Promise.all([listClasses(user), searchParams]);
  const teachers = seesInstitute(user) ? [...new Map(all.map((c) => [c.teacherId, { id: c.teacherId, name: c.teacher, photo: c.teacherPhoto }])).values()].sort((a, b) => a.name.localeCompare(b.name)) : [], who = teachers.find((t) => t.id === teacher)?.id ?? "", classes = who ? all.filter((c) => c.teacherId === who) : all;
  const week = weekOf(classes), timed = classes.filter((c) => c.slots.length), without = classes.filter((c) => !c.slots.length), total = week.reduce((n, d) => n + d.items.length, 0);
  return (
    <>
      <PageHeader title="Timetable" art={<RoadArt name="table" />} lead={timed.length ? `${plural(total, "class", "classes")} in the next seven days.` : undefined} />
      {looks && who ? <Path steps={[["All teachers", "/timetable"], [teachers.find((t) => t.id === who)!.name, pageUrl("/timetable", { teacher: who })]]} /> : !looks && teachers.length > 1 && <div className="mb-6"><TeacherPicker teachers={teachers} on={who} url={(t) => pageUrl("/timetable", { teacher: t })} /></div>}
      {looks && !who && all.length > 0 && <div className="mb-6"><Choices label="Show" items={[{ href: "/timetable", label: "Teachers and batches", on: view !== "week" }, { href: "/timetable?view=week", label: "Whole week", on: view === "week" }]} /></div>}
      {looks && !who && all.length > 0 && view !== "week" ? <TeacherBoards teachers={teachers} all={all} week={week} /> : looks && !who && teachers.length > 1 && timed.length > 0 ? <ByTeacher teachers={teachers} week={week} /> : timed.length ? (
        <ol className="grid grid-cols-1 gap-x-3 gap-y-6 lg:grid-cols-7">
          {week.map(({ day, at, items }, i) => { const p = dayParts(at); return (
            <li key={day} className={cx("min-w-0 max-lg:grid max-lg:grid-cols-[3.25rem_minmax(0,1fr)] max-lg:gap-3", !items.length && "max-lg:hidden")}>
              <p className="lg:mb-3"><span className={cx("block text-sm", i ? "text-muted" : "font-semibold text-brand-strong")}>{i ? p.weekday : "Today"}</span><span className={cx("num mt-1 grid size-9 place-items-center rounded-full text-lg font-semibold", i ? "lg:-ml-1.5" : "bg-brand text-on-brand")}>{p.day}</span></p>
              <div className="space-y-2">{items.map(({ c, slot }) => <SlotCard key={c.id + slot.start} id={c.id} name={c.name} slot={slot} sub={[c.room && `Room ${c.room}`, user.role !== "teacher" && !who && c.teacher].filter(Boolean).join(", ")} />)}{!items.length && <p className="text-sm text-muted">No class</p>}</div>
            </li>
          ); })}
        </ol>
      ) : looks ? <Empty title="No timings yet">Classes show up here once their teacher adds the days and times.</Empty> : staff ? <Empty title="Add your batch timings" action={!classes.length && <LinkButton href="/classes">Go to classes</LinkButton>}>{classes.length ? "Choose a class below and set its days and time. Your day then shows up here and on your home page." : "Create a class first, then set its days and time."}</Empty>
        : <Empty title="No timings yet">{classes.length ? "Your classes show up here once your teacher adds their timings." : "Join a class to see when it meets."}</Empty>}
      {looks && who && timed.length > 0 && <Section title="Classes" className="mt-10"><List>{timed.map((c) => <Row key={c.id} href={`/classes/${c.id}/people`} lead={<span aria-hidden className="h-11 w-1.5 shrink-0 rounded-full" style={{ background: colorOf(c.id) }} />} title={c.name} sub={<>{grouped(c.slots).map((g) => <span key={g.start + g.end} className="num block">{dayNames(g.days)}, {span(g)}</span>)}</>} end={<span className="num text-sm text-muted">{plural(c.students, "student")}</span>} />)}</List></Section>}
      {staff && without.length > 0 && !(looks && !who && view !== "week") && <Section title="Classes without timings" className="mt-10"><List>{without.map((c) => <Row key={c.id} href={looks ? `/classes/${c.id}/people` : `/classes/${c.id}/settings#timings`} title={c.name} sub={teachers.length ? c.teacher : plural(c.students, "student")} end={!looks && <span className="font-medium text-brand-strong">Add timings</span>} />)}</List></Section>}
    </>
  );
}

/** Every teacher with their batches under their name. Whoever teaches today comes first, by when their day begins. */
function TeacherBoards({ teachers, all, week }: { teachers: TeacherOption[]; all: ClassCard[]; week: ReturnType<typeof weekOf> }) {
  const rows = teachers.map((t) => ({ t, own: all.filter((c) => c.teacherId === t.id), today: week[0]!.items.filter(({ c }) => c.teacherId === t.id), n: week.reduce((sum, d) => sum + d.items.filter(({ c }) => c.teacherId === t.id).length, 0) }))
    .sort((a, b) => (a.today[0]?.slot.start ?? "99").localeCompare(b.today[0]?.slot.start ?? "99") || a.t.name.localeCompare(b.t.name));
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">{rows.map(({ t, own, today, n }) => (
      <Panel key={t.id} className="overflow-hidden">
        <Link href={pageUrl("/timetable", { teacher: t.id })} className="group flex items-center gap-4 p-4 transition-colors hover:bg-sunken sm:p-5">
          <Avatar name={t.name} photo={t.photo} className="size-13 text-lg" />
          <span className="min-w-0 flex-1 leading-snug"><span className="block truncate text-lg font-semibold group-hover:text-brand-strong">{t.name}</span><span className="block text-sm text-muted">{plural(own.length, "batch", "batches")}, {plural(own.reduce((s, c) => s + c.students, 0), "student")}</span></span>
          <span className="shrink-0 text-right leading-snug">{own.some((c) => c.live) ? <Badge tone="danger"><LiveDot />Teaching now</Badge> : <span className={cx("block text-sm font-medium", today.length ? "text-brand-strong" : "text-muted")}>{today.length ? `${today.length} today` : "Free today"}</span>}<span className="num mt-0.5 block text-sm text-muted">{n} a week</span></span>
        </Link>
        <ul>{own.sort((a, b) => Number(!a.slots.length) - Number(!b.slots.length)).map((c) => { const now = today.filter((x) => x.c.id === c.id); return (
          <li key={c.id} className="border-t border-line"><Link href={`/classes/${c.id}/people`} className="flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-sunken sm:px-5">
            <span aria-hidden className="h-10 w-1.5 shrink-0 rounded-full" style={{ background: colorOf(c.id) }} />
            <span className="min-w-0 flex-1 leading-snug"><span className="flex flex-wrap items-center gap-x-2 gap-y-1"><span className="font-medium break-words">{c.name}</span>{now.length > 0 && !c.live && <Badge tone="brand">Today, {clock(now[0]!.slot.start)}</Badge>}{c.live && <Badge tone="danger"><LiveDot />Live</Badge>}</span>
              {c.slots.length ? grouped(c.slots).map((g) => <span key={g.start + g.end} className="num block text-sm text-muted">{dayNames(g.days)}, {span(g)}{c.room && `, Room ${c.room}`}</span>) : <span className="block text-sm text-warn">No timings yet</span>}</span>
            <span className="num shrink-0 text-sm text-muted">{plural(c.students, "student")}</span>
          </Link></li>
        ); })}</ul>
      </Panel>
    ))}</div>
  );
}

/** Who teaches what, and when. A wide screen shows the whole week, one line for each teacher. A phone shows each teacher's day, and opens their week. */
function ByTeacher({ teachers, week }: { teachers: TeacherOption[]; week: ReturnType<typeof weekOf> }) {
  const of = (t: string, d: (typeof week)[number]) => d.items.filter(({ c }) => c.teacherId === t);
  return (<>
    <h2 className="mb-4 lg:hidden">Today</h2>
    <List className="lg:hidden">{teachers.map((t) => { const now = of(t.id, week[0]!), n = week.reduce((sum, d) => sum + of(t.id, d).length, 0); return (
      <Row key={t.id} href={pageUrl("/timetable", { teacher: t.id })} lead={<Avatar name={t.name} photo={t.photo} />} title={t.name} end={<span className="num text-sm text-muted">{n} a week</span>}
        sub={now.length ? now.map(({ c, slot }) => <span key={c.id + slot.start} className="block"><span className="num font-medium text-brand-strong">{clock(slot.start)}</span> {c.name}</span>) : "No class today"} />
    ); })}</List>
    <div className="max-lg:hidden"><TableWrap pin><thead><tr><th className={th}>Teacher</th>{week.map((d, i) => { const p = dayParts(d.at); return <th key={d.day} className={cx(th, !i && "text-brand-strong")}>{i ? `${p.weekday} ${p.day}` : "Today"}</th>; })}</tr></thead><tbody>{teachers.map((t) => <tr key={t.id} className="align-top">
      <th scope="row" className={cx(td, "text-left font-medium")}><Link href={`/timetable?teacher=${t.id}`} className="flex min-h-11 items-center gap-3 hover:text-brand-strong"><Avatar name={t.name} photo={t.photo} className="size-9 text-sm max-sm:hidden" />{t.name}</Link></th>
      {week.map((d) => { const own = of(t.id, d); return <td key={d.day} className="min-w-32 px-1.5 py-3 align-top"><div className="space-y-1.5">{own.length ? own.map(({ c, slot }) => <SlotCard key={c.id + slot.start} id={c.id} name={c.name} slot={slot} sub={c.room && `Room ${c.room}`} />) : <span className="px-2.5 text-sm text-muted">Free</span>}</div></td>; })}
    </tr>)}</tbody></TableWrap></div>
  </>);
}
