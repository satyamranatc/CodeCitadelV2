"use client";
import { useRouter } from "next/navigation";
import { useTransition, type ReactNode } from "react";
import Link from "@/components/link";
import { Change, LearningTime, LOW_MARKS, More, nameLink, Percent, Stats, time, Trend, Waiting } from "@/components/management/charts";
import { Choose, Narrow, useFirst } from "@/components/management/filters";
import { RoadArt } from "@/components/roadmap-art";
import { Button, Choices, cx, Empty, PageHeader, Panel, Section, TableWrap, td, th } from "@/components/ui";
import { LOW } from "@/lib/attendance";
import { plural } from "@/lib/format";
import type { DateWindow, getManagementPerformance } from "@/server/management-ops";

type Data = Awaited<ReturnType<typeof getManagementPerformance>>;
export type PerfTab = "attendance" | "hours" | "assessments" | "progress";
const TABS: [PerfTab, string][] = [["attendance", "Attendance"], ["hours", "Learning time"], ["assessments", "Marks"], ["progress", "Practice"]];
type Ask = { days: DateWindow; tab: PerfTab; teacher: string; batch: string; subject: string; student: string };

/** The same students looked at in four ways. The choices stay when the way changes. */
export function PerformanceAnalyticsView({ data, activeTab }: { data: Data; activeTab: PerfTab }) {
  const router = useRouter(), [pending, start] = useTransition(), { filters: f, options } = data;
  const now: Ask = { days: f.days, tab: activeTab, teacher: f.teacherId ?? "", batch: f.batchId ?? "", subject: f.subjectId ?? "", student: f.studentId ?? "" };
  const url = (change: Partial<Ask>) => `/management/performance?${new URLSearchParams(Object.entries({ ...now, ...change }).filter(([, v]) => v).map(([k, v]) => [k, String(v)]))}`;
  const go = (change: Partial<Ask>) => start(() => router.push(url(change), { scroll: false }));
  const none = { teacher: "", batch: "", subject: "", student: "" }, named = (list: { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name;
  const about = [named(options.students, now.student), named(options.classrooms, now.batch), named(options.subjects, now.subject), named(options.teachers, now.teacher)].filter(Boolean);
  return (
    <div aria-busy={pending}>
      {pending && <div role="progressbar" aria-label="Updating" className="going fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-brand" />}
      <PageHeader title="Performance" art={<RoadArt name="chart" />} lead="The same students, looked at in four ways. Choose one to begin." />
      <div className="mb-8 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"><Choices label="Look at" items={TABS.map(([id, label]) => ({ href: url({ tab: id }), label, on: id === activeTab }))} /><Choices label="Period" items={([7, 30, 90] as const).map((d) => ({ href: url({ days: d }), label: `${d} days`, on: d === f.days }))} /></div>
        <Narrow on={about.length} first={<div className="flex min-h-11 flex-wrap items-center gap-x-3"><p className="min-w-0 break-words"><span className="text-muted">Showing</span> <span className="font-medium">{about.join(", ") || "all students"}</span></p>{about.length > 0 && <Button variant="quiet" onClick={() => go(none)}>Clear filters</Button>}</div>}>
          <Choose label="Teacher" value={now.teacher} onChange={(teacher) => go({ teacher, batch: "" })} options={options.teachers} all="All teachers" />
          <Choose label="Class" value={now.batch} onChange={(batch) => go({ batch })} options={now.teacher ? options.classrooms.filter((c) => c.teacherId === now.teacher) : options.classrooms} all="All classes" />
          <Choose label="Subject" value={now.subject} onChange={(subject) => go({ subject })} options={options.subjects} all="All subjects" />
          <Choose label="Student" value={now.student} onChange={(student) => go({ student })} options={options.students.map((s) => ({ id: s.id, name: s.rollNumber ? `${s.name} (${s.rollNumber})` : s.name }))} all="All students" />
        </Narrow>
      </div>
      {activeTab === "attendance" ? <Attendance data={data} /> : activeTab === "hours" ? <Hours data={data} /> : activeTab === "assessments" ? <Marks data={data} /> : <Practice data={data} />}
    </div>
  );
}

/** A table that begins with a few rows. `head` names the columns, `row` gives the cells after the name. */
function Table<T extends { id: string }>({ rows, head, name, href, row, what, empty, first = 10, wide }: { rows: T[]; head: string[]; name: (r: T) => ReactNode; href: (r: T) => string; row: (r: T) => ReactNode[]; what: string; empty: string; first?: number; wide?: boolean }) {
  const { cut, rest } = useFirst(first);
  if (!rows.length) return <Empty title={`No ${what} here`}>{empty}</Empty>;
  return <><TableWrap pin={wide}><thead><tr>{head.map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{cut(rows).map((r) => <tr key={r.id}><td className={td}><Link href={href(r)} className={nameLink}>{name(r)}</Link></td>{row(r).map((c, i) => <td key={i} className={cx(td, "num")}>{c}</td>)}</tr>)}</tbody></TableWrap>{rest(rows.length, what)}</>;
}
const NONE = "Choose another class or clear the filters.", pct = (n: number | null) => (n === null ? "None yet" : `${n}%`);
const student = (s: { id: string }) => `/management/students/${s.id}`;

function Attendance({ data: { attendance: a, filters: { days } } }: { data: Data }) {
  const low = a.byStudent.filter((s) => s.attendancePercent !== null && s.attendancePercent < LOW).length, missed = Math.max(0, a.held - a.attended), busy = a.byTeacher.filter((t) => t.started);
  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Trend title="Attendance" value={pct(a.overallPercent)} note={a.held > 0 && <span className="num text-sm text-muted">{a.attended.toLocaleString("en-IN")} of {a.held.toLocaleString("en-IN")} came</span>} points={a.trend.map((p) => ({ label: p.label, value: p.attendancePercent }))} empty="Nothing was marked for this choice." />
        <Stats className="grid-cols-2! lg:grid-cols-1!" items={[{ label: low === 1 ? "Student below the line" : "Students below the line", value: low, sub: `Came to less than ${LOW}%`, bad: low > 0 }, { label: "Times someone missed a class", value: missed.toLocaleString("en-IN"), sub: `Last ${days} days` }]} />
      </div>
      <Section title="Students, lowest first" end={<More href={`/attendance?days=${days}`}>Day by day</More>}>
        <Table wide what="students" rows={a.byStudent} name={(s) => s.name} href={student} head={["Student", "Class", "Came to", "Missed in a row", "Attendance"]} empty={NONE} row={(s) => [s.batchNames.join(", "), s.attendanceHeld ? `${s.attendanceAttended} of ${s.attendanceHeld}` : <span key="n" className="text-sm text-muted">Not marked</span>, <span key="m" className={cx(s.missedInARow >= 3 && "font-semibold text-danger")}>{s.missedInARow}</span>, <Percent key="p" value={s.attendancePercent} />]} />
      </Section>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-5 gap-y-10 2xl:grid-cols-2">
        <Section title="Classes"><Table what="classes" rows={a.byBatch} name={(b) => b.name} href={(b) => `/management/classrooms/${b.id}?days=${days}`} head={["Class", "Held", "Attendance"]} empty={NONE} row={(b) => [b.conductedClasses, <Percent key="p" value={b.avgAttendancePercent} />]} /></Section>
        <Section title="Teachers">{(busy.length > 0 || !a.byTeacher.length) && <Table what="teachers" rows={busy} name={(t) => t.name} href={(t) => `/management/teachers/${t.id}?days=${days}`} head={["Teacher", "Marked", "Students came"]} empty={NONE} row={(t) => [<Percent key="r" value={t.attendanceCompletionPercent} none="No timings" sub={plural(t.attendanceRecorded, "day")} />, <Percent key="p" value={t.avgAttendancePercent} />]} />}<Waiting teachers={a.byTeacher.filter((t) => !t.started)} days={days} className={busy.length > 0 ? "mt-4" : undefined} /></Section>
      </div>
    </div>
  );
}

function Hours({ data: { hours: h, filters: { days } } }: { data: Data }) {
  return (
    <div className="space-y-10">
      <Panel className="grid grid-cols-1 gap-6 p-5 sm:p-6 md:grid-cols-[14rem_minmax(0,1fr)] md:items-center md:gap-10"><div><p className="num text-4xl font-semibold [font-stretch:112%]">{time(h.totalMinutes)}</p><p className="mt-1 font-medium">spent learning</p><p className="mt-1 text-sm text-muted">In the last {days} days. Every hour is counted once.</p></div><LearningTime of={h} /></Panel>
      <Section title="Students">
        <Table wide first={20} what="students" rows={h.byStudent} name={(s) => s.name} href={student} head={["Student", "Together", "In class", "Coding labs", "Lectures", "Reading notes"]} empty={NONE} row={(s) => [<strong key="t" className="font-semibold">{time(s.totalLearningMinutes)}</strong>, time(s.classroomMinutes), time(s.codingMinutes), time(s.lectureMinutes), time(s.readingMinutes)]} />
      </Section>
    </div>
  );
}

function Marks({ data: { assessments: a, filters: { days } } }: { data: Data }) {
  const low = a.byStudent.filter((s) => s.examAverage !== null && s.examAverage < LOW_MARKS).length;
  return (
    <div className="space-y-10">
      <Stats items={[
        { label: "Average in exams", value: pct(a.avgExamScore), bad: a.avgExamScore !== null && a.avgExamScore < LOW_MARKS },
        { label: "Average in homework", value: pct(a.avgAssignmentScore), sub: "Only work with marks" },
        { label: a.bySubject.length === 1 ? "Subject" : "Subjects", value: a.bySubject.length },
        { label: low === 1 ? "Student with low marks" : "Students with low marks", value: low, sub: `Below ${LOW_MARKS}% in exams`, bad: low > 0 },
      ]} />
      <Section title="Students">
        <Table wide first={20} what="students" rows={a.byStudent} name={(s) => s.name} href={student} head={["Student", "Exams", "Moving", "Homework done", "Marks in homework"]} empty={NONE} row={(s) => [<Percent key="e" value={s.examAverage} low={LOW_MARKS} />, s.examDelta === null ? <span key="d" className="text-sm text-muted">Too early to say</span> : <Change key="d" value={s.examDelta} />, s.assignmentTotal ? `${s.assignmentCompleted} of ${s.assignmentTotal}` : <span key="h" className="text-sm text-muted">None yet</span>, <Percent key="a" value={s.assignmentAvgScore} low={LOW_MARKS} />]} />
      </Section>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-5 gap-y-10 2xl:grid-cols-2">
        <Section title="Subjects, lowest first"><Table what="subjects" rows={a.bySubject.map((s) => ({ ...s, id: s.subject }))} name={(s) => s.subject} href={(s) => `/management/exams?subject=${encodeURIComponent(s.subject)}`} head={["Subject", "Papers", "Average"]} empty={NONE} row={(s) => [s.attempts, <Percent key="p" value={s.average} low={LOW_MARKS} />]} /></Section>
        <Section title="Classes"><Table what="classes" rows={a.byBatch} name={(b) => b.name} href={(b) => `/management/classrooms/${b.id}?days=${days}`} head={["Class", "Exams", "Homework done"]} empty={NONE} row={(b) => [<Percent key="e" value={b.avgExamScore} low={LOW_MARKS} />, <Percent key="h" value={b.assignmentCompletionPercent} low={LOW_MARKS} />]} /></Section>
      </div>
    </div>
  );
}

function Practice({ data: { progress: p } }: { data: Data }) {
  const many = (n: number) => n.toLocaleString("en-IN");
  return (
    <div className="space-y-10">
      <Stats items={[
        { label: "Courses finished so far", value: pct(p.avgCoursePercent), sub: "Of the courses they started" },
        { label: "Problems solved", value: many(p.totalSolved), sub: "Since the beginning" },
        { label: "Solved this week", value: many(p.weekSolved) },
        { label: "Design tasks done", value: many(p.totalDesigns) },
      ]} />
      <Section title="Students">
        <Table wide first={20} what="students" rows={p.byStudent} name={(s) => s.name} href={student} head={["Student", "Courses", "Problems solved", "This week", "Design tasks", "In coding labs"]} empty={NONE} row={(s) => [<Percent key="c" value={s.coursePercent} low={0} none="Not started" />, s.problemsSolved, s.weekSolved, s.designsSolved, time(s.codingMinutes)]} />
      </Section>
    </div>
  );
}
