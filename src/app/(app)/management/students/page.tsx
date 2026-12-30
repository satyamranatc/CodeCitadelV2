import type { Metadata } from "next";
import { LOW_MARKS, Stats, time, WindowSwitch } from "@/components/management/charts";
import { ManagementStudentsTable } from "@/components/management/students-table";
import { RoadArt } from "@/components/roadmap-art";
import { LinkButton, PageHeader } from "@/components/ui";
import { LOW } from "@/lib/attendance";
import { requirePagePermission } from "@/lib/session";
import { getManagementStudents, normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Students" };
const average = (list: (number | null)[]) => { const n = list.filter((x) => x !== null); return n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : null; };

export default async function ManagementStudentsPage({ searchParams }: PageProps<"/management/students">) {
  const user = await requirePagePermission("reports:view:institute"), sp = await searchParams, days = normalizeDays(sp.days, 30), one = (k: string) => (typeof sp[k] === "string" ? sp[k] : "");
  const { students, teachers, classrooms } = await getManagementStudents(user, days);
  const need = students.filter((s) => s.status === "needs_attention").length, came = average(students.map((s) => s.attendancePercent)), marks = average(students.map((s) => s.examAverage));
  return (
    <>
      <PageHeader title="Students" art={<RoadArt name="plant" />} lead="How each student is doing, with those who need a talk on top."><LinkButton variant="secondary" href={`/management/reports?kind=students&days=${days}`}>Download</LinkButton></PageHeader>
      <div className="mb-5"><WindowSwitch days={days} basePath="/management/students" extra={{ status: one("status"), teacher: one("teacher"), batch: one("batch") }} /></div>
      <Stats className="mb-8" items={[
        { label: need === 1 ? "Needs attention" : "Need attention", value: need, sub: `of ${students.length}`, bad: need > 0 },
        { label: "Average attendance", value: came === null ? "None yet" : `${came}%`, bad: came !== null && came < LOW },
        { label: "Average in exams", value: marks === null ? "None yet" : `${marks}%`, bad: marks !== null && marks < LOW_MARKS },
        { label: "Learning time", value: time(students.reduce((n, s) => n + s.totalLearningMinutes, 0)), sub: "All together" },
      ]} />
      {/* A new address from another page starts the list again with its filters. */}
      <ManagementStudentsTable key={`${one("status")} ${one("teacher")} ${one("batch")}`} students={students} teachers={teachers} classrooms={classrooms} initialStatus={one("status") || "all"} initialTeacher={one("teacher")} initialBatch={one("batch")} />
    </>
  );
}
