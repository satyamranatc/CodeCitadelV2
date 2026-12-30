import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "@/components/icons";
import Link from "@/components/link";
import { AcademicStatusBadge, KpiCard, MetricPct, WindowSwitch } from "@/components/management/charts";
import { Avatar, Empty, LinkButton, Panel, Section, TableWrap, cx, td, th } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { fmtHours } from "@/lib/management-analytics";
import { requirePagePermission } from "@/lib/session";
import { getManagementClassroomDetail, normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Classroom Overview · Academic Management" };

export default async function ManagementClassroomDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePagePermission("reports:view:institute");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const days = normalizeDays(sp.days, 30);

  const detail = await getManagementClassroomDetail(user, id, days);
  if (!detail) notFound();

  const { classroom, students, exams, assignments, registers } = detail;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/management/classrooms?days=${days}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="size-4" /> Back to Classrooms
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <WindowSwitch days={days} basePath={`/management/classrooms/${classroom.id}`} />
          <LinkButton href={`/management/reports?kind=students&batch=${classroom.id}&days=${days}`} variant="secondary" size="sm">
            Export batch
          </LinkButton>
        </div>
      </div>

      {/* Classroom Header */}
      <Panel className="p-5 sm:p-6">
        <p className="text-xs font-medium tracking-wider text-teal-700 uppercase dark:text-teal-400">
          {classroom.subjectName}
          {classroom.section ? ` · ${classroom.section}` : ""}
        </p>
        <h1 className="mt-1 text-2xl font-semibold">{classroom.name}</h1>
        <p className="mt-1 text-sm text-muted">
          Assigned teacher:{" "}
          <Link href={`/management/teachers/${classroom.teacherId}?days=${days}`} className="font-medium text-ink hover:underline">
            {classroom.teacherName}
          </Link>{" "}
          · {classroom.studentCount} enrolled students · {classroom.lecturesCount} lectures posted
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <KpiCard
            label="Conducted / Sched."
            value={`${classroom.conductedClasses} / ${classroom.hasSchedule ? classroom.scheduledClasses : "—"}`}
            sub={`Last ${days} days`}
          />
          <KpiCard
            label="Actual Teaching Hrs"
            value={fmtHours(classroom.conductedMinutes)}
            sub={classroom.hasSchedule ? `of ${fmtHours(classroom.scheduledMinutes)} sched.` : "No slots"}
            accent="teal"
          />
          <KpiCard
            label="Avg Attendance"
            value={classroom.avgAttendancePercent !== null ? `${classroom.avgAttendancePercent}%` : "—"}
          />
          <KpiCard
            label="Avg Exam Score"
            value={classroom.avgExamScore !== null ? `${classroom.avgExamScore}%` : "—"}
          />
          <KpiCard
            label="Assignments"
            value={classroom.assignmentCompletionPercent !== null ? `${classroom.assignmentCompletionPercent}%` : "—"}
            sub={`${classroom.assignmentTotal} published`}
          />
          <KpiCard
            label="Need Attention"
            value={classroom.studentsNeedingAttention}
            accent={classroom.studentsNeedingAttention > 0 ? "danger" : "teal"}
          />
        </div>
      </Panel>

      {/* Student-Level Performance */}
      <Section title={`Student-Level Performance (${students.length})`}>
        {students.length === 0 ? (
          <Empty title="No students enrolled in this classroom" />
        ) : (
          <TableWrap pin>
            <thead>
              <tr className="border-b border-line bg-sunken/60">
                <th className={th}>Student</th>
                <th className={th}>Attendance</th>
                <th className={th}>Exam Avg</th>
                <th className={th}>Assignments</th>
                <th className={th}>Class Hrs</th>
                <th className={th}>Coding Hrs</th>
                <th className={th}>Status & Signals</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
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
                  <td className={td}><MetricPct value={s.attendancePercent} /></td>
                  <td className={td}><MetricPct value={s.examAverage} warnAt={65} dangerAt={50} /></td>
                  <td className={cx(td, "num text-sm")}>
                    {s.assignmentTotal > 0 ? `${s.assignmentCompleted}/${s.assignmentTotal}` : <span className="text-muted">—</span>}
                  </td>
                  <td className={cx(td, "num text-sm")}>{fmtHours(s.classroomMinutes)}</td>
                  <td className={cx(td, "num text-sm")}>{fmtHours(s.codingMinutes)}</td>
                  <td className={td}>
                    <AcademicStatusBadge status={s.status} />
                    {s.signals[0] && (
                      <span className="mt-1 block max-w-[14rem] truncate text-[11px] text-muted">{s.signals[0].label}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Section>

      {/* Attendance Registers, Exams, Assignments */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Recent Attendance Registers">
          {registers.length === 0 ? (
            <Empty title="No held registers in this window" />
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {registers.map((r) => (
                <div key={r.day} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span className="num font-medium">{r.day}</span>
                  <span className="num text-xs text-muted">
                    {r.present}/{r.total} present
                  </span>
                  <MetricPct value={r.percent} />
                </div>
              ))}
            </Panel>
          )}
        </Section>

        <Section title="Classroom Exams">
          {exams.length === 0 ? (
            <Empty title="No exams assigned to this batch" />
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {exams.map((e) => (
                <Link key={e.id} href={`/management/exams/${e.id}`} className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-sunken/60">
                  <div className="min-w-0">
                    <span className="block truncate font-medium">{e.title}</span>
                    <span className="num block text-xs text-muted">
                      {fmtDate(new Date(e.startDate))} · {e.submissions} graded
                    </span>
                  </div>
                  <MetricPct value={e.average} warnAt={65} dangerAt={50} />
                </Link>
              ))}
            </Panel>
          )}
        </Section>

        <Section title="Published Assignments">
          {assignments.length === 0 ? (
            <Empty title="No published assignments yet" />
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {assignments.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <span className="block truncate font-medium">{a.title}</span>
                    <span className="num block text-xs text-muted">
                      {a.dueAt ? `Due ${fmtDate(new Date(a.dueAt))}` : "No due date"}
                    </span>
                  </div>
                  <span className="num shrink-0 text-xs font-medium">
                    {a.submitted}/{a.totalStudents}
                  </span>
                </div>
              ))}
            </Panel>
          )}
        </Section>
      </div>
    </div>
  );
}
