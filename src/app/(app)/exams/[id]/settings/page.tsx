import type { Metadata } from "next";
import { ActionButton } from "@/components/client";
import { ExamForm } from "@/components/exam-forms";
import { defaultMonitoring } from "@/lib/exam-core";
import { toLocalInput } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { deleteExam } from "@/server/actions/exams";
import { listClasses } from "@/server/classes";
import { examForStaff } from "@/server/exams";
export const metadata: Metadata = { title: "Exam settings" };
export default async function ExamSettings({ params }: PageProps<"/exams/[id]/settings">) {
  const user = await requirePageUser("teacher", "admin");
  const { id } = await params;
  const e = await examForStaff(id, user), classes = await listClasses(user);
  return <div className="space-y-14"><ExamForm classes={classes.map(({ id, name }) => ({ id, name }))} value={{
    id, kind: e.kind ?? "exam", title: e.title, subject: e.subject, description: e.description, duration: e.duration, startDate: toLocalInput(e.startDate), endDate: toLocalInput(e.endDate), examType: e.examType,
    batches: e.batches.map(String).filter((b) => classes.some((c) => c.id === b)), passingPercent: e.passingPercent ?? (e.totalMarks ? Math.round((e.passingMarks / e.totalMarks) * 100) : 40), negativeMarking: e.negativeMarking, maxAttempts: e.maxAttempts ?? 0,
    shuffleQuestions: e.shuffleQuestions, shuffleOptions: e.shuffleOptions, monitoring: defaultMonitoring(e), violationLimit: e.violationLimit ?? 0, answerVisibility: e.answerVisibility ?? "after-submit", programmingLanguage: e.programmingLanguage || "python",
  }} /><section className="max-w-3xl border-t border-line pt-7"><h2>Delete exam</h2><p className="mt-1 mb-4 text-muted">A closed exam keeps its results for good, so you rarely need this. Deleting takes the questions and every student’s result with it.</p><ActionButton variant="danger" goTo="/exams" action={deleteExam.bind(null, { id })} confirm={{ title: "Delete this exam?", body: "Its questions and student attempts will be deleted too. This can't be undone.", cta: "Delete exam" }}>Delete exam</ActionButton></section></div>;
}
