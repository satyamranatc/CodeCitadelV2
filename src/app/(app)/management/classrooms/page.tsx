import type { Metadata } from "next";
import { Stats, time, WindowSwitch } from "@/components/management/charts";
import { ManagementClassroomsTable } from "@/components/management/classrooms-view";
import { RoadArt } from "@/components/roadmap-art";
import { LinkButton, PageHeader } from "@/components/ui";
import { requirePagePermission } from "@/lib/session";
import { getManagementClassrooms, normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Classes" };

export default async function ManagementClassroomsPage({ searchParams }: PageProps<"/management/classrooms">) {
  const user = await requirePagePermission("reports:view:institute"), days = normalizeDays((await searchParams).days, 30), { classrooms, teachers, subjects } = await getManagementClassrooms(user, days);
  const sum = (of: (c: (typeof classrooms)[number]) => number) => classrooms.reduce((n, c) => n + of(c), 0);
  return (
    <>
      <PageHeader title="Classes" art={<RoadArt name="books" />} lead="Which classes are running well, and which ones need a look."><LinkButton variant="secondary" href={`/management/reports?kind=classrooms&days=${days}`}>Download</LinkButton></PageHeader>
      <div className="mb-5"><WindowSwitch days={days} basePath="/management/classrooms" /></div>
      <Stats className="mb-8" items={[
        { label: classrooms.length === 1 ? "Class" : "Classes", value: classrooms.length },
        { label: "Seats filled", value: sum((c) => c.studentCount), sub: "Some students are in two classes" },
        { label: "Classes held", value: sum((c) => c.conductedClasses), sub: `Last ${days} days` },
        { label: "Time taught", value: time(sum((c) => c.conductedMinutes)) },
      ]} />
      <ManagementClassroomsTable classrooms={classrooms} teachers={teachers} subjects={subjects} days={days} />
    </>
  );
}
