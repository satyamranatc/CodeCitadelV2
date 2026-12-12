import type { Metadata } from "next";
import { ExamMonitor } from "@/components/exam-monitor";
import { requirePageUser } from "@/lib/session";
import { examForStaff } from "@/server/exams";
import { monitorSnapshot } from "@/server/monitor";
export const metadata: Metadata = { title: "Monitor" };
export default async function Monitor({ params }: PageProps<"/exams/[id]/monitor">) {
  const user = await requirePageUser("teacher", "admin");
  const { id } = await params;
  return <ExamMonitor examId={id} initial={await monitorSnapshot(await examForStaff(id, user))} />;
}
