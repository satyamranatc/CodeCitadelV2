import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cover } from "@/components/cover";
import { Path } from "@/components/institute";
import Link from "@/components/link";
import { held, LOW_MARKS, nameLink, Percent, planned, Stats, StatusBadge, time, WindowSwitch } from "@/components/management/charts";
import { Avatar, cx, DateTile, Empty, LinkButton, List, Row, Section, TableWrap, td, th } from "@/components/ui";
import { LOW } from "@/lib/attendance";
import { fmtDay, plural } from "@/lib/format";
import { requirePagePermission } from "@/lib/session";
import { getManagementClassroomDetail, normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Class" };

export default async function ManagementClassroomDetailPage({ params, searchParams }: PageProps<"/management/classrooms/[id]">) {
  const user = await requirePagePermission("reports:view:institute"), [{ id }, sp] = await Promise.all([params, searchParams]), days = normalizeDays(sp.days, 30), detail = await getManagementClassroomDetail(user, id, days);
  if (!detail) notFound();
  const { classroom: c, students, exams, assignments, registers } = detail, share = (n: number | null) => (n === null ? "None yet" : `${n}%`);
  return (
    <>
      <Path steps={[["Classes", `/management/classrooms?days=${days}`], [c.name, `/management/classrooms/${c.id}`]]} />
      <Cover id={c.id} className="rounded-2xl px-5 py-6 sm:px-7 sm:py-8">
        <h1 className="max-w-[24ch] break-words">{c.name}</h1>
        <p className="mt-1">{[c.subjectName, c.section].filter(Boolean).join(", ")}</p>
        <p className="mt-3"><Link href={`/management/teachers/${c.teacherId}?days=${days}`} className="font-medium underline underline-offset-4">{c.teacherName}</Link>, {plural(c.studentCount, "student")}, {plural(c.lecturesCount, "lecture")}</p>
      </Cover>
      <div className="my-5 flex flex-wrap items-center justify-between gap-3"><WindowSwitch days={days} basePath={`/management/classrooms/${c.id}`} /><LinkButton href={`/management/reports?kind=students&batch=${c.id}&days=${days}`} variant="secondary">Download</LinkButton></div>
      <Stats items={[
        { label: "Classes held", value: held(c), sub: `Last ${days} days` },
        { label: "Time taught", value: time(c.conductedMinutes), sub: planned(c) },
        { label: "Attendance", value: share(c.avgAttendancePercent), bad: c.avgAttendancePercent !== null && c.avgAttendancePercent < LOW },
        { label: "Average in exams", value: share(c.avgExamScore), bad: c.avgExamScore !== null && c.avgExamScore < LOW_MARKS },
        { label: "Homework done", value: share(c.assignmentCompletionPercent), sub: `${c.assignmentTotal} given`, bad: c.assignmentCompletionPercent !== null && c.assignmentCompletionPercent < LOW_MARKS },
        { label: c.studentsNeedingAttention === 1 ? "Needs attention" : "Need attention", value: c.studentsNeedingAttention, sub: `of ${c.studentCount} students`, bad: c.studentsNeedingAttention > 0 },
      ]} />

      <Section title="Students" className="mt-10">
        {students.length ? <TableWrap pin>
          <thead><tr><th className={th}>Student</th><th className={th}>Attendance</th><th className={th}>Exams</th><th className={th}>Homework</th><th className={th}>In class</th><th className={th}>In coding labs</th><th className={th}>Status</th></tr></thead>
          <tbody>{students.map((s) => <tr key={s.id}>
            <td className={td}><span className="flex items-center gap-3"><Avatar name={s.name} photo={s.photo} className="size-9 text-sm max-sm:hidden" /><span className="min-w-0"><Link href={`/management/students/${s.id}`} className={nameLink}>{s.name}</Link>{s.rollNumber && <span className="block text-sm text-muted">{s.rollNumber}</span>}</span></span></td>
            <td className={td}><Percent value={s.attendancePercent} /></td><td className={td}><Percent value={s.examAverage} low={LOW_MARKS} /></td>
            <td className={cx(td, "num whitespace-nowrap")}>{s.assignmentTotal ? `${s.assignmentCompleted} of ${s.assignmentTotal}` : <span className="text-sm text-muted">None yet</span>}</td>
            <td className={cx(td, "num whitespace-nowrap")}>{time(s.classroomMinutes)}</td><td className={cx(td, "num whitespace-nowrap")}>{time(s.codingMinutes)}</td>
            <td className={td}><StatusBadge status={s.status} />{s.signals[0] && <span className="mt-1 block max-w-44 text-sm leading-snug text-muted">{s.signals[0].label}</span>}</td>
          </tr>)}</tbody>
        </TableWrap> : <Empty title="No students yet">Students show up here once they join the class.</Empty>}
      </Section>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-x-5 gap-y-10 lg:grid-cols-3">
        <Section title="Attendance">{registers.length ? <List>{registers.map((r) => <Row key={r.day} title={fmtDay(`${r.day}T12:00:00+05:30`)} sub={`${r.present} of ${r.total} came`} end={<Percent value={r.percent} />} />)}</List> : <Empty title="Nothing marked yet">Days show up here once the teacher marks attendance.</Empty>}</Section>
        <Section title="Exams">{exams.length ? <List>{exams.map((e) => <Row key={e.id} href={`/management/exams/${e.id}`} lead={<DateTile date={e.startDate} />} title={e.title} sub={`${plural(e.submissions, "paper")} marked`} end={<Percent value={e.average} low={LOW_MARKS} />} />)}</List> : <Empty title="No exams yet">Exams of this class show up here.</Empty>}</Section>
        <Section title="Homework">{assignments.length ? <List>{assignments.map((a) => <Row key={a.id} title={a.title} sub={a.dueAt ? `Due ${fmtDay(a.dueAt)}` : "No due date"} end={<span className="num whitespace-nowrap font-semibold">{a.submitted} of {a.totalStudents}</span>} />)}</List> : <Empty title="No homework yet">Homework of this class shows up here.</Empty>}</Section>
      </div>
    </>
  );
}
