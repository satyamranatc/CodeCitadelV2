import type { Metadata } from "next";
import { Stats, time, WindowSwitch } from "@/components/management/charts";
import { ManagementTeachersTable } from "@/components/management/teachers-view";
import { RoadArt } from "@/components/roadmap-art";
import { LinkButton, PageHeader } from "@/components/ui";
import { plural } from "@/lib/format";
import { requirePagePermission } from "@/lib/session";
import { getManagementTeachers, normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Teachers" };

export default async function ManagementTeachersPage({ searchParams }: PageProps<"/management/teachers">) {
  const user = await requirePagePermission("reports:view:institute"), days = normalizeDays((await searchParams).days, 30), { teachers } = await getManagementTeachers(user, days);
  const sum = (of: (t: (typeof teachers)[number]) => number) => teachers.reduce((n, t) => n + of(t), 0), exams = sum((t) => t.examsCreated), work = sum((t) => t.assignmentsCreated);
  return (
    <>
      <PageHeader title="Teachers" art={<RoadArt name="lifter" />} lead="How many classes each teacher held, and how their students are doing."><LinkButton variant="secondary" href={`/management/reports?kind=teachers&days=${days}`}>Download</LinkButton></PageHeader>
      <div className="mb-5"><WindowSwitch days={days} basePath="/management/teachers" /></div>
      <Stats className="mb-8" items={[
        { label: teachers.length === 1 ? "Teacher" : "Teachers", value: teachers.length },
        { label: "Classes held", value: sum((t) => t.conductedClasses), sub: `Last ${days} days` },
        { label: "Time taught", value: time(sum((t) => t.conductedMinutes)) },
        { label: "Exams and homework", value: exams + work, sub: `${plural(exams, "exam")}, ${plural(work, "homework", "homeworks")}` },
      ]} />
      <ManagementTeachersTable teachers={teachers} days={days} />
    </>
  );
}
