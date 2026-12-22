import type { Metadata } from "next";
import { ExamForm } from "@/components/exam-forms";
import { RoadArt } from "@/components/roadmap-art";
import { PageHeader } from "@/components/ui";
import { toLocalInput } from "@/lib/format";
import { requirePagePermission } from "@/lib/session";
import { listClasses, subjectOptions } from "@/server/classes";
export const metadata: Metadata = { title: "New exam" };
export default async function NewExam({ searchParams }: { searchParams: Promise<{ subject?: string; kind?: string; type?: string }> }) {
  const user = await requirePagePermission("exams:manage");
  const { subject, kind, type } = await searchParams, [classes, subjects] = await Promise.all([listClasses(user), subjectOptions()]);
  return <><PageHeader title="New exam" art={<RoadArt name="target" />} lead="Nothing is visible to students until you publish." /><ExamForm subjects={subjects.map((s) => s.name)} classes={classes.map(({ id, name }) => ({ id, name }))} value={{ kind: kind === "quiz" ? "quiz" : "exam", title: "", subject: subject?.trim() ?? "", description: "", duration: 30, startDate: toLocalInput(new Date()), endDate: "", examType: type === "open" ? "open" : "classroom", batches: [], passingPercent: 40, negativeMarking: 0, maxAttempts: 1, shuffleQuestions: true, shuffleOptions: true, monitoring: kind === "quiz" ? "off" : "standard", violationLimit: 0, answerVisibility: "after-close", programmingLanguage: "python" }} /></>;
}
