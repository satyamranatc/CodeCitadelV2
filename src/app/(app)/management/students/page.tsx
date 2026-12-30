import type { Metadata } from "next";
import { KpiCard, WindowSwitch } from "@/components/management/charts";
import { ManagementStudentsTable } from "@/components/management/students-table";
import { LinkButton } from "@/components/ui";
import { fmtHours } from "@/lib/management-analytics";
import { requirePagePermission } from "@/lib/session";
import { getManagementStudents, normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Students · Academic Management" };

export default async function ManagementStudentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePagePermission("reports:view:institute");
  const sp = await searchParams;
  const days = normalizeDays(sp.days, 30);
  const initialStatus = typeof sp.status === "string" ? sp.status : "all";
  const initialTeacher = typeof sp.teacher === "string" ? sp.teacher : "";
  const initialBatch = typeof sp.batch === "string" ? sp.batch : "";

  const data = await getManagementStudents(user, days);
  const needs = data.students.filter((s) => s.status === "needs_attention").length;
  const attList = data.students.map((s) => s.attendancePercent).filter((x): x is number => x !== null);
  const examList = data.students.map((s) => s.examAverage).filter((x): x is number => x !== null);
  const avgAtt = attList.length ? Math.round(attList.reduce((a, b) => a + b, 0) / attList.length) : null;
  const avgExam = examList.length ? Math.round(examList.reduce((a, b) => a + b, 0) / examList.length) : null;
  const totalLearnMins = data.students.reduce((n, s) => n + s.totalLearningMinutes, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-medium tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Academic Operations
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Students</h1>
          <p className="mt-1 text-sm text-muted">
            Monitor attendance, examination scores, assignments, and verified learning hours per student.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <WindowSwitch days={days} basePath="/management/students" />
          <LinkButton href={`/management/reports?kind=students&days=${days}`} variant="secondary" size="sm">
            Export CSV
          </LinkButton>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard label="Active Students" value={data.students.length} />
        <KpiCard label="Avg Attendance" value={avgAtt !== null ? `${avgAtt}%` : "—"} />
        <KpiCard label="Avg Exam Score" value={avgExam !== null ? `${avgExam}%` : "—"} />
        <KpiCard
          label="Need Attention"
          value={needs}
          sub={`${fmtHours(totalLearnMins)} total verified`}
          accent={needs > 0 ? "danger" : "teal"}
        />
      </div>

      <ManagementStudentsTable
        students={data.students}
        teachers={data.teachers}
        classrooms={data.classrooms}
        initialStatus={initialStatus}
        initialTeacher={initialTeacher}
        initialBatch={initialBatch}
      />
    </div>
  );
}
