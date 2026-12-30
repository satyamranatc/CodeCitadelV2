import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Clock,
  Flag,
  Video,
} from "@/components/icons";
import Link from "@/components/link";
import {
  AcademicStatusBadge,
  DeltaTag,
  HoursBreakdownBar,
  KpiCard,
  MetricPct,
  TrendChart,
  WindowSwitch,
} from "@/components/management/charts";
import { Avatar, Empty, LinkButton, Panel, Section, TableWrap, cx, td, th } from "@/components/ui";
import { fmtDateTime, plural } from "@/lib/format";
import { fmtHours } from "@/lib/management-analytics";
import type { DateWindow, getManagerDashboardData } from "@/server/management-ops";

type DashboardData = Awaited<ReturnType<typeof getManagerDashboardData>>;

const EVENT_ICON = {
  class: Video,
  attendance: CalendarClock,
  exam: ClipboardList,
  feedback: BookOpen,
  intervention: Flag,
} as const;

export function ManagerDashboardView({
  data,
  greetingText,
  extraParams,
}: {
  data: DashboardData;
  greetingText: string;
  extraParams?: Record<string, string | undefined>;
}) {
  const { kpis, trends, classrooms, teachers, attentionStudents, recentActivity, days } = data;
  const maxLearnHrs = Math.max(1, ...trends.map((t) => t.learningHours));

  return (
    <div className="space-y-8">
      {/* Compact Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-medium tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Academic Operations
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{greetingText}</h1>
          <p className="mt-1 text-sm text-muted">
            Institute health across attendance, verified learning hours, assessments, and teacher delivery.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <WindowSwitch days={days as DateWindow} basePath="/dashboard" extra={extraParams} />
          <LinkButton href={`/management/reports?days=${days}`} variant="secondary" size="sm">
            Reports
          </LinkButton>
        </div>
      </header>

      {/* Top-level 7 KPI Cards */}
      <section aria-label="Key performance indicators">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
          <KpiCard
            label="Active Students"
            value={kpis.activeStudents}
            sub="Enrolled in active batches"
            href="/management/students"
          />
          <KpiCard
            label="Active Teachers"
            value={kpis.activeTeachers}
            sub="Approved teaching faculty"
            href="/management/teachers"
          />
          <KpiCard
            label="Classrooms"
            value={kpis.activeClassrooms}
            sub="Active batches"
            href="/management/classrooms"
          />
          <KpiCard
            label="Attendance"
            value={kpis.attendancePercent !== null ? `${kpis.attendancePercent}%` : "—"}
            delta={<DeltaTag value={kpis.attendanceDelta} />}
            href={`/management/performance?days=${days}&tab=attendance`}
            accent={kpis.attendancePercent !== null && kpis.attendancePercent >= 80 ? "teal" : kpis.attendancePercent !== null && kpis.attendancePercent < 70 ? "danger" : undefined}
          />
          <KpiCard
            label="Avg Exam Score"
            value={kpis.examAverage !== null ? `${kpis.examAverage}%` : "—"}
            delta={<DeltaTag value={kpis.examDelta} />}
            href={`/management/performance?days=${days}&tab=assessments`}
          />
          <KpiCard
            label="Verified Hours"
            value={fmtHours(kpis.totalVerifiedMinutes)}
            sub={`Class ${fmtHours(kpis.classroomMinutes)} · Lab ${fmtHours(kpis.codingMinutes)}`}
            href={`/management/performance?days=${days}&tab=hours`}
            accent="teal"
          />
          <KpiCard
            label="Need Attention"
            value={kpis.studentsRequiringAttention}
            sub={kpis.studentsWatch > 0 ? `+ ${kpis.studentsWatch} on watch` : "Multi-signal flags"}
            href={`/management/students?days=${days}&status=needs_attention`}
            accent={kpis.studentsRequiringAttention > 0 ? "danger" : "teal"}
          />
        </div>
      </section>

      {/* Section A: Academic Performance Trends */}
      <Section
        title="Academic Performance Trends"
        end={
          <Link href={`/management/performance?days=${days}`} className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
            Full analytics <ArrowRight className="size-4" />
          </Link>
        }
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <TrendChart
            title="Attendance Trend"
            summary={kpis.attendancePercent !== null ? `${kpis.attendancePercent}%` : "Unavailable"}
            delta={<DeltaTag value={kpis.attendanceDelta} />}
            points={trends.map((t) => ({ label: t.label, value: t.attendancePercent }))}
            unit="%"
            max={100}
            color="teal"
            emptyNote="No held attendance registers recorded in this period."
          />
          <TrendChart
            title="Exam Score Trend"
            summary={kpis.examAverage !== null ? `${kpis.examAverage}%` : "Unavailable"}
            delta={<DeltaTag value={kpis.examDelta} />}
            points={trends.map((t) => ({ label: t.label, value: t.examAverage }))}
            unit="%"
            max={100}
            color="indigo"
            emptyNote="No graded examination submissions in this period."
          />
          <TrendChart
            title="Independent Learning Activity"
            summary={fmtHours(kpis.codingMinutes + kpis.lectureMinutes + kpis.readingMinutes)}
            delta={
              <DeltaTag
                value={Math.round((kpis.selfStudyDeltaMinutes / 60) * 10) / 10}
                unit="h"
              />
            }
            points={trends.map((t) => ({ label: t.label, value: t.learningHours }))}
            unit="h"
            max={maxLearnHrs}
            color="slate"
            emptyNote="No verified lab, lecture, or reading activity recorded."
          />
        </div>

        <Panel className="mt-4 p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium tracking-wide text-muted uppercase">
              Verified Learning Hours Breakdown ({days} days · non-overlapping sources)
            </p>
            <span className="num text-xs font-semibold text-ink">{fmtHours(kpis.totalVerifiedMinutes)} total</span>
          </div>
          <HoursBreakdownBar
            classroomMinutes={kpis.classroomMinutes}
            codingMinutes={kpis.codingMinutes}
            lectureMinutes={kpis.lectureMinutes}
            readingMinutes={kpis.readingMinutes}
          />
        </Panel>
      </Section>

      {/* Section D (High-Priority Actionable): Students Requiring Attention */}
      <Section
        title={`Students Requiring Attention (${kpis.studentsRequiringAttention})`}
        end={
          <Link href={`/management/students?days=${days}&status=needs_attention`} className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
            View all students <ArrowRight className="size-4" />
          </Link>
        }
      >
        {attentionStudents.length === 0 ? (
          <Empty title="No academic risk signals right now">
            All active students are meeting attendance, exam, assignment, and learning-activity thresholds for the last {days} days.
          </Empty>
        ) : (
          <TableWrap pin>
            <thead>
              <tr className="border-b border-line bg-sunken/60">
                <th className={th}>Student</th>
                <th className={th}>Batch & Teacher</th>
                <th className={th}>Status</th>
                <th className={th}>Specific Reasons</th>
                <th className={th}>Attendance</th>
                <th className={th}>Exam Avg</th>
                <th className={th} aria-label="Action" />
              </tr>
            </thead>
            <tbody>
              {attentionStudents.map((s) => (
                <tr key={s.id}>
                  <td className={td}>
                    <Link href={`/management/students/${s.id}`} className="flex items-center gap-3 hover:text-teal-700 dark:hover:text-teal-300">
                      <Avatar name={s.name} photo={s.photo} className="size-8 text-xs" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{s.name}</span>
                        {s.rollNumber && <span className="block text-xs text-muted">{s.rollNumber}</span>}
                      </span>
                    </Link>
                  </td>
                  <td className={td}>
                    <span className="block text-sm">{s.batchNames[0] ?? "—"}</span>
                    <span className="block text-xs text-muted">{s.teacherNames[0] ?? "—"}</span>
                  </td>
                  <td className={td}>
                    <AcademicStatusBadge status={s.status} />
                  </td>
                  <td className={td}>
                    <ul className="space-y-0.5 text-xs">
                      {s.signals.slice(0, 3).map((sig) => (
                        <li
                          key={sig.code}
                          className={cx(
                            sig.severity === "high" ? "font-medium text-danger" : "text-warn",
                          )}
                        >
                          • {sig.label}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className={td}>
                    <MetricPct value={s.attendancePercent} />
                  </td>
                  <td className={td}>
                    <MetricPct value={s.examAverage} warnAt={65} dangerAt={50} />
                  </td>
                  <td className={cx(td, "text-right")}>
                    <Link href={`/management/students/${s.id}`} className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400">
                      Inspect →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>

      {/* Section B: Classroom Overview */}
      <Section
        title="Classroom Overview"
        end={
          <Link href={`/management/classrooms?days=${days}`} className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
            All classrooms <ArrowRight className="size-4" />
          </Link>
        }
      >
        {classrooms.length === 0 ? (
          <Empty title="No active classrooms">Active classrooms and batches will appear here.</Empty>
        ) : (
          <TableWrap pin>
            <thead>
              <tr className="border-b border-line bg-sunken/60">
                <th className={th}>Classroom</th>
                <th className={th}>Teacher</th>
                <th className={th}>Students</th>
                <th className={th}>Today</th>
                <th className={th}>Conducted / Sched.</th>
                <th className={th}>Avg Attendance</th>
                <th className={th}>Avg Score</th>
              </tr>
            </thead>
            <tbody>
              {classrooms.slice(0, 10).map((c) => (
                <tr key={c.id}>
                  <td className={td}>
                    <Link href={`/management/classrooms/${c.id}?days=${days}`} className="font-medium hover:text-teal-700 dark:hover:text-teal-300">
                      {c.name}
                    </Link>
                    <span className="block text-xs text-muted">{c.subjectName}</span>
                  </td>
                  <td className={td}>
                    <Link href={`/management/teachers/${c.teacherId}?days=${days}`} className="text-sm text-muted hover:text-ink">
                      {c.teacherName}
                    </Link>
                  </td>
                  <td className={cx(td, "num text-sm")}>{c.studentCount}</td>
                  <td className={cx(td, "num text-sm")}>
                    {c.hasSchedule ? (c.todayScheduled > 0 ? `${c.todayScheduled} planned` : "Off today") : <span className="text-muted">Unscheduled</span>}
                  </td>
                  <td className={cx(td, "num text-sm")}>
                    <span className="font-medium">{c.conductedClasses}</span>
                    <span className="text-muted"> / {c.hasSchedule ? c.scheduledClasses : "—"}</span>
                  </td>
                  <td className={td}>
                    <MetricPct value={c.avgAttendancePercent} />
                  </td>
                  <td className={td}>
                    <MetricPct value={c.avgExamScore} warnAt={65} dangerAt={50} />
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>

      {/* Sections C & E: Teacher Activity + Recent Academic Activity */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Section
          title="Teacher Activity"
          end={
            <Link href={`/management/teachers?days=${days}`} className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
              All teachers <ArrowRight className="size-4" />
            </Link>
          }
        >
          {teachers.length === 0 ? (
            <Empty title="No active teachers" />
          ) : (
            <TableWrap pin>
              <thead>
                <tr className="border-b border-line bg-sunken/60">
                  <th className={th}>Teacher</th>
                  <th className={th}>Conducted</th>
                  <th className={th}>Teaching Hrs</th>
                  <th className={th}>Register %</th>
                  <th className={th}>Student Context</th>
                </tr>
              </thead>
              <tbody>
                {teachers.slice(0, 8).map((t) => (
                  <tr key={t.id}>
                    <td className={td}>
                      <Link href={`/management/teachers/${t.id}?days=${days}`} className="flex items-center gap-2.5 hover:text-teal-700 dark:hover:text-teal-300">
                        <Avatar name={t.name} photo={t.photo} className="size-8 text-xs" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{t.name}</span>
                          <span className="block text-xs text-muted">
                            {plural(t.batchCount, "batch", "batches")} · {plural(t.studentCount, "student")}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className={cx(td, "num text-sm")}>
                      <span className="font-medium">{t.conductedClasses}</span>
                      <span className="text-muted"> / {t.hasSchedule ? t.scheduledClasses : "—"}</span>
                    </td>
                    <td className={cx(td, "num text-sm font-medium")}>{fmtHours(t.conductedMinutes)}</td>
                    <td className={td}>
                      <MetricPct value={t.attendanceCompletionPercent} warnAt={80} dangerAt={60} unavailable="Untimed" />
                    </td>
                    <td className={td}>
                      <span className="num block text-xs">
                        Att: <strong>{t.avgAttendancePercent !== null ? `${t.avgAttendancePercent}%` : "—"}</strong> · Exam:{" "}
                        <strong>{t.avgExamScore !== null ? `${t.avgExamScore}%` : "—"}</strong>
                      </span>
                      {t.examDelta !== null && (
                        <span className={cx("num block text-xs", t.examDelta >= 0 ? "text-teal-700 dark:text-teal-400" : "text-danger")}>
                          {t.examDelta >= 0 ? `+${t.examDelta}` : t.examDelta} pts trend
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Section>

        <Section title="Recent Academic Activity">
          {recentActivity.length === 0 ? (
            <Empty title="No recent activity">Completed classes, attendance logs, exams, and feedback will show here.</Empty>
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {recentActivity.slice(0, 8).map((ev) => {
                const Icon = EVENT_ICON[ev.kind] ?? Clock;
                return (
                  <Link
                    key={ev.id}
                    href={ev.href}
                    className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-sunken/70"
                  >
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-sunken text-muted">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{ev.title}</span>
                      <span className="block truncate text-xs text-muted">{ev.detail}</span>
                    </span>
                    <span className="num shrink-0 text-xs text-muted">{fmtDateTime(new Date(ev.at))}</span>
                  </Link>
                );
              })}
            </Panel>
          )}
        </Section>
      </div>
    </div>
  );
}
