import type { Metadata } from "next";
import { ExamForm } from "@/components/exam-forms";
import { PageHeader } from "@/components/ui";
import { toLocalInput } from "@/lib/format";
import { requirePagePermission } from "@/lib/session";
import { listClasses } from "@/server/classes";
export const metadata: Metadata = { title: "New exam" };
export default async function NewExam() {
  const user = await requirePagePermission("exams:manage");
  return <><PageHeader title="New exam" lead="Nothing is visible to students until you publish." /><ExamForm classes={(await listClasses(user)).map(({ id, name }) => ({ id, name }))} value={{ kind: "exam", title: "", subject: "", description: "", duration: 30, startDate: toLocalInput(new Date()), endDate: "", examType: "classroom", batches: [], passingPercent: 40, negativeMarking: 0, maxAttempts: 1, shuffleQuestions: true, shuffleOptions: true, monitoring: "standard", violationLimit: 0, answerVisibility: "after-close", programmingLanguage: "python" }} /></>;
}
