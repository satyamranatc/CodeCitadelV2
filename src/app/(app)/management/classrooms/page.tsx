import type { Metadata } from "next";
import { KpiCard, WindowSwitch } from "@/components/management/charts";
import { ManagementClassroomsTable } from "@/components/management/classrooms-view";
import { LinkButton } from "@/components/ui";
import { fmtHours } from "@/lib/management-analytics";
import { requirePagePermission } from "@/lib/session";
import { getManagementClassrooms, normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Classrooms · Academic Management" };

export default async function ManagementClassroomsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePagePermission("reports:view:institute");
  const sp = await searchParams;
  const days = normalizeDays(sp.days, 30);
  const data = await getManagementClassrooms(user, days);

  const totalStudents = data.classrooms.reduce((n, c) => n + c.studentCount, 0);
  const totalConducted = data.classrooms.reduce((n, c) => n + c.conductedClasses, 0);
  const totalMins = data.classrooms.reduce((n, c) => n + c.conductedMinutes, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-medium tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Academic Operations
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Classrooms</h1>
          <p className="mt-1 text-sm text-muted">
            Batch delivery, scheduled vs conducted classes, attendance, examination averages, and assignment completion.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <WindowSwitch days={days} basePath="/management/classrooms" />
          <LinkButton href={`/management/reports?kind=classrooms&days=${days}`} variant="secondary" size="sm">
            Export CSV
          </LinkButton>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard label="Active Classrooms" value={data.classrooms.length} />
        <KpiCard label="Total Enrollments" value={totalStudents} sub="Across active batches" />
        <KpiCard label="Conducted Sessions" value={totalConducted} sub={`In last ${days} days`} />
        <KpiCard label="Teaching Hours" value={fmtHours(totalMins)} accent="teal" />
      </div>

      <ManagementClassroomsTable
        classrooms={data.classrooms}
        teachers={data.teachers}
        subjects={data.subjects}
        days={days}
      />
    </div>
  );
}
