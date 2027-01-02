import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { ExamRoom } from "@/components/exam-room";
import { readSeen, SEEN_COOKIE } from "@/lib/citadel";
import { defaultMonitoring } from "@/lib/exam-core";
import { Attempt } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { AttemptDoc } from "@/lib/types";
import { isLearnerRole, takesExams } from "@/lib/rbac";
import { findExam, studentCanOpen } from "@/server/exams";
import { blocksOf } from "@/server/student-home";
export const metadata: Metadata = { title: "Exam" };

export default async function Take({ params }: PageProps<"/exams/[id]/take">) {
  const user = await requirePageUser();
  const { id } = await params;
  if (!takesExams(user.role)) redirect(`/exams/${id}`);
  const exam = await findExam(id);
  if (!exam || !(await studentCanOpen(exam, user))) notFound();
  // Only students have a citadel on their Home. Without the count an exam still opens, and handing in shows a plain tick.
  const [attempt, blocks] = await Promise.all([Attempt.findOne({ examId: id, studentId: user.id }).select("status").lean<AttemptDoc>(), isLearnerRole(user.role) ? blocksOf(user.id).catch(() => null) : null]);
  const built = blocks === null ? null : { blocks, seen: readSeen((await cookies()).get(SEEN_COOKIE)?.value, user.id), me: user.id };
  return <ExamRoom examId={id} title={exam.title} minutes={exam.duration} monitored={defaultMonitoring(exam) !== "off"} resuming={attempt?.status === "in-progress"} word={exam.kind === "quiz" ? "quiz" : "exam"} built={built} />;
}
