import type { Metadata } from "next";
import { SlotCard } from "@/components/timetable";
import { RoadArt } from "@/components/roadmap-art";
import { cx, Empty, LinkButton, List, PageHeader, Row, Section } from "@/components/ui";
import { dayParts, plural } from "@/lib/format";
import { isStaff, requirePageUser } from "@/lib/session";
import { weekOf } from "@/server/attendance";
import { listClasses } from "@/server/classes";
export const metadata: Metadata = { title: "Timetable" };
export default async function Timetable() {
  const user = await requirePageUser(), staff = isStaff(user), classes = await listClasses(user);
  const week = weekOf(classes), timed = classes.filter((c) => c.slots.length), without = classes.filter((c) => !c.slots.length), total = week.reduce((n, d) => n + d.items.length, 0);
  return (
    <>
      <PageHeader title="Timetable" art={<RoadArt name="table" />} lead={timed.length ? `${plural(total, "class", "classes")} in the next seven days.` : undefined} />
      {timed.length ? (
        <ol className="grid gap-x-3 gap-y-6 lg:grid-cols-7">
          {week.map(({ day, at, items }, i) => { const p = dayParts(at); return (
            <li key={day} className={cx("min-w-0 max-lg:grid max-lg:grid-cols-[3.25rem_minmax(0,1fr)] max-lg:gap-3", !items.length && "max-lg:hidden")}>
              <p className="lg:mb-3"><span className={cx("block text-sm", i ? "text-muted" : "font-semibold text-brand-strong")}>{i ? p.weekday : "Today"}</span><span className={cx("num mt-1 grid size-9 place-items-center rounded-full text-lg font-semibold", i ? "lg:-ml-1.5" : "bg-brand text-on-brand")}>{p.day}</span></p>
              <div className="space-y-2">{items.map(({ c, slot }) => <SlotCard key={c.id + slot.start} id={c.id} name={c.name} slot={slot} sub={[c.room && `Room ${c.room}`, user.role !== "teacher" && c.teacher].filter(Boolean).join(", ")} />)}{!items.length && <p className="text-sm text-muted">No class</p>}</div>
            </li>
          ); })}
        </ol>
      ) : staff ? <Empty title="Add your batch timings" action={!classes.length && <LinkButton href="/classes">Go to classes</LinkButton>}>{classes.length ? "Choose a class below and set its days and time. Your day then shows up here and on your home page." : "Create a class first, then set its days and time."}</Empty>
        : <Empty title="No timings yet">{classes.length ? "Your classes show up here once your teacher adds their timings." : "Join a class to see when it meets."}</Empty>}
      {staff && without.length > 0 && <Section title="Classes without timings" className="mt-10"><List>{without.map((c) => <Row key={c.id} href={`/classes/${c.id}/settings#timings`} title={c.name} sub={user.role === "admin" ? c.teacher : plural(c.students, "student")} end={<span className="font-medium text-brand-strong">Add timings</span>} />)}</List></Section>}
    </>
  );
}
