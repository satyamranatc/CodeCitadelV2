import type { Metadata } from "next";
import { ManagementExamsView } from "@/components/management/exams-view";
import { RoadArt } from "@/components/roadmap-art";
import { LinkButton, PageHeader } from "@/components/ui";
import { requirePagePermission } from "@/lib/session";
import { getManagementExams } from "@/server/management-ops";

export const metadata: Metadata = { title: "Exams" };

export default async function ManagementExamsPage({ searchParams }: PageProps<"/management/exams">) {
  const user = await requirePagePermission("reports:view:institute"), sp = await searchParams, data = await getManagementExams(user), one = (k: string) => (typeof sp[k] === "string" ? sp[k] : "");
  return (
    <>
      <PageHeader title="Exams" art={<RoadArt name="target" />} lead="How every exam went. Open one for its report and each student’s marks."><LinkButton variant="secondary" href="/management/reports?kind=exams">Download</LinkButton></PageHeader>
      <ManagementExamsView key={`${one("teacher")} ${one("subject")} ${one("batch")}`} exams={data.exams} teachers={data.teachers} subjects={data.subjects} classrooms={data.classrooms} nowMs={data.generatedAt} initialTeacher={one("teacher")} initialSubject={one("subject")} initialBatch={one("batch")} />
    </>
  );
}
