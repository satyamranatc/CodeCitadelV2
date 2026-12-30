import type { Metadata } from "next";
import { KpiCard, WindowSwitch } from "@/components/management/charts";
import { ManagementTeachersTable } from "@/components/management/teachers-view";
import { LinkButton } from "@/components/ui";
import { fmtHours } from "@/lib/management-analytics";
import { requirePagePermission } from "@/lib/session";
import { getManagementTeachers, normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Teachers · Academic Management" };

export default async function ManagementTeachersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePagePermission("reports:view:institute");
  const sp = await searchParams;
  const days = normalizeDays(sp.days, 30);
  const data = await getManagementTeachers(user, days);

  const totalConducted = data.teachers.reduce((n, t) => n + t.conductedClasses, 0);
  const totalMinutes = data.teachers.reduce((n, t) => n + t.conductedMinutes, 0);
  const totalAssessments = data.teachers.reduce((n, t) => n + t.examsCreated + t.assignmentsCreated, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-medium tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Academic Operations
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Teachers</h1>
          <p className="mt-1 text-sm text-muted">
            Teaching delivery, actual conducted hours, register completion, and batch context across faculty.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <WindowSwitch days={days} basePath="/management/teachers" />
          <LinkButton href={`/management/reports?kind=teachers&days=${days}`} variant="secondary" size="sm">
            Export CSV
          </LinkButton>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard label="Active Teachers" value={data.teachers.length} />
        <KpiCard label="Classes Conducted" value={totalConducted} sub={`In last ${days} days`} />
        <KpiCard label="Actual Teaching Hours" value={fmtHours(totalMinutes)} accent="teal" />
        <KpiCard label="Assessments Created" value={totalAssessments} sub="Exams & assignments" />
      </div>

      <ManagementTeachersTable teachers={data.teachers} days={days} />
    </div>
  );
}
