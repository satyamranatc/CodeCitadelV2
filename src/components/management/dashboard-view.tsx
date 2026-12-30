import { BookOpen, CalendarClock, ClipboardList, Flag, Video } from "@/components/icons";
import Link from "@/components/link";
import { Change, held, LearningTime, LOW_MARKS, More, nameLink, Percent, Stats, StatusBadge, time, Trend, WindowSwitch, type Stat } from "@/components/management/charts";
import { Hero } from "@/components/student-home";
import { Avatar, Badge, cx, Empty, LinkButton, List, PageHeader, Panel, Row, Section, TableWrap, td, th } from "@/components/ui";
import { fmtAgo, plural } from "@/lib/format";
import type { DateWindow, getManagerDashboardData } from "@/server/management-ops";
import type { NextUp } from "@/server/student-home";

type Data = Awaited<ReturnType<typeof getManagerDashboardData>>;
const EVENT_ICON = { class: Video, attendance: CalendarClock, exam: ClipboardList, feedback: BookOpen, intervention: Flag } as const;
const FEW = 6;

/** Management's home. First what needs somebody today, then how the institute is doing, then the classes, teachers and subjects behind it. Every number is said once. */
export function ManagerDashboardView({ data, greetingText, extraParams }: { data: Data; greetingText: string; extraParams?: Record<string, string | undefined> }) {
  const { kpis: k, todayStats: t, examsPeriod, subjectInsights, trends, classrooms, teachers, attentionStudents, recentActivity, days } = data;
  const need = k.studentsRequiringAttention, people = `/management/students?days=${days}&status=needs_attention`, exam = (subject: string) => `/management/exams?subject=${encodeURIComponent(subject)}`;
  const loved = subjectInsights.mostLoved[0], lowest = subjectInsights.lowestScoring[0];
  // Subjects with marks come first, weakest on top. The ones without an exam follow.
  const subjects = [...subjectInsights.lowestScoring, ...subjectInsights.mostLoved.filter((s) => s.avgScore === null)];

  const next: NextUp = {
    live: t.live > 0, label: t.live ? `${plural(t.live, "class", "classes")} live now` : t.planned ? "Today" : `Last ${days} days`,
    title: need ? `${plural(need, "student")} ${need === 1 ? "needs" : "need"} attention` : "Everyone is on track",
    text: need ? "They are missing classes, losing marks or not turning in work. A short talk now helps most." : `All ${plural(k.activeClassrooms, "class", "classes")} are doing well.`,
    href: need ? people : "/management/exams", cta: need ? "See who they are" : "Open exams",
  };
  const today: [string, string][] = [
    t.planned ? [`${t.done} of ${t.planned}`, "classes done today"] : [String(k.activeClassrooms), k.activeClassrooms === 1 ? "class" : "classes"],
    t.marked ? [`${t.present} of ${t.marked}`, "students came today"] : [String(k.activeStudents), k.activeStudents === 1 ? "student" : "students"],
  ];
  const stats: Stat[] = [
    { label: "Opened the app today", value: `${t.studentsOpenedToday} of ${k.activeStudents}`, sub: `${plural(t.studentsOnlineNow, "student")} online now`, href: "/management/students" },
    { label: "Attendance", value: k.attendancePercent === null ? "None yet" : `${k.attendancePercent}%`, sub: <Change value={k.attendanceDelta} />, href: `/attendance?days=${days}` },
    { label: "Average in exams", value: k.examAverage === null ? "None yet" : `${k.examAverage}%`, sub: <Change value={k.examDelta} />, href: `/management/performance?days=${days}&tab=assessments` },
    { label: "Learning time", value: time(k.totalVerifiedMinutes), sub: "All students together", href: `/management/performance?days=${days}&tab=hours` },
    { label: k.activeTeachers === 1 ? "Teacher" : "Teachers", value: k.activeTeachers, sub: plural(k.activeClassrooms, "class", "classes"), href: `/management/teachers?days=${days}` },
    { label: "Exams this month", value: examsPeriod.month, sub: `${examsPeriod.today} today, ${examsPeriod.week} in 7 days`, href: "/management/exams" },
    { label: "Most loved subject", value: loved?.subject ?? "None yet", sub: loved && plural(loved.students, "student"), href: loved ? exam(loved.subject) : undefined },
    { label: "Lowest marks", value: lowest?.subject ?? "None yet", sub: lowest && `${lowest.avgScore}% average`, href: lowest ? exam(lowest.subject) : undefined },
  ];

  return (
    <>
      <PageHeader title={greetingText} lead="How the institute is doing, and who needs you."><WindowSwitch days={days as DateWindow} basePath="/dashboard" extra={extraParams} /></PageHeader>
      <Hero next={next}><dl className="flex w-full flex-wrap gap-x-8 gap-y-4 text-left @xl:flex-col @xl:border-l @xl:border-white/25 @xl:pl-7">{today.map(([n, what]) => <div key={what} className="flex flex-col-reverse"><dt>{what}</dt><dd className="num text-3xl font-semibold [font-stretch:112%]">{n}</dd></div>)}</dl></Hero>
      <Stats className="mt-5" items={stats} />

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-x-5 gap-y-10 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <Section title="Students who need attention" end={need > FEW && <More href={people}>All {need}</More>}>
          {attentionStudents.length ? <List>{attentionStudents.slice(0, FEW).map((s) => (
            <Row key={s.id} href={`/management/students/${s.id}`} lead={<Avatar name={s.name} photo={s.photo} className="size-11 text-sm" />} title={s.name}
              sub={<><span className={cx("block", s.status === "needs_attention" && "font-medium text-danger")}>{s.signals.slice(0, 2).map((x) => x.label).join(", ")}</span><span className="block">{[s.batchNames[0], s.teacherNames[0]].filter(Boolean).join(", ")}</span></>}
              end={<span className="max-sm:hidden"><StatusBadge status={s.status} /></span>} />
          ))}</List> : <Empty title="Nobody needs a call">A student shows up here after missing classes, losing marks or not turning in work.</Empty>}
        </Section>
        <Section title="Latest">
          {recentActivity.length ? <List>{recentActivity.slice(0, FEW).map((e) => {
            const Icon = EVENT_ICON[e.kind];
            return <li key={e.id} className="border-t border-line first:border-0"><Link href={e.href} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-sunken"><span aria-hidden className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-strong"><Icon className="size-4.5" /></span><span className="min-w-0 flex-1 leading-snug"><span className="line-clamp-2 font-medium">{e.title}</span><span className="num block text-sm text-muted">{e.detail}</span><span className="block text-sm text-muted">{fmtAgo(e.at)}</span></span></Link></li>;
          })}</List> : <Empty title="Quiet so far">Classes, attendance, exams and feedback show up here.</Empty>}
        </Section>
      </div>

      <Section title={`The last ${days} days`} className="mt-10" end={<More href={`/management/performance?days=${days}`}>Look closer</More>}>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Trend title="Attendance" value={k.attendancePercent === null ? "None yet" : `${k.attendancePercent}%`} note={<Change value={k.attendanceDelta} days={days} />} points={trends.map((x) => ({ label: x.label, value: x.attendancePercent }))} empty="Bars show up once teachers mark attendance." />
          <Trend title="Marks in exams" value={k.examAverage === null ? "None yet" : `${k.examAverage}%`} note={<Change value={k.examDelta} days={days} />} points={trends.map((x) => ({ label: x.label, value: x.examAverage }))} empty="Bars show up once an exam is marked." />
          <Trend title="Learning outside class" value={time(k.codingMinutes + k.lectureMinutes + k.readingMinutes)} note={<Change value={Math.round(k.selfStudyDeltaMinutes / 60)} unit="hour" days={days} />} points={trends.map((x) => ({ label: x.label, value: x.learningHours }))} unit=" h" max={Math.max(...trends.map((x) => x.learningHours), 0.1)} empty="Bars show up once students use labs, lectures or notes." />
        </div>
      </Section>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-5 gap-y-10 lg:grid-cols-2">
        <Section title="Subjects" end={<More href="/management/exams">All exams</More>}>
          {subjects.length ? <List>{subjects.slice(0, FEW).map((s) => <Row key={s.subject} href={exam(s.subject)} title={<span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">{s.subject}{s.subject === loved?.subject && <Badge tone="brand">Most loved</Badge>}</span>} sub={[plural(s.students, "student"), s.attempts > 0 && plural(s.attempts, "paper"), s.avgAttendance !== null && `${s.avgAttendance}% attendance`].filter(Boolean).join(", ")} end={<Percent value={s.avgScore} low={LOW_MARKS} />} />)}</List> : <Empty title="No subjects yet">Subjects show up here once classes have students.</Empty>}
        </Section>
        <Section title="Where learning time goes"><Panel className="p-5 sm:p-6"><LearningTime of={k} /></Panel></Section>
      </div>

      <Section title="Classes" className="mt-10" end={classrooms.length > FEW && <More href={`/management/classrooms?days=${days}`}>All {classrooms.length}</More>}>
        {classrooms.length ? <TableWrap pin>
          <thead><tr><th className={th}>Class</th><th className={th}>Students</th><th className={th}>Today</th><th className={th}>Classes held</th><th className={th}>Attendance</th><th className={th}>Exams</th></tr></thead>
          <tbody>{classrooms.slice(0, FEW).map((c) => <tr key={c.id}>
            <td className={td}><Link href={`/management/classrooms/${c.id}?days=${days}`} className={nameLink}>{c.name}</Link><span className="block text-sm text-muted">{c.teacherName}</span></td>
            <td className={cx(td, "num")}>{c.studentCount}</td>
            <td className={cx(td, c.todayScheduled ? "font-medium" : "text-muted")}>{!c.hasSchedule ? "No timings" : c.todayScheduled ? "Has class" : "Off"}</td>
            <td className={cx(td, "num")}>{held(c)}</td>
            <td className={td}><Percent value={c.avgAttendancePercent} /></td>
            <td className={td}><Percent value={c.avgExamScore} low={LOW_MARKS} /></td>
          </tr>)}</tbody>
        </TableWrap> : <Empty title="No classes yet">Classes show up here once teachers make them.</Empty>}
      </Section>

      <Section title="Teachers" className="mt-10" end={teachers.length > FEW && <More href={`/management/teachers?days=${days}`}>All {teachers.length}</More>}>
        {teachers.length ? <TableWrap pin>
          <thead><tr><th className={th}>Teacher</th><th className={th}>Classes held</th><th className={th}>Time taught</th><th className={th}>Attendance marked</th><th className={th}>Students came</th><th className={th}>Exams</th></tr></thead>
          <tbody>{teachers.slice(0, FEW).map((x) => <tr key={x.id}>
            <td className={td}><span className="flex items-center gap-3"><Avatar name={x.name} photo={x.photo} className="size-9 text-sm max-sm:hidden" /><span className="min-w-0"><Link href={`/management/teachers/${x.id}?days=${days}`} className={nameLink}>{x.name}</Link><span className="block text-sm text-muted">{plural(x.batchCount, "class", "classes")}, {plural(x.studentCount, "student")}</span></span></span></td>
            <td className={cx(td, "num")}>{held(x)}</td>
            <td className={cx(td, "num")}>{time(x.conductedMinutes)}</td>
            <td className={td}><Percent value={x.attendanceCompletionPercent} none="No timings" /></td>
            <td className={td}><Percent value={x.avgAttendancePercent} /></td>
            <td className={td}><Percent value={x.avgExamScore} low={LOW_MARKS} sub={<Change value={x.examDelta} />} /></td>
          </tr>)}</tbody>
        </TableWrap> : <Empty title="No teachers yet">Teachers show up here once they have a class.</Empty>}
      </Section>

      <p className="mt-8 flex justify-center"><LinkButton variant="secondary" href={`/management/reports?days=${days}`}>Download a report</LinkButton></p>
    </>
  );
}
