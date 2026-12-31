import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MessageCircle } from "@/components/icons";
import { Path } from "@/components/institute";
import Link from "@/components/link";
import { LearningTime, LOW_MARKS, nameLink, Percent, Stats, StatusBadge, time, Trend } from "@/components/management/charts";
import { InterventionPanel } from "@/components/management/intervention-panel";
import { Avatar, Badge, cx, Empty, LinkButton, List, Meter, Panel, Row, Section, type Tone } from "@/components/ui";
import { LOW } from "@/lib/attendance";
import { fmtDate, fmtDay, plural } from "@/lib/format";
import { requirePagePermission } from "@/lib/session";
import { getManagementStudentProfile } from "@/server/management-ops";

export const metadata: Metadata = { title: "Student" };
const MARK: Record<string, [string, Tone]> = { online: ["Came online", "brand"], offline: ["Came in person", "brand"], present: ["Came", "brand"], late: ["Late", "warn"], absent: ["Missed", "danger"], off: ["No class", "neutral"] };
const WORK: Record<string, [string, Tone]> = { returned: ["Marked", "brand"], turned_in: ["Turned in", "gold"] };

export default async function ManagementStudentProfilePage({ params }: PageProps<"/management/students/[id]">) {
  const user = await requirePagePermission("reports:view:institute"), profile = await getManagementStudentProfile(user, (await params).id);
  if (!profile) notFound();
  const { basic, summary: s, batches, attendanceHistory, exams, assignments, coding, courseProgress, roadmapProgress, remarks, interventions } = profile;
  const learning = { classroomMinutes: s?.classroomMinutes ?? 0, codingMinutes: s?.codingMinutes ?? 0, lectureMinutes: s?.lectureMinutes ?? 0, readingMinutes: s?.readingMinutes ?? 0 };
  const came = s?.attendancePercent ?? null, marks = s?.examAverage ?? null, scores = [...exams].reverse().slice(-10);
  return (
    <>
      <Path steps={[["Students", "/management/students"], [basic.name, `/management/students/${basic.id}`]]} />
      <header className="mb-6 flex flex-wrap items-center gap-4">
        <Avatar name={basic.name} photo={basic.photo} className="size-16 text-xl" />
        <div className="min-w-0 flex-1 basis-56"><h1 className="break-words">{basic.name}</h1><p className="break-words text-muted">{[basic.rollNumber && `Roll number ${basic.rollNumber}`, basic.email, basic.joinedAt && `joined ${fmtDate(basic.joinedAt)}`].filter(Boolean).join(", ")}</p></div>
        <div className="flex flex-wrap gap-2"><LinkButton href={`/messages/${basic.id}`}><MessageCircle aria-hidden />Message</LinkButton>{batches[0] && <LinkButton href={`/classes/${batches[0].id}/people/${basic.id}`} variant="secondary">Report card</LinkButton>}</div>
      </header>

      {s && <Panel className="mb-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2"><StatusBadge status={s.status} /><p className="font-medium">{s.signals.length ? "Here is why" : s.status === "no_data" ? "Nothing is known yet. Numbers show up after the first class or exam." : "Nothing to worry about right now."}</p></div>
        {s.signals.length > 0 && <ul className="mt-3 space-y-2">{s.signals.map((x) => <li key={x.code}><span className={cx("font-medium", x.severity === "high" && "text-danger")}>{x.label}.</span> <span className="text-muted">{x.detail}</span></li>)}</ul>}
      </Panel>}
      <Stats items={[
        { label: "Attendance", value: came === null ? "None yet" : `${came}%`, sub: s && s.attendanceHeld > 0 ? `Came to ${s.attendanceAttended} of ${s.attendanceHeld}` : undefined, bad: came !== null && came < LOW },
        { label: "Average in exams", value: marks === null ? "None yet" : `${marks}%`, sub: plural(exams.length, "exam"), bad: marks !== null && marks < LOW_MARKS },
        { label: "Homework done", value: s?.assignmentTotal ? `${s.assignmentCompleted} of ${s.assignmentTotal}` : "None yet", sub: typeof s?.assignmentAvgScore === "number" ? `${s.assignmentAvgScore}% average` : undefined },
        { label: "Learning time", value: time(s?.totalLearningMinutes ?? 0), sub: "Last 90 days" },
      ]} />

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <Trend title="Marks in exams" value={marks === null ? "None yet" : `${marks}%`} note={scores.length > 0 && <span className="text-sm text-muted">The last {plural(scores.length, "exam")}</span>} points={scores.map((e) => ({ label: fmtDay(e.submittedAt), value: e.percentage }))} empty="Bars show up once an exam is marked." />
        <Panel className="p-5"><h3 className="mb-5 text-base!">Where learning time goes</h3><LearningTime of={learning} /></Panel>
      </div>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-x-5 gap-y-10 lg:grid-cols-2">
        <Section title={batches.length === 1 ? "Class" : "Classes"}>
          {batches.length ? <List>{batches.map((b) => { const r = roadmapProgress.find((x) => x.batchId === b.id); return <Row key={b.id} href={`/management/classrooms/${b.id}`} title={b.name} sub={<><span className="block">{[b.subjectName, b.section, b.teacherName].filter(Boolean).join(", ")}</span>{r && <span className="num block">{r.totalSteps > 0 ? `${r.doneSteps} of ${r.totalSteps} steps done` : `${r.lecturesCompleted} of ${r.lecturesTotal} lectures watched`}</span>}</>} />; })}</List> : <Empty title="Not in a class">A class shows up here once this student joins one.</Empty>}
        </Section>
        <Section title="Practice">
          <Panel className="p-5 sm:p-6">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-5">{([["Problems solved", s?.problemsSolved ?? 0], ["Design tasks done", s?.designsSolved ?? 0], ["Days in the lab this month", coding.activeDays30], ["Times code was run this month", coding.runs30]] as const).map(([label, n]) => <div key={label} className="flex flex-col-reverse justify-end"><dt className="text-sm text-muted">{label}</dt><dd className="num text-2xl font-semibold [font-stretch:112%]">{n.toLocaleString("en-IN")}</dd></div>)}</dl>
            {coding.languages.length > 0 && <ul className="mt-5 flex flex-wrap gap-2 border-t border-line pt-5">{coding.languages.map(([name, minutes]) => <li key={name}><Badge>{name}, {time(minutes)}</Badge></li>)}</ul>}
            {courseProgress.length > 0 && <ul className="mt-5 space-y-4 border-t border-line pt-5">{courseProgress.slice(0, 6).map((c) => <li key={c.courseId}><p className="mb-1.5 flex justify-between gap-3"><span className="min-w-0 break-words">{c.title}</span><span className="num shrink-0 text-sm text-muted">{c.done} of {c.total} lessons</span></p><Meter value={c.percent} label={`${c.title}: ${c.percent}%`} /></li>)}</ul>}
          </Panel>
        </Section>

        <Section title="Exams">
          {exams.length ? <List>{exams.slice(0, 8).map((e) => <Row key={e.id} title={e.title} sub={<span className="num">{[e.subject, fmtDay(e.submittedAt), `${e.score} of ${e.totalMarks} marks`].filter(Boolean).join(", ")}</span>} end={<Percent value={e.percentage} low={LOW_MARKS} />} />)}</List> : <Empty title="No exams yet">Marks show up here once an exam is marked.</Empty>}
        </Section>
        <Section title="Homework">
          {assignments.length ? <List>{assignments.slice(0, 8).map((a) => { const [label, tone] = WORK[a.status] ?? ["Started", "neutral"]; return <Row key={a.id} title={a.title} sub={<span className="num">{a.batchName}, {fmtDay(a.at)}{a.late && <span className="text-warn">, late</span>}</span>} end={typeof a.grade === "number" ? <span className="num font-semibold whitespace-nowrap">{a.points ? `${a.grade} of ${a.points}` : a.grade}</span> : <Badge tone={tone}>{label}</Badge>} />; })}</List> : <Empty title="No homework yet">Homework shows up here once this student turns some in.</Empty>}
        </Section>

        <Section title="Last classes">
          {attendanceHistory.length ? <List>{attendanceHistory.slice(0, 8).map((a, i) => { const [label, tone] = MARK[a.mark] ?? MARK.off!; return <Row key={`${a.day} ${a.batchId} ${i}`} title={fmtDay(`${a.day}T12:00:00+05:30`)} sub={a.batchName} end={<Badge tone={tone}>{label}</Badge>} />; })}</List> : <Empty title="No classes yet">Days show up here once a teacher marks attendance.</Empty>}
        </Section>
        <Section title="What teachers wrote">
          {remarks.length ? <List>{remarks.slice(0, 8).map((r) => <li key={r.id} className="border-t border-line p-5 first:border-0"><p className="prose-text">{r.text}</p><p className="mt-1.5 text-sm text-muted">{r.source}, {fmtDay(r.at)}</p></li>)}</List> : <Empty title="Nothing written yet">Comments on homework and exams show up here.</Empty>}
        </Section>
      </div>

      <Section title="Follow-up notes" className="mt-10"><InterventionPanel studentId={basic.id} defaultBatchId={batches[0]?.id} initialItems={interventions} /></Section>
      {batches[0] && <p className="mt-8 text-sm text-muted">Numbers cover the last 90 days. The teacher is <Link href={`/management/teachers/${batches[0].teacherId}`} className={nameLink}>{batches[0].teacherName}</Link>.</p>}
    </>
  );
}
