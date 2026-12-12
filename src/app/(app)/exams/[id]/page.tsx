import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Check } from "@/components/icons";
import { Cover } from "@/components/cover";
import { LinkButton, Panel } from "@/components/ui";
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
    <div className="mx-auto max-w-3xl">
      <Cover id="brand" className="mb-5 rounded-3xl p-6 sm:p-8"><h1 className="max-w-xl text-[1.75rem] break-words sm:text-[2.25rem]">{exam.title}</h1><p className="mt-1.5 text-lg">{exam.subject}</p>
        <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">{([["Questions", exam.questionCount], ["Minutes", exam.duration], ["Marks", exam.totalMarks], ["To pass", exam.passingMarks]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt>{k}</dt><dd className="num text-3xl font-semibold [font-stretch:112%]">{v}</dd></div>)}</dl></Cover>
      {exam.description && <p className="prose-text mb-6">{exam.description}</p>}
      {!attempt || working || left > 0 ? <Panel className="p-5 sm:p-7"><h2>Before you start</h2><ul className="mt-4 space-y-3">{rules.map((r) => <li key={r} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />{r}</li>)}</ul></Panel> : null}
      <div className="mt-7 flex flex-wrap items-center gap-3">
        {canStart && <LinkButton href={`/exams/${id}/take`}>{working ? "Continue exam" : used ? "Take it again" : "Start exam"}</LinkButton>}
        {attempt && !working && <LinkButton variant="secondary" href={`/attempts/${attempt._id}`}>See your result</LinkButton>}
        <p className="text-muted">{working ? "Your timer is running." : phase === "upcoming" ? `Opens ${fmtDateTime(exam.startDate)}.` : phase === "closed" ? "This exam is closed." : !used ? "" : left === Infinity ? "You can retake this as often as you like." : left > 0 ? `${plural(left, "attempt")} left.` : "You've used all your attempts."}</p>
      </div></div>
  );
}
