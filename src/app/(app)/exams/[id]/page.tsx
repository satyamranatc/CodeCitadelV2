import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Check } from "@/components/icons";
import { Cover } from "@/components/cover";
import { ExamNotes } from "@/components/exam-notes";
import { ShareExamButton } from "@/components/share-exam";
import { cx, LinkButton, Panel } from "@/components/ui";
import { attemptsAllowed, defaultMonitoring, examPhase, MAX_LEAVES } from "@/lib/exam-core";
import { fmtDateTime, plural } from "@/lib/format";
import { Attempt } from "@/lib/models";
import { isStaff, requirePageUser } from "@/lib/session";
import type { AttemptDoc } from "@/lib/types";
import { examNotes } from "@/server/exam-notes";
import { findExam, studentCanOpen } from "@/server/exams";
export const metadata: Metadata = { title: "Exam" };

export default async function Lobby({ params }: PageProps<"/exams/[id]">) {
  const user = await requirePageUser();
  const { id } = await params;
  if (isStaff(user)) redirect(`/exams/${id}/questions`);
  const exam = await findExam(id);
  if (!exam || !(await studentCanOpen(exam, user))) notFound();
  const [attempt, notes] = await Promise.all([Attempt.findOne({ examId: id, studentId: user.id }).lean<AttemptDoc>(), examNotes(id, user.id)]);
  const phase = examPhase(exam), used = attempt ? attempt.attemptNo ?? 1 : 0, left = attemptsAllowed(exam) - used, level = defaultMonitoring(exam);
  const working = attempt?.status === "in-progress", canStart = working || (phase === "open" && left > 0);
  const word = exam.kind === "quiz" ? "quiz" : "exam";
  const rules = [
    `You have ${exam.duration} minutes. The timer runs on the server and keeps going if you close the page.`,
    "Answers save as you go. If you lose your connection, keep working and they send when you're back.",
    exam.negativeMarking ? `Each wrong answer loses ${exam.negativeMarking} marks. Skipped questions lose nothing.` : "There is no negative marking.",
    ...(level === "off" ? [] : ["Your teacher can see, as it happens, when you leave this tab, leave full screen, copy or paste. Your camera and microphone are not used.", `Stay in the ${word} until you submit. You get a warning each time you leave, and leaving more than ${MAX_LEAVES} times ends it.`]),
    ...(level === "strict" ? ["Copy and paste are blocked, and the questions are hidden outside full screen."] : []),
    ...(level === "strict" && exam.violationLimit ? [`The exam is submitted automatically after ${exam.violationLimit} alerts.`] : []),
  ];
  return (
    <div className="mx-auto max-w-3xl">
      <Cover id="brand" className="mb-5 px-4 py-5 max-sm:-mx-4 max-sm:-mt-6 sm:rounded-3xl sm:p-8"><ShareExamButton examId={id} title={exam.title} variant="cover" className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5" /><h1 className="max-w-xl pr-12 text-2xl break-words sm:text-[2.25rem]">{exam.title}</h1><p className="mt-1 sm:mt-1.5 sm:text-lg">{exam.subject}</p>
        <dl className="mt-5 grid grid-cols-4 gap-2 sm:mt-8 sm:flex sm:flex-wrap sm:gap-x-10 sm:gap-y-4">{([["Questions", exam.questionCount], ["Minutes", exam.duration], ["Marks", exam.totalMarks], ["To pass", exam.passingMarks]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="max-sm:text-sm">{k}</dt><dd className="num text-2xl sm:text-3xl font-semibold [font-stretch:112%]">{v}</dd></div>)}</dl></Cover>
      {exam.description && <p className="prose-text mb-6">{exam.description}</p>}
      <ExamNotes notes={notes} />
      {!attempt || working || left > 0 ? <Panel className="p-5 sm:p-7"><h2>Before you start</h2><ul className="mt-4 space-y-3">{rules.map((r) => <li key={r} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />{r}</li>)}</ul></Panel> : null}
      {/* On a phone it stays above the menu, so starting never needs a scroll. */}
      <div className={cx("mt-5 flex flex-wrap items-center gap-3 sm:mt-7", "max-sm:sticky max-sm:bottom-[calc(3.8rem+env(safe-area-inset-bottom))] max-sm:z-10 max-sm:-mx-4 max-sm:bg-linear-to-t max-sm:from-(--bg) max-sm:from-70% max-sm:px-4 max-sm:pt-5 max-sm:pb-3 max-sm:[&>a]:min-h-12 max-sm:[&>a]:flex-1 max-sm:[&>p]:w-full max-sm:[&>p]:text-center max-sm:[&>p]:text-sm max-sm:[&>p:empty]:hidden")}>
        {canStart && <LinkButton href={`/exams/${id}/take`}>{working ? `Continue ${word}` : used ? "Take it again" : `Start ${word}`}</LinkButton>}
        {attempt && !working && <LinkButton variant="secondary" href={`/attempts/${attempt._id}`}>See your result</LinkButton>}
        <p className="text-muted">{working ? "Your timer is running." : phase === "upcoming" ? `Opens ${fmtDateTime(exam.startDate)}.` : phase === "closed" ? "This exam is closed." : !used ? "" : left === Infinity ? "You can retake this as often as you like." : left > 0 ? `${plural(left, "attempt")} left.` : "You've used all your attempts."}</p>
      </div></div>
  );
}
