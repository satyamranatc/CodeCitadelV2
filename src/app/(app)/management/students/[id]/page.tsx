import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "@/components/icons";
import Link from "@/components/link";
import {
  AcademicStatusBadge,
  HoursBreakdownBar,
  KpiCard,
  MetricPct,
  TrendChart,
} from "@/components/management/charts";
import { InterventionPanel } from "@/components/management/intervention-panel";
import { Avatar, Badge, Empty, LinkButton, Meter, Panel, Section, TableWrap, cx, td, th } from "@/components/ui";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { fmtHours } from "@/lib/management-analytics";
import { requirePagePermission } from "@/lib/session";
import { getManagementStudentProfile } from "@/server/management-ops";

export const metadata: Metadata = { title: "Student Academic Profile · CodeCitadel" };

const MARK_BADGE: Record<string, { label: string; tone: "brand" | "gold" | "danger" | "neutral" }> = {
  online: { label: "Online", tone: "brand" },
  offline: { label: "In person", tone: "brand" },
  present: { label: "Present", tone: "brand" },
  late: { label: "Late", tone: "gold" },
  absent: { label: "Absent", tone: "danger" },
  off: { label: "Off", tone: "neutral" },
};

export default async function ManagementStudentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePagePermission("reports:view:institute");
  const { id } = await params;
  const profile = await getManagementStudentProfile(user, id);
  if (!profile) notFound();

  const { basic, summary, batches, attendanceHistory, exams, assignments, coding, courseProgress, roadmapProgress, remarks, interventions } =
    profile;

  const examTrendPoints = [...exams]
    .reverse()
    .slice(-10)
    .map((e) => ({
      label: fmtDate(new Date(e.submittedAt)).replace(/ \d{4}$/, ""),
      value: e.percentage,
    }));

  // Group recent attendance into chronological buckets for trend chart
  const attTrendChrono = [...attendanceHistory].reverse().slice(-14);
  const attPoints = attTrendChrono.map((a) => ({
    label: a.day.slice(5),
    value: a.attended ? 100 : 0,
  }));

  return (
    <div className="space-y-8">
      {/* Back breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/management/students"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="size-4" /> Back to Students
        </Link>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {batches[0] && (
            <LinkButton href={`/classes/${batches[0].id}/people/${basic.id}/report`} variant="secondary" size="sm">
              <Printer className="size-4" /> Report card
            </LinkButton>
          )}
        </div>
      </div>

      {/* 1. Basic Student Information */}
      <Panel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar name={basic.name} photo={basic.photo} className="size-14 text-lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-semibold sm:text-2xl">{basic.name}</h1>
                {summary && <AcademicStatusBadge status={summary.status} />}
              </div>
              <p className="mt-0.5 text-sm text-muted">
                {[basic.rollNumber && `Roll ${basic.rollNumber}`, basic.email, basic.joinedAt && `Joined ${fmtDate(new Date(basic.joinedAt))}`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          </div>
        </div>

        {/* Concrete Academic Attention Signals (when present) */}
        {summary && summary.signals.length > 0 && (
          <div className="mt-4 rounded-xl border border-rose-200/80 bg-danger-soft/50 p-3.5 dark:border-rose-900/60">
            <p className="text-xs font-semibold tracking-wide text-danger uppercase">Academic Attention Signals</p>
            <ul className="mt-1.5 space-y-1 text-sm">
              {summary.signals.map((sig) => (
                <li key={sig.code} className="text-ink">
                  <strong className={sig.severity === "high" ? "text-danger" : "text-warn"}>{sig.label}:</strong>{" "}
                  <span className="text-muted">{sig.detail}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Top KPIs (90d academic window) */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <KpiCard
            label="Attendance (90d)"
            value={summary?.attendancePercent !== null && summary?.attendancePercent !== undefined ? `${summary.attendancePercent}%` : "—"}
            sub={summary && summary.attendanceHeld > 0 ? `${summary.attendanceAttended}/${summary.attendanceHeld} held` : "No registers"}
          />
          <KpiCard
            label="Exam Average"
            value={summary?.examAverage !== null && summary?.examAverage !== undefined ? `${summary.examAverage}%` : "—"}
            sub={`${exams.length} graded`}
          />
          <KpiCard
            label="Assignments"
            value={summary && summary.assignmentTotal > 0 ? `${summary.assignmentCompleted}/${summary.assignmentTotal}` : "—"}
            sub={summary?.assignmentAvgScore !== null && summary?.assignmentAvgScore !== undefined ? `${summary.assignmentAvgScore}% avg score` : "No scored items"}
          />
          <KpiCard
            label="Classroom Hrs"
            value={fmtHours(summary?.classroomMinutes ?? 0)}
            sub="Verified attendance"
          />
          <KpiCard
            label="Coding Lab Hrs"
            value={fmtHours(summary?.codingMinutes ?? 0)}
            sub={`${summary?.problemsSolved ?? 0} problems solved`}
          />
          <KpiCard
            label="Total Learning"
            value={fmtHours(summary?.totalLearningMinutes ?? 0)}
            sub="90-day non-overlapping"
            accent="teal"
          />
        </div>
      </Panel>

      {/* 2. Enrolled Courses & Batches + 5. Learning Hours Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Enrolled Classrooms & Batches">
          {batches.length === 0 ? (
            <Empty title="Not enrolled in any active batch" />
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {batches.map((b) => (
                <div key={b.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <Link href={`/management/classrooms/${b.id}`} className="block truncate font-medium hover:text-teal-700 dark:hover:text-teal-300">
                      {b.name}
                    </Link>
                    <span className="block text-xs text-muted">
                      {b.subjectName}
                      {b.section ? ` · ${b.section}` : ""} · Teacher:{" "}
                      <Link href={`/management/teachers/${b.teacherId}`} className="hover:underline">
                        {b.teacherName}
                      </Link>
                    </span>
                  </div>
                  <Link href={`/management/classrooms/${b.id}`} className="shrink-0 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400">
                    Inspect →
                  </Link>
                </div>
              ))}
            </Panel>
          )}
        </Section>

        <Section title="Learning Hours Breakdown (90 days)">
          <Panel className="space-y-4 p-5">
            <p className="text-xs text-muted">
              Distinct verified time sources are measured separately to prevent double-counting: attended classroom
              sessions, browser coding labs, verified lecture watch time, and reading notes.
            </p>
            <HoursBreakdownBar
              classroomMinutes={summary?.classroomMinutes ?? 0}
              codingMinutes={summary?.codingMinutes ?? 0}
              lectureMinutes={summary?.lectureMinutes ?? 0}
              readingMinutes={summary?.readingMinutes ?? 0}
            />
          </Panel>
        </Section>
      </div>

      {/* 9. Performance Trends */}
      <Section title="Performance Trends">
        <div className="grid gap-4 md:grid-cols-2">
          <TrendChart
            title="Examination Score Progression"
            summary={summary?.examAverage !== null && summary?.examAverage !== undefined ? `${summary.examAverage}% avg` : "No graded exams"}
            points={examTrendPoints}
            unit="%"
            max={100}
            color="indigo"
            emptyNote="Graded exam results will appear chronologically here."
          />
          <TrendChart
            title="Recent Class Attendance (Last 14 Held Sessions)"
            summary={summary?.attendancePercent !== null && summary?.attendancePercent !== undefined ? `${summary.attendancePercent}% attended` : "No registers"}
            points={attPoints}
            unit="%"
            max={100}
            color="teal"
            emptyNote="Held attendance registers for enrolled batches will appear here."
          />
        </div>
      </Section>

      {/* 4. Examination & Assignment Results (strictly separated) */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Section title={`Examination Results (${exams.length})`}>
          {exams.length === 0 ? (
            <Empty title="No graded exams yet" />
          ) : (
            <TableWrap>
              <thead>
                <tr className="border-b border-line bg-sunken/60">
                  <th className={th}>Exam</th>
                  <th className={th}>Date</th>
                  <th className={th}>Marks</th>
                  <th className={th}>Score</th>
                </tr>
              </thead>
              <tbody>
                {exams.slice(0, 12).map((e) => (
                  <tr key={e.id}>
                    <td className={td}>
                      <span className="block font-medium">{e.title}</span>
                      {e.subject && <span className="block text-xs text-muted">{e.subject}</span>}
                    </td>
                    <td className={cx(td, "num text-xs text-muted")}>{fmtDate(new Date(e.submittedAt))}</td>
                    <td className={cx(td, "num text-sm")}>
                      {e.score}/{e.totalMarks}
                    </td>
                    <td className={td}>
                      <MetricPct value={e.percentage} warnAt={65} dangerAt={50} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Section>

        <Section title={`Assignment Submissions (${assignments.length})`}>
          {assignments.length === 0 ? (
            <Empty title="No assignment submissions recorded" />
          ) : (
            <TableWrap>
              <thead>
                <tr className="border-b border-line bg-sunken/60">
                  <th className={th}>Assignment</th>
                  <th className={th}>Status</th>
                  <th className={th}>Grade</th>
                </tr>
              </thead>
              <tbody>
                {assignments.slice(0, 12).map((a) => (
                  <tr key={a.id}>
                    <td className={td}>
                      <span className="block font-medium">{a.title}</span>
                      <span className="block text-xs text-muted">
                        {a.batchName} · {fmtDate(new Date(a.at))}
                      </span>
                    </td>
                    <td className={td}>
                      <Badge tone={a.status === "returned" ? "brand" : a.status === "turned_in" ? "gold" : "neutral"}>
                        {a.status.replace("_", " ")}
                        {a.late ? " · late" : ""}
                      </Badge>
                    </td>
                    <td className={cx(td, "num text-sm font-medium")}>
                      {a.grade !== null && a.grade !== undefined ? (
                        a.points ? `${a.grade}/${a.points}` : a.grade
                      ) : (
                        <span className="font-normal text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Section>
      </div>

      {/* 6. Coding & Practice Activity + 7. Roadmap & Course Progress */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Coding & Practice Activity">
          <Panel className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <p className="text-xs text-muted">Active Lab Days (30d)</p>
                <p className="num text-lg font-semibold">{coding.activeDays30}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Code Runs (30d)</p>
                <p className="num text-lg font-semibold">{coding.runs30}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Workbook Solved</p>
                <p className="num text-lg font-semibold">{summary?.problemsSolved ?? 0}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Design Tasks</p>
                <p className="num text-lg font-semibold">{summary?.designsSolved ?? 0}</p>
              </div>
            </div>
            {coding.languages.length > 0 ? (
              <div className="border-t border-line pt-3">
                <p className="mb-2 text-xs font-medium text-muted">Languages practised (last 30 days)</p>
                <div className="flex flex-wrap gap-2">
                  {coding.languages.map(([lang, mins]) => (
                    <span key={lang} className="num rounded-md bg-sunken px-2.5 py-1 text-xs font-medium">
                      {lang}: {fmtHours(mins)}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p className="border-t border-line pt-3 text-xs text-muted">No language lab runtime recorded in the last 30 days.</p>
            )}
          </Panel>
        </Section>

        <Section title="Roadmap & Course Progress">
          <Panel className="space-y-4 p-5">
            {roadmapProgress.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-medium tracking-wide text-muted uppercase">Classroom Roadmaps</p>
                {roadmapProgress.map((r) => (
                  <div key={r.batchId}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium text-ink">{r.batchName}</span>
                      <span className="num text-muted">
                        {r.totalSteps > 0 ? `${r.doneSteps}/${r.totalSteps} steps (${r.percent}%)` : `${r.lecturesCompleted}/${r.lecturesTotal} lectures`}
                      </span>
                    </div>
                    <Meter value={r.percent ?? (r.lecturesTotal ? Math.round((r.lecturesCompleted / r.lecturesTotal) * 100) : 0)} label={r.batchName} />
                  </div>
                ))}
              </div>
            )}

            {courseProgress.length > 0 ? (
              <div className="space-y-3 border-t border-line pt-3">
                <p className="text-xs font-medium tracking-wide text-muted uppercase">Interactive Courses</p>
                {courseProgress.slice(0, 6).map((c) => (
                  <div key={c.courseId}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium text-ink">{c.title}</span>
                      <span className="num text-muted">
                        {c.done}/{c.total} lessons ({c.percent}%)
                      </span>
                    </div>
                    <Meter value={c.percent} label={c.title} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">No interactive course lessons started yet.</p>
            )}
          </Panel>
        </Section>
      </div>

      {/* 3. Attendance History + 8. Teacher Feedback & Remarks */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Section title={`Attendance History (${attendanceHistory.length} recent)`}>
          {attendanceHistory.length === 0 ? (
            <Empty title="No attendance history yet" />
          ) : (
            <TableWrap>
              <thead>
                <tr className="border-b border-line bg-sunken/60">
                  <th className={th}>Date</th>
                  <th className={th}>Classroom</th>
                  <th className={th}>Mark</th>
                </tr>
              </thead>
              <tbody>
                {attendanceHistory.slice(0, 15).map((a, idx) => {
                  const m = MARK_BADGE[a.mark] ?? MARK_BADGE.off;
                  return (
                    <tr key={`${a.day}-${a.batchId}-${idx}`}>
                      <td className={cx(td, "num text-sm")}>{a.day}</td>
                      <td className={cx(td, "text-sm")}>{a.batchName}</td>
                      <td className={td}>
                        <Badge tone={m.tone}>{m.label}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </TableWrap>
          )}
        </Section>

        <Section title="Teacher Feedback & Remarks">
          {remarks.length === 0 ? (
            <Empty title="No teacher feedback recorded yet">
              Returned assignment comments and exam feedback will appear here automatically.
            </Empty>
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {remarks.slice(0, 8).map((r) => (
                <div key={r.id} className="space-y-1 p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted">
                    <span className="font-medium text-ink">{r.source}</span>
                    <span className="num">{fmtDateTime(new Date(r.at))}</span>
                  </div>
                  <p className="text-sm text-muted">{r.text}</p>
                </div>
              ))}
            </Panel>
          )}
        </Section>
      </div>

      {/* 10. Academic Intervention History */}
      <Section title="Academic Intervention History">
        <InterventionPanel
          studentId={basic.id}
          defaultBatchId={batches[0]?.id}
          initialItems={interventions}
        />
      </Section>
    </div>
  );
}
