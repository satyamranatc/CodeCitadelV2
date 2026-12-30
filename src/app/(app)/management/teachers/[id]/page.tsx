import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@/components/icons";
import Link from "@/components/link";
import { AcademicStatusBadge, DeltaTag, KpiCard, MetricPct, WindowSwitch } from "@/components/management/charts";
import { Avatar, Empty, Panel, Section, TableWrap, cx, td, th } from "@/components/ui";
import { fmtDate, fmtDateTime, plural } from "@/lib/format";
import { fmtHours } from "@/lib/management-analytics";
import { requirePagePermission } from "@/lib/session";
import { getManagementTeacherProfile, normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Teacher Profile · Academic Management" };

export default async function ManagementTeacherProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePagePermission("reports:view:institute");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const days = normalizeDays(sp.days, 30);

  const profile = await getManagementTeacherProfile(user, id, days);
  if (!profile) notFound();

  const { teacher, batches, students, recentSessions, recentExams, recentFeedback } = profile;
  const attentionStudents = students.filter((s) => s.status === "needs_attention" || s.status === "watch");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/management/teachers?days=${days}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Back to Teachers
        </Link>
        <WindowSwitch days={days} basePath={`/management/teachers/${teacher.id}`} />
      </div>

      {/* Teacher Header & Holistic KPIs */}
      <Panel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar name={teacher.name} photo={teacher.photo} className="size-14 text-lg" />
            <div>
              <h1 className="text-xl font-semibold sm:text-2xl">{teacher.name}</h1>
              <p className="text-sm text-muted">
                {teacher.email} · {plural(teacher.batchCount, "assigned classroom")} · {plural(teacher.studentCount, "student")}
              </p>
            </div>
          </div>
          {teacher.examDelta !== null && <DeltaTag value={teacher.examDelta} />}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <KpiCard
            label="Conducted / Sched."
            value={`${teacher.conductedClasses} / ${teacher.hasSchedule ? teacher.scheduledClasses : "—"}`}
            sub={`Last ${days} days`}
          />
          <KpiCard
            label="Actual Teaching Hrs"
            value={fmtHours(teacher.conductedMinutes)}
            sub={teacher.hasSchedule ? `of ${fmtHours(teacher.scheduledMinutes)} scheduled` : "Untimed slots"}
            accent="teal"
          />
          <KpiCard
            label="Register Completion"
            value={teacher.attendanceCompletionPercent !== null ? `${teacher.attendanceCompletionPercent}%` : "—"}
            sub={`${teacher.attendanceRecorded} registers`}
          />
          <KpiCard
            label="Batch Attendance"
            value={teacher.avgAttendancePercent !== null ? `${teacher.avgAttendancePercent}%` : "—"}
            sub="Across assigned batches"
          />
          <KpiCard
            label="Assessments"
            value={teacher.examsCreated + teacher.assignmentsCreated}
            sub={`${teacher.examsCreated} exams · ${teacher.assignmentsCreated} HW`}
          />
          <KpiCard
            label="Student Exam Avg"
            value={teacher.avgExamScore !== null ? `${teacher.avgExamScore}%` : "—"}
            sub={`${teacher.studentsNeedingAttention} need attention`}
          />
        </div>
      </Panel>

      {/* Assigned Classrooms */}
      <Section title={`Assigned Classrooms (${batches.length})`}>
        {batches.length === 0 ? (
          <Empty title="No active classrooms assigned" />
        ) : (
          <TableWrap pin>
            <thead>
              <tr className="border-b border-line bg-sunken/60">
                <th className={th}>Classroom</th>
                <th className={th}>Students</th>
                <th className={th}>Conducted / Sched.</th>
                <th className={th}>Teaching Hrs</th>
                <th className={th}>Avg Attendance</th>
                <th className={th}>Avg Exam</th>
                <th className={th}>Assignments</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((c) => (
                <tr key={c.id}>
                  <td className={td}>
                    <Link href={`/management/classrooms/${c.id}?days=${days}`} className="font-medium hover:text-teal-700 dark:hover:text-teal-300">
                      {c.name}
                    </Link>
                    <span className="block text-xs text-muted">{c.subjectName}</span>
                  </td>
                  <td className={cx(td, "num text-sm")}>{c.studentCount}</td>
                  <td className={cx(td, "num text-sm")}>
                    {c.conductedClasses} / {c.hasSchedule ? c.scheduledClasses : "—"}
                  </td>
                  <td className={cx(td, "num text-sm font-medium")}>{fmtHours(c.conductedMinutes)}</td>
                  <td className={td}><MetricPct value={c.avgAttendancePercent} /></td>
                  <td className={td}><MetricPct value={c.avgExamScore} warnAt={65} dangerAt={50} /></td>
                  <td className={td}><MetricPct value={c.assignmentCompletionPercent} warnAt={70} dangerAt={50} /></td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>

      {/* Live Sessions & Exams */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Section title="Recent Live Sessions">
          {recentSessions.length === 0 ? (
            <Empty title="No live sessions recorded in this period" />
          ) : (
            <TableWrap>
              <thead>
                <tr className="border-b border-line bg-sunken/60">
                  <th className={th}>Classroom</th>
                  <th className={th}>Started</th>
                  <th className={th}>Duration</th>
                  <th className={th}>Joined</th>
                </tr>
              </thead>
              <tbody>
                {recentSessions.map((s) => (
                  <tr key={s.id}>
                    <td className={td}>
                      <span className="block font-medium">{s.batchName}</span>
                      <span className="block text-xs text-muted">{s.title}</span>
                    </td>
                    <td className={cx(td, "num text-xs text-muted")}>{fmtDateTime(new Date(s.startedAt))}</td>
                    <td className={cx(td, "num text-sm")}>{s.minutes > 0 ? fmtHours(s.minutes) : "—"}</td>
                    <td className={cx(td, "num text-sm")}>{s.joined}</td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Section>

        <Section title="Recent Examinations">
          {recentExams.length === 0 ? (
            <Empty title="No examinations found" />
          ) : (
            <TableWrap>
              <thead>
                <tr className="border-b border-line bg-sunken/60">
                  <th className={th}>Exam</th>
                  <th className={th}>Date</th>
                  <th className={th}>Graded</th>
                  <th className={th}>Average</th>
                </tr>
              </thead>
              <tbody>
                {recentExams.map((e) => (
                  <tr key={e.id}>
                    <td className={td}>
                      <Link href={`/management/exams/${e.id}`} className="block font-medium hover:text-teal-700 dark:hover:text-teal-300">
                        {e.title}
                      </Link>
                      <span className="block text-xs text-muted">{e.subject}</span>
                    </td>
                    <td className={cx(td, "num text-xs text-muted")}>{fmtDate(new Date(e.startDate))}</td>
                    <td className={cx(td, "num text-sm")}>{e.submissions}</td>
                    <td className={td}><MetricPct value={e.average} warnAt={65} dangerAt={50} /></td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </Section>
      </div>

      {/* Students Requiring Attention + Recent Teacher Feedback */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Section title={`Students Requiring Attention (${attentionStudents.length})`}>
          {attentionStudents.length === 0 ? (
            <Empty title="No flagged students in assigned batches" />
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {attentionStudents.slice(0, 8).map((s) => (
                <Link
                  key={s.id}
                  href={`/management/students/${s.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-sunken/60"
                >
                  <div className="min-w-0">
                    <span className="block truncate font-medium">{s.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {s.signals.map((x) => x.label).join(" · ")}
                    </span>
                  </div>
                  <AcademicStatusBadge status={s.status} />
                </Link>
              ))}
            </Panel>
          )}
        </Section>

        <Section title="Recent Teacher Feedback Given">
          {recentFeedback.length === 0 ? (
            <Empty title="No recent written feedback on submissions" />
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {recentFeedback.map((f) => (
                <div key={f.id} className="space-y-1 p-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <Link href={`/management/students/${f.studentId}`} className="font-medium text-ink hover:underline">
                      {f.studentName}
                    </Link>
                    <span className="num text-muted">{fmtDateTime(new Date(f.at))}</span>
                  </div>
                  <p className="line-clamp-2 text-sm text-muted">{f.feedback}</p>
                </div>
              ))}
            </Panel>
          )}
        </Section>
      </div>
    </div>
  );
}
