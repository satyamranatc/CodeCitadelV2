import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LinkButton, PageHeader, Panel } from "@/components/ui";
import { attemptsAllowed, defaultMonitoring, examPhase } from "@/lib/exam-core";
import { fmtDateTime, plural } from "@/lib/format";
import { Attempt } from "@/lib/models";
import { isStaff, requirePageUser } from "@/lib/session";
import type { AttemptDoc } from "@/lib/types";
import { findExam, studentCanOpen } from "@/server/exams";
export const metadata: Metadata = { title: "Exam" };

export default async function Lobby({ params }: PageProps<"/exams/[id]">) {
  const user = await requirePageUser();
  const { id } = await params;
  if (isStaff(user)) redirect(`/exams/${id}/questions`);
  const exam = await findExam(id);
  if (!exam || !(await studentCanOpen(exam, user))) notFound();
  const attempt = await Attempt.findOne({ examId: id, studentId: user.id }).lean<AttemptDoc>();
  const phase = examPhase(exam), used = attempt ? attempt.attemptNo ?? 1 : 0, left = attemptsAllowed(exam) - used, level = defaultMonitoring(exam);
  const working = attempt?.status === "in-progress", canStart = working || (phase === "open" && left > 0);
  const rules = [
    `You have ${exam.duration} minutes. The timer runs on the server and keeps going if you close the page.`,
    "Answers save as you go. If you lose your connection, keep working and they send when you're back.",
    exam.negativeMarking ? `Each wrong answer loses ${exam.negativeMarking} marks. Skipped questions lose nothing.` : "There is no negative marking.",
    ...(level === "off" ? [] : ["Your teacher can see, as it happens, when you leave this tab, leave full screen, copy or paste. Your camera and microphone are not used."]),
    ...(level === "strict" ? ["Copy and paste are blocked, and the questions are hidden outside full screen."] : []),
    ...(level === "strict" && exam.violationLimit ? [`The exam is submitted automatically after ${exam.violationLimit} alerts.`] : []),
  ];
  return (
    <div className="max-w-2xl"><PageHeader title={exam.title} lead={`${exam.subject}, ${plural(exam.questionCount, "question")}, ${plural(exam.totalMarks, "mark")}`} />
      {exam.description && <p className="prose-text mb-6">{exam.description}</p>}
      {!attempt || working || left > 0 ? <Panel className="p-6"><h2>Before you start</h2><ul className="mt-3 list-disc space-y-2 pl-5">{rules.map((r) => <li key={r}>{r}</li>)}</ul></Panel> : null}
      <div className="mt-7 flex flex-wrap items-center gap-3">
        {canStart && <LinkButton href={`/exams/${id}/take`}>{working ? "Continue exam" : used ? "Take it again" : "Start exam"}</LinkButton>}
        {attempt && !working && <LinkButton variant="secondary" href={`/attempts/${attempt._id}`}>See your result</LinkButton>}
        <p className="text-muted">{working ? "Your timer is running." : phase === "upcoming" ? `Opens ${fmtDateTime(exam.startDate)}.` : phase === "closed" ? "This exam is closed." : !used ? "" : left === Infinity ? "You can retake this as often as you like." : left > 0 ? `${plural(left, "attempt")} left.` : "You've used all your attempts."}</p>
      </div></div>
  );
}
