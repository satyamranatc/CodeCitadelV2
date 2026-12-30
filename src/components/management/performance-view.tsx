"use client";

import { useRouter } from "next/navigation";
import { X } from "@/components/icons";
import Link from "@/components/link";
import {
  DeltaTag,
  HoursBreakdownBar,
  KpiCard,
  MetricPct,
  TrendChart,
} from "@/components/management/charts";
import { Empty, Meter, Panel, Section, TableWrap, cx, td, th } from "@/components/ui";
import { fmtHours } from "@/lib/management-analytics";
import type { DateWindow, getManagementPerformance } from "@/server/management-ops";

type PerfData = Awaited<ReturnType<typeof getManagementPerformance>>;
export type PerfTab = "attendance" | "hours" | "assessments" | "progress";

const TABS: { id: PerfTab; label: string }[] = [
  { id: "attendance", label: "Attendance" },
  { id: "hours", label: "Learning Hours" },
  { id: "assessments", label: "Assessment Performance" },
  { id: "progress", label: "Academic Progress" },
];

export function PerformanceAnalyticsView({
  data,
  activeTab,
}: {
  data: PerfData;
  activeTab: PerfTab;
}) {
  const router = useRouter();
  const { filters, options, attendance, hours, assessments, progress } = data;

  const updateUrl = (patch: Partial<{ days: DateWindow; teacher: string; batch: string; subject: string; student: string; tab: PerfTab }>) => {
    const next = {
      days: String(patch.days ?? filters.days),
      tab: patch.tab ?? activeTab,
      teacher: patch.teacher !== undefined ? patch.teacher : filters.teacherId ?? "",
      batch: patch.batch !== undefined ? patch.batch : filters.batchId ?? "",
      subject: patch.subject !== undefined ? patch.subject : filters.subjectId ?? "",
      student: patch.student !== undefined ? patch.student : filters.studentId ?? "",
    };
    const q = new URLSearchParams();
    q.set("days", next.days);
    q.set("tab", next.tab);
    if (next.teacher) q.set("teacher", next.teacher);
    if (next.batch) q.set("batch", next.batch);
    if (next.subject) q.set("subject", next.subject);
    if (next.student) q.set("student", next.student);
    router.push(`/management/performance?${q.toString()}`);
  };

  const hasFilters = Boolean(filters.teacherId || filters.batchId || filters.subjectId || filters.studentId);
  const visibleBatches = filters.teacherId
    ? options.classrooms.filter((c) => c.teacherId === filters.teacherId)
    : options.classrooms;

  return (
    <div className="space-y-6">
      {/* Header + Date Window */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-medium tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Analytics
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Performance Analytics</h1>
          <p className="mt-1 text-sm text-muted">
            Centralized analysis across attendance, verified learning hours, assessments, and academic progress.
          </p>
        </div>
        <div role="group" aria-label="Date range" className="inline-flex rounded-lg border border-line bg-sunken p-0.5 text-sm">
          {([7, 30, 90] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => updateUrl({ days: d })}
              className={cx(
                "rounded-md px-3 py-1.5 font-medium transition-colors",
                filters.days === d ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink",
              )}
            >
              {d} days
            </button>
          ))}
        </div>
      </header>

      {/* Filters: Teacher, Classroom, Course/Subject, Student (16px on phones -> no iOS Safari zoom) */}
      <div className="rounded-2xl border border-line bg-surface p-3">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label="Filter by teacher"
            value={filters.teacherId ?? ""}
            onChange={(e) => updateUrl({ teacher: e.target.value, batch: "" })}
            className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
          >
            <option value="">All teachers</option>
            {options.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by classroom"
            value={filters.batchId ?? ""}
            onChange={(e) => updateUrl({ batch: e.target.value })}
            className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
          >
            <option value="">All classrooms</option>
            {visibleBatches.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subject"
            value={filters.subjectId ?? ""}
            onChange={(e) => updateUrl({ subject: e.target.value })}
            className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
          >
            <option value="">All courses / subjects</option>
            {options.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by student"
            value={filters.studentId ?? ""}
            onChange={(e) => updateUrl({ student: e.target.value })}
            className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
          >
            <option value="">All students</option>
            {options.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.rollNumber ? ` (${s.rollNumber})` : ""}
              </option>
            ))}
          </select>
        </div>

        {hasFilters && (
          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              onClick={() => updateUrl({ teacher: "", batch: "", subject: "", student: "" })}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
            >
              <X className="size-3.5" /> Reset all filters
            </button>
          </div>
        )}
      </div>

      {/* 4 Dimension Tabs — smooth thumb swipe on iPhone */}
      <nav aria-label="Analytics dimensions" className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {TABS.map((t) => {
          const active = t.id === activeTab;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => updateUrl({ tab: t.id })}
              className={cx(
                "-mb-px shrink-0 border-b-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors sm:py-2.5",
                active
                  ? "border-teal-600 text-teal-700 dark:border-teal-400 dark:text-teal-300"
                  : "border-transparent text-muted hover:text-ink",
              )}
            >
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* Dimension 1: Attendance */}
      {activeTab === "attendance" && (
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="grid grid-cols-2 gap-3">
              <KpiCard
                label="Overall Attendance"
                value={attendance.overallPercent !== null ? `${attendance.overallPercent}%` : "—"}
                sub={`${attendance.attended} of ${attendance.held} student-sessions`}
                accent={attendance.overallPercent !== null && attendance.overallPercent >= 80 ? "teal" : undefined}
              />
              <KpiCard
                label="Total Absences"
                value={Math.max(0, attendance.held - attendance.attended)}
                sub={`Across ${filters.days} days`}
              />
              <KpiCard label="Classrooms Scoped" value={attendance.byBatch.length} />
              <KpiCard
                label="Below 75% Threshold"
                value={attendance.byStudent.filter((s) => s.attendancePercent !== null && s.attendancePercent < 75).length}
                accent="danger"
              />
            </div>

            <TrendChart
              title="Attendance Rate Trend"
              summary={attendance.overallPercent !== null ? `${attendance.overallPercent}%` : "Unavailable"}
              points={attendance.trend.map((p) => ({ label: p.label, value: p.attendancePercent }))}
              unit="%"
              max={100}
              color="teal"
              emptyNote="No held attendance registers match the active filters."
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Section title="Batch-Wise Attendance">
              {attendance.byBatch.length === 0 ? (
                <Empty title="No matching classrooms" />
              ) : (
                <TableWrap>
                  <thead>
                    <tr className="border-b border-line bg-sunken/60">
                      <th className={th}>Classroom</th>
                      <th className={th}>Teacher</th>
                      <th className={th}>Conducted</th>
                      <th className={th}>Attendance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.byBatch.map((b) => (
                      <tr key={b.id}>
                        <td className={td}>
                          <Link href={`/management/classrooms/${b.id}?days=${filters.days}`} className="font-medium hover:text-teal-700">
                            {b.name}
                          </Link>
                        </td>
                        <td className={cx(td, "text-sm text-muted")}>{b.teacherName}</td>
                        <td className={cx(td, "num text-sm")}>{b.conductedClasses}</td>
                        <td className={td}><MetricPct value={b.avgAttendancePercent} /></td>
                      </tr>
                    ))}
                  </tbody>
                </TableWrap>
              )}
            </Section>

            <Section title="Teacher-Wise Register & Attendance">
              {attendance.byTeacher.length === 0 ? (
                <Empty title="No matching teachers" />
              ) : (
                <TableWrap>
                  <thead>
                    <tr className="border-b border-line bg-sunken/60">
                      <th className={th}>Teacher</th>
                      <th className={th}>Registers</th>
                      <th className={th}>Completion</th>
                      <th className={th}>Student Att.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.byTeacher.map((t) => (
                      <tr key={t.id}>
                        <td className={td}>
                          <Link href={`/management/teachers/${t.id}?days=${filters.days}`} className="font-medium hover:text-teal-700">
                            {t.name}
                          </Link>
                        </td>
                        <td className={cx(td, "num text-sm")}>{t.attendanceRecorded}</td>
                        <td className={td}><MetricPct value={t.attendanceCompletionPercent} warnAt={80} dangerAt={60} unavailable="Untimed" /></td>
                        <td className={td}><MetricPct value={t.avgAttendancePercent} /></td>
                      </tr>
                    ))}
                  </tbody>
                </TableWrap>
              )}
            </Section>
          </div>

          <Section title="Student-Wise Attendance (Lowest First)">
            {attendance.byStudent.length === 0 ? (
              <Empty title="No students match the selected filters" />
            ) : (
              <TableWrap pin>
                <thead>
                  <tr className="border-b border-line bg-sunken/60">
                    <th className={th}>Student</th>
                    <th className={th}>Batch</th>
                    <th className={th}>Attended / Held</th>
                    <th className={th}>Consecutive Missed</th>
                    <th className={th}>Attendance</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.byStudent.slice(0, 30).map((s) => (
                    <tr key={s.id}>
                      <td className={td}>
                        <Link href={`/management/students/${s.id}`} className="font-medium hover:text-teal-700">
                          {s.name}
                        </Link>
                      </td>
                      <td className={cx(td, "text-sm text-muted")}>{s.batchNames.join(", ")}</td>
                      <td className={cx(td, "num text-sm")}>
                        {s.attendanceAttended}/{s.attendanceHeld}
                      </td>
                      <td className={cx(td, "num text-sm", s.missedInARow >= 3 && "font-semibold text-danger")}>
                        {s.missedInARow}
                      </td>
                      <td className={td}><MetricPct value={s.attendancePercent} /></td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Section>
        </div>
      )}

      {/* Dimension 2: Learning Hours */}
      {activeTab === "hours" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <KpiCard label="Total Verified" value={fmtHours(hours.totalMinutes)} sub="Zero double-counting" accent="teal" />
            <KpiCard label="Classroom Hours" value={fmtHours(hours.classroomMinutes)} sub="Attended held classes" />
            <KpiCard label="Coding & Labs" value={fmtHours(hours.codingMinutes)} sub="Verified editor runtime" />
            <KpiCard label="Lecture Watch" value={fmtHours(hours.lectureMinutes)} sub="Verified playback %" />
            <KpiCard label="Reading Notes" value={fmtHours(hours.readingMinutes)} sub="Active reading timer" />
          </div>

          <Panel className="p-5">
            <p className="mb-3 text-xs font-medium tracking-wide text-muted uppercase">
              Distribution across independent learning channels ({filters.days} days)
            </p>
            <HoursBreakdownBar
              classroomMinutes={hours.classroomMinutes}
              codingMinutes={hours.codingMinutes}
              lectureMinutes={hours.lectureMinutes}
              readingMinutes={hours.readingMinutes}
            />
          </Panel>

          <Section title="Verified Learning Hours by Student">
            {hours.byStudent.length === 0 ? (
              <Empty title="No matching students" />
            ) : (
              <TableWrap pin>
                <thead>
                  <tr className="border-b border-line bg-sunken/60">
                    <th className={th}>Student</th>
                    <th className={th}>Classroom</th>
                    <th className={th}>Coding Labs</th>
                    <th className={th}>Lectures</th>
                    <th className={th}>Reading</th>
                    <th className={th}>Total Verified</th>
                  </tr>
                </thead>
                <tbody>
                  {hours.byStudent.slice(0, 30).map((s) => (
                    <tr key={s.id}>
                      <td className={td}>
                        <Link href={`/management/students/${s.id}`} className="font-medium hover:text-teal-700">
                          {s.name}
                        </Link>
                      </td>
                      <td className={cx(td, "num text-sm")}>{fmtHours(s.classroomMinutes)}</td>
                      <td className={cx(td, "num text-sm")}>{fmtHours(s.codingMinutes)}</td>
                      <td className={cx(td, "num text-sm")}>{fmtHours(s.lectureMinutes)}</td>
                      <td className={cx(td, "num text-sm")}>{fmtHours(s.readingMinutes)}</td>
                      <td className={cx(td, "num text-sm font-semibold")}>{fmtHours(s.totalLearningMinutes)}</td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Section>
        </div>
      )}

      {/* Dimension 3: Assessment Performance */}
      {activeTab === "assessments" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <KpiCard
              label="Avg Exam Score"
              value={assessments.avgExamScore !== null ? `${assessments.avgExamScore}%` : "—"}
              sub="Graded examinations only"
              accent="teal"
            />
            <KpiCard
              label="Avg Assignment Score"
              value={assessments.avgAssignmentScore !== null ? `${assessments.avgAssignmentScore}%` : "—"}
              sub="Graded homework (separate)"
            />
            <KpiCard label="Subjects Measured" value={assessments.bySubject.length} />
            <KpiCard
              label="Below 50% Exam Avg"
              value={assessments.byStudent.filter((s) => s.examAverage !== null && s.examAverage < 50).length}
              accent="danger"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Section title="Subject-Wise Exam Performance">
              {assessments.bySubject.length === 0 ? (
                <Empty title="No subject exam data yet" />
              ) : (
                <TableWrap>
                  <thead>
                    <tr className="border-b border-line bg-sunken/60">
                      <th className={th}>Subject</th>
                      <th className={th}>Attempts</th>
                      <th className={th}>Students</th>
                      <th className={th}>Average</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assessments.bySubject.map((s) => (
                      <tr key={s.subject}>
                        <td className={cx(td, "font-medium")}>{s.subject}</td>
                        <td className={cx(td, "num text-sm")}>{s.attempts}</td>
                        <td className={cx(td, "num text-sm")}>{s.students}</td>
                        <td className={td}><MetricPct value={s.average} warnAt={65} dangerAt={50} /></td>
                      </tr>
                    ))}
                  </tbody>
                </TableWrap>
              )}
            </Section>

            <Section title="Classroom Averages (Exams vs Assignments)">
              {assessments.byBatch.length === 0 ? (
                <Empty title="No matching classrooms" />
              ) : (
                <TableWrap>
                  <thead>
                    <tr className="border-b border-line bg-sunken/60">
                      <th className={th}>Classroom</th>
                      <th className={th}>Exam Avg</th>
                      <th className={th}>Assignment Completion</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assessments.byBatch.map((b) => (
                      <tr key={b.id}>
                        <td className={td}>
                          <Link href={`/management/classrooms/${b.id}?days=${filters.days}`} className="font-medium hover:text-teal-700">
                            {b.name}
                          </Link>
                        </td>
                        <td className={td}><MetricPct value={b.avgExamScore} warnAt={65} dangerAt={50} /></td>
                        <td className={td}><MetricPct value={b.assignmentCompletionPercent} warnAt={70} dangerAt={50} /></td>
                      </tr>
                    ))}
                  </tbody>
                </TableWrap>
              )}
            </Section>
          </div>

          <Section title="Student Assessment Breakdown">
            {assessments.byStudent.length === 0 ? (
              <Empty title="No matching students" />
            ) : (
              <TableWrap pin>
                <thead>
                  <tr className="border-b border-line bg-sunken/60">
                    <th className={th}>Student</th>
                    <th className={th}>Exam Avg</th>
                    <th className={th}>Exam Trend</th>
                    <th className={th}>Assignment Completion</th>
                    <th className={th}>Assignment Score</th>
                  </tr>
                </thead>
                <tbody>
                  {assessments.byStudent.slice(0, 30).map((s) => (
                    <tr key={s.id}>
                      <td className={td}>
                        <Link href={`/management/students/${s.id}`} className="font-medium hover:text-teal-700">
                          {s.name}
                        </Link>
                      </td>
                      <td className={td}><MetricPct value={s.examAverage} warnAt={65} dangerAt={50} /></td>
                      <td className={td}><DeltaTag value={s.examDelta} /></td>
                      <td className={cx(td, "num text-sm")}>
                        {s.assignmentTotal > 0 ? `${s.assignmentCompleted}/${s.assignmentTotal} (${s.assignmentPercent}%)` : "—"}
                      </td>
                      <td className={td}><MetricPct value={s.assignmentAvgScore} warnAt={65} dangerAt={50} /></td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Section>
        </div>
      )}

      {/* Dimension 4: Academic Progress */}
      {activeTab === "progress" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <KpiCard
              label="Avg Course Completion"
              value={progress.avgCoursePercent !== null ? `${progress.avgCoursePercent}%` : "—"}
              sub="Across started courses"
              accent="teal"
            />
            <KpiCard label="Total Problems Solved" value={progress.totalSolved} sub="Cumulative workbook solves" />
            <KpiCard label="Solved This Week" value={progress.weekSolved} sub="Last 7 days" />
            <KpiCard label="Design Challenges" value={progress.totalDesigns} sub="Completed UI tasks" />
          </div>

          <Section title="Student Skill & Course Progress">
            {progress.byStudent.length === 0 ? (
              <Empty title="No matching students" />
            ) : (
              <TableWrap pin>
                <thead>
                  <tr className="border-b border-line bg-sunken/60">
                    <th className={th}>Student</th>
                    <th className={th}>Course Progress</th>
                    <th className={th}>Problems Solved</th>
                    <th className={th}>Solved (7d)</th>
                    <th className={th}>Designs</th>
                    <th className={th}>Coding Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {progress.byStudent.slice(0, 30).map((s) => (
                    <tr key={s.id}>
                      <td className={td}>
                        <Link href={`/management/students/${s.id}`} className="font-medium hover:text-teal-700">
                          {s.name}
                        </Link>
                      </td>
                      <td className={td}>
                        {s.coursePercent !== null ? (
                          <div className="flex items-center gap-2.5">
                            <div className="w-20">
                              <Meter value={s.coursePercent} label={`${s.coursePercent}%`} />
                            </div>
                            <span className="num text-xs font-medium">{s.coursePercent}%</span>
                          </div>
                        ) : (
                          <span className="text-sm text-muted">Not started</span>
                        )}
                      </td>
                      <td className={cx(td, "num text-sm font-medium")}>{s.problemsSolved}</td>
                      <td className={cx(td, "num text-sm")}>{s.weekSolved}</td>
                      <td className={cx(td, "num text-sm")}>{s.designsSolved}</td>
                      <td className={cx(td, "num text-sm")}>{fmtHours(s.codingMinutes)}</td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Section>
        </div>
      )}
    </div>
  );
}
