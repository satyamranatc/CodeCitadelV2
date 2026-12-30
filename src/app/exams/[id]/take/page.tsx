import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ExamRoom } from "@/components/exam-room";
import { defaultMonitoring } from "@/lib/exam-core";
import { Attempt } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { AttemptDoc } from "@/lib/types";
import { isLearnerRole } from "@/lib/rbac";
import { findExam, studentCanOpen } from "@/server/exams";
export const metadata: Metadata = { title: "Exam" };

export default async function Take({ params }: PageProps<"/exams/[id]/take">) {
  const user = await requirePageUser();
  const { id } = await params;
  if (!isLearnerRole(user.role) && user.role !== "fellowship") redirect(`/exams/${id}`);
  const exam = await findExam(id);
  if (!exam || !(await studentCanOpen(exam, user))) notFound();
  const attempt = await Attempt.findOne({ examId: id, studentId: user.id }).select("status").lean<AttemptDoc>();
  return <ExamRoom examId={id} title={exam.title} minutes={exam.duration} monitored={defaultMonitoring(exam) !== "off"} resuming={attempt?.status === "in-progress"} word={exam.kind === "quiz" ? "quiz" : "exam"} />;
}
