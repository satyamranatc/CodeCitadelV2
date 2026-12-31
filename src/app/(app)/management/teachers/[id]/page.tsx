import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MessageCircle } from "@/components/icons";
import { Path } from "@/components/institute";
import Link from "@/components/link";
import { Change, held, LOW_MARKS, nameLink, Percent, planned, Stats, StatusBadge, time, WindowSwitch } from "@/components/management/charts";
import { Avatar, cx, DateTile, Empty, LinkButton, List, Row, Section, TableWrap, td, th } from "@/components/ui";
import { LOW } from "@/lib/attendance";
import { fmtDateTime, fmtDay, plural } from "@/lib/format";
import { requirePagePermission } from "@/lib/session";
import { getManagementTeacherProfile, normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Teacher" };

export default async function ManagementTeacherProfilePage({ params, searchParams }: PageProps<"/management/teachers/[id]">) {
  const user = await requirePagePermission("reports:view:institute"), [{ id }, sp] = await Promise.all([params, searchParams]), days = normalizeDays(sp.days, 30), profile = await getManagementTeacherProfile(user, id, days);
  if (!profile) notFound();
  const { teacher: t, batches, students, recentSessions, recentExams, recentFeedback } = profile, need = students.filter((s) => s.status === "needs_attention" || s.status === "watch");
  const write = t.id !== user.id && <LinkButton href={`/messages/${t.id}`}><MessageCircle aria-hidden />Message</LinkButton>;
  // Only an account so far. Six zeros and four empty boxes would look like bad work.
  if (!t.started) return (
    <>
      <Path steps={[["Teachers", `/management/teachers?days=${days}`], [t.name, `/management/teachers/${t.id}`]]} />
      <header className="mb-6 flex flex-wrap items-center gap-4"><Avatar name={t.name} photo={t.photo} className="size-16 text-xl" /><div className="min-w-0 flex-1 basis-56"><h1 className="break-words">{t.name}</h1><p className="break-words text-muted">{t.email}</p></div>{write}</header>
      <Empty title="Hasn’t started using CodeCitadel yet">The account is ready. This page wakes up with the first class, post or exam.</Empty>
      {batches.length > 0 && <Section title="Classes waiting" className="mt-10"><List>{batches.map((c) => <Row key={c.id} href={`/management/classrooms/${c.id}?days=${days}`} title={c.name} sub={`${c.subjectName}, ${plural(c.studentCount, "student")}`} />)}</List></Section>}
    </>
  );
  return (
    <>
      <Path steps={[["Teachers", `/management/teachers?days=${days}`], [t.name, `/management/teachers/${t.id}`]]} />
      <header className="mb-6 flex flex-wrap items-center gap-4">
        <Avatar name={t.name} photo={t.photo} className="size-16 text-xl" />
        <div className="min-w-0 flex-1 basis-56"><h1 className="break-words">{t.name}</h1><p className="break-words text-muted">{t.email}, {plural(t.batchCount, "class", "classes")}, {plural(t.studentCount, "student")}</p></div>
        {write}
      </header>
      <div className="mb-5"><WindowSwitch days={days} basePath={`/management/teachers/${t.id}`} /></div>
      <Stats items={[
        { label: "Classes held", value: held(t), sub: `Last ${days} days` },
        { label: "Time taught", value: time(t.conductedMinutes), sub: planned(t) },
        { label: "Attendance marked", value: t.attendanceCompletionPercent === null ? "No timings" : `${t.attendanceCompletionPercent}%`, sub: plural(t.attendanceRecorded, "day"), bad: t.attendanceCompletionPercent !== null && t.attendanceCompletionPercent < LOW },
        { label: "Students came", value: t.avgAttendancePercent === null ? "None yet" : `${t.avgAttendancePercent}%`, bad: t.avgAttendancePercent !== null && t.avgAttendancePercent < LOW },
        { label: "Average in exams", value: t.avgExamScore === null ? "None yet" : `${t.avgExamScore}%`, sub: <Change value={t.examDelta} />, bad: t.avgExamScore !== null && t.avgExamScore < LOW_MARKS },
        { label: "Work set", value: t.examsCreated + t.assignmentsCreated, sub: `${plural(t.examsCreated, "exam")}, ${plural(t.assignmentsCreated, "homework", "homeworks")}` },
      ]} />

      <Section title="Classes" className="mt-10">
        {batches.length ? <TableWrap pin>
          <thead><tr><th className={th}>Class</th><th className={th}>Students</th><th className={th}>Classes held</th><th className={th}>Attendance</th><th className={th}>Exams</th><th className={th}>Homework</th></tr></thead>
          <tbody>{batches.map((c) => <tr key={c.id}>
            <td className={td}><Link href={`/management/classrooms/${c.id}?days=${days}`} className={nameLink}>{c.name}</Link><span className="block text-sm text-muted">{c.subjectName}</span></td>
            <td className={cx(td, "num")}>{c.studentCount}</td>
            <td className={cx(td, "num whitespace-nowrap")}>{held(c)}<span className="block text-sm text-muted">{time(c.conductedMinutes)}</span></td>
            <td className={td}><Percent value={c.avgAttendancePercent} /></td><td className={td}><Percent value={c.avgExamScore} low={LOW_MARKS} /></td><td className={td}><Percent value={c.assignmentCompletionPercent} low={LOW_MARKS} /></td>
          </tr>)}</tbody>
        </TableWrap> : <Empty title="No classes yet">Classes show up here once this teacher has one.</Empty>}
      </Section>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-x-5 gap-y-10 lg:grid-cols-2">
        <Section title="Students to look after">
          {need.length ? <List>{need.slice(0, 8).map((s) => <Row key={s.id} href={`/management/students/${s.id}`} lead={<Avatar name={s.name} photo={s.photo} className="size-11 text-sm" />} title={s.name} sub={s.signals.slice(0, 2).map((x) => x.label).join(", ")} end={<span className="max-sm:hidden"><StatusBadge status={s.status} /></span>} />)}</List> : <Empty title="Everyone is on track">A student shows up here after missing classes, losing marks or not turning in work.</Empty>}
        </Section>
        <Section title="Exams">
          {recentExams.length ? <List>{recentExams.map((e) => <Row key={e.id} href={`/management/exams/${e.id}`} lead={<DateTile date={e.startDate} />} title={e.title} sub={`${e.subject}, ${plural(e.submissions, "paper")} marked`} end={<Percent value={e.average} low={LOW_MARKS} />} />)}</List> : <Empty title="No exams yet">Exams by this teacher show up here.</Empty>}
        </Section>
        <Section title="Live classes">
          {recentSessions.length ? <List>{recentSessions.map((s) => <Row key={s.id} title={s.batchName} sub={<><span className="block">{s.title}</span><span className="num block">{fmtDateTime(s.startedAt)}, {s.joined} joined</span></>} end={s.minutes > 0 && <span className="num font-semibold">{time(s.minutes)}</span>} />)}</List> : <Empty title="No live classes">Online classes of the last {days} days show up here.</Empty>}
        </Section>
        <Section title="Comments to students">
          {recentFeedback.length ? <List>{recentFeedback.map((f) => <li key={f.id} className="border-t border-line p-5 first:border-0"><p className="prose-text line-clamp-3">{f.feedback}</p><p className="mt-1.5 text-sm text-muted">To <Link href={`/management/students/${f.studentId}`} className="tap font-medium text-ink hover:underline">{f.studentName}</Link>, {fmtDay(f.at)}</p></li>)}</List> : <Empty title="Nothing written yet">Comments on homework show up here.</Empty>}
        </Section>
      </div>
    </>
  );
}
