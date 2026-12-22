import type { Metadata } from "next";
import { pageUrl, TeacherPicker, type TeacherOption } from "@/components/teacher-picker";
import { SlotCard } from "@/components/timetable";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { Avatar, cx, Empty, LinkButton, List, PageHeader, Row, Section, TableWrap, td, th } from "@/components/ui";
import { dayParts, plural } from "@/lib/format";
import { seesInstitute } from "@/lib/rbac";
import { isStaff, requirePageUser } from "@/lib/session";
import { weekOf } from "@/server/attendance";
import { listClasses } from "@/server/classes";
export const metadata: Metadata = { title: "Timetable" };
export default async function Timetable({ searchParams }: PageProps<"/timetable">) {
  const user = await requirePageUser(), staff = isStaff(user), looks = user.role === "management", [all, { teacher }] = await Promise.all([listClasses(user), searchParams]);
  const teachers = seesInstitute(user) ? [...new Map(all.map((c) => [c.teacherId, { id: c.teacherId, name: c.teacher, photo: c.teacherPhoto }])).values()].sort((a, b) => a.name.localeCompare(b.name)) : [], who = teachers.find((t) => t.id === teacher)?.id ?? "", classes = who ? all.filter((c) => c.teacherId === who) : all;
  const week = weekOf(classes), timed = classes.filter((c) => c.slots.length), without = classes.filter((c) => !c.slots.length), total = week.reduce((n, d) => n + d.items.length, 0);
  return (
    <>
      <PageHeader title="Timetable" art={<RoadArt name="table" />} lead={timed.length ? `${plural(total, "class", "classes")} in the next seven days.` : undefined} />
      {teachers.length > 1 && <div className="mb-6"><TeacherPicker teachers={teachers} on={who} url={(t) => pageUrl("/timetable", { teacher: t })} /></div>}
      {looks && !who && teachers.length > 1 && timed.length > 0 ? <ByTeacher teachers={teachers} week={week} /> : timed.length ? (
        <ol className="grid gap-x-3 gap-y-6 lg:grid-cols-7">
          {week.map(({ day, at, items }, i) => { const p = dayParts(at); return (
            <li key={day} className={cx("min-w-0 max-lg:grid max-lg:grid-cols-[3.25rem_minmax(0,1fr)] max-lg:gap-3", !items.length && "max-lg:hidden")}>
              <p className="lg:mb-3"><span className={cx("block text-sm", i ? "text-muted" : "font-semibold text-brand-strong")}>{i ? p.weekday : "Today"}</span><span className={cx("num mt-1 grid size-9 place-items-center rounded-full text-lg font-semibold", i ? "lg:-ml-1.5" : "bg-brand text-on-brand")}>{p.day}</span></p>
              <div className="space-y-2">{items.map(({ c, slot }) => <SlotCard key={c.id + slot.start} id={c.id} name={c.name} slot={slot} sub={[c.room && `Room ${c.room}`, user.role !== "teacher" && c.teacher].filter(Boolean).join(", ")} />)}{!items.length && <p className="text-sm text-muted">No class</p>}</div>
            </li>
          ); })}
        </ol>
      ) : looks ? <Empty title="No timings yet">Classes show up here once their teacher adds the days and times.</Empty> : staff ? <Empty title="Add your batch timings" action={!classes.length && <LinkButton href="/classes">Go to classes</LinkButton>}>{classes.length ? "Choose a class below and set its days and time. Your day then shows up here and on your home page." : "Create a class first, then set its days and time."}</Empty>
        : <Empty title="No timings yet">{classes.length ? "Your classes show up here once your teacher adds their timings." : "Join a class to see when it meets."}</Empty>}
      {staff && without.length > 0 && <Section title="Classes without timings" className="mt-10"><List>{without.map((c) => <Row key={c.id} href={looks ? `/classes/${c.id}/people` : `/classes/${c.id}/settings#timings`} title={c.name} sub={teachers.length ? c.teacher : plural(c.students, "student")} end={!looks && <span className="font-medium text-brand-strong">Add timings</span>} />)}</List></Section>}
    </>
  );
}

/** One line for each teacher, one column for each day: who teaches what, and when. */
function ByTeacher({ teachers, week }: { teachers: TeacherOption[]; week: ReturnType<typeof weekOf> }) {
  return (
    <TableWrap pin><thead><tr><th className={th}>Teacher</th>{week.map((d, i) => { const p = dayParts(d.at); return <th key={d.day} className={cx(th, !i && "text-brand-strong")}>{i ? `${p.weekday} ${p.day}` : "Today"}</th>; })}</tr></thead><tbody>{teachers.map((t) => <tr key={t.id} className="align-top">
      <th scope="row" className={cx(td, "text-left font-medium")}><Link href={`/timetable?teacher=${t.id}`} className="flex min-h-11 items-center gap-3 hover:text-brand-strong"><Avatar name={t.name} photo={t.photo} className="size-9 text-sm max-sm:hidden" />{t.name}</Link></th>
      {week.map((d) => { const own = d.items.filter(({ c }) => c.teacherId === t.id); return <td key={d.day} className="min-w-32 px-1.5 py-3 align-top"><div className="space-y-1.5">{own.length ? own.map(({ c, slot }) => <SlotCard key={c.id + slot.start} id={c.id} name={c.name} slot={slot} sub={c.room && `Room ${c.room}`} />) : <span className="px-2.5 text-sm text-muted">Free</span>}</div></td>; })}
    </tr>)}</tbody></TableWrap>
  );
}
