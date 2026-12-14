import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { ExamFeedback, KeepFresh } from "@/components/feedback";
import { MarkAnswer } from "@/components/exam-forms";
import { QuestionBody } from "@/components/question";
import { Badge, Facts, LinkButton, PageHeader, Panel, Ring } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { examPhase } from "@/lib/exam-core";
import { fmtDateTime, fmtDuration, fmtTime, plural } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { plain } from "@/lib/types";
import { closeOverdue, feedbackFor } from "@/server/feedback";
import { gradeLeftover } from "@/server/exams";
import { attemptForPage } from "@/server/results";
export const metadata: Metadata = { title: "Result" };
/** Feedback is written after the reply is sent, and needs longer than a page load. */
export const maxDuration = 60;
const REASON: Record<string, string> = { time: "Time ran out, so your saved answers were submitted.", violations: "The alert limit was reached, so your saved answers were submitted. Talk to your teacher if something went wrong.", teacher: "Your teacher submitted it for you." };

export default async function AttemptPage({ params }: PageProps<"/attempts/[id]">) {
  const user = await requirePageUser();
  const { id } = await params;
  await connectDb();
  let [r] = await Promise.all([attemptForPage(id, user), user.role === "student" && closeOverdue(user.id)]);
  // It may have been handed in just now because the time had run out.
  if (r?.attempt.status === "in-progress") r = await attemptForPage(id, user);
  if (!r) notFound();
  const { attempt: a, exam, staff, showKey, items } = r, waiting = items.filter((x) => x.a.needsReview).length;
  if (a.status === "in-progress") return <><PageHeader title={exam.title} lead={staff ? `${r.student?.name} is still writing.` : "You're still writing this exam."} /><LinkButton href={staff ? `/exams/${exam._id}/monitor` : `/exams/${exam._id}`}>{staff ? "Open monitor" : "Continue exam"}</LinkButton></>;
  if (waiting && !r.archived) after(() => gradeLeftover(a));
  const passed = a.score >= exam.passingMarks, feedback = await feedbackFor(r);
  return (
    <>
      <PageHeader title={exam.title} lead={staff ? `${r.student?.name}, submitted ${fmtDateTime(a.submittedAt!)}` : `Submitted ${a.submittedAt ? fmtDateTime(a.submittedAt) : ""}`}><LinkButton variant="secondary" href={staff ? `/exams/${exam._id}/results` : `/exams/${exam._id}`}>{staff ? "All results" : "Exam details"}</LinkButton></PageHeader>
      <Panel className="mb-8 flex flex-wrap items-center gap-x-12 gap-y-6 p-5 sm:p-7">
        <div className="flex items-center gap-5"><Ring value={a.percentage} className="size-32 text-3xl" /><div><p className="num mb-2 text-lg font-medium">{a.score} out of {a.totalMarks} marks</p>{waiting ? <Badge tone="warn">{plural(waiting, "answer")} still being marked</Badge> : <Badge tone={passed ? "brand" : "neutral"}>{passed ? "Passed" : "Below pass mark"}</Badge>}</div></div>
        <Facts items={[["Correct", a.correctCount], ["Wrong", a.wrongCount], ["Skipped", a.skippedCount], ["Time taken", fmtDuration(a.timeTaken)]]} />
      </Panel>
      {!staff && REASON[a.submitReason ?? ""] && <p className="mb-8 rounded-xl border border-line bg-surface px-5 py-4">{REASON[a.submitReason!]}</p>}
      <ExamFeedback attemptId={id} view={feedback} staff={staff} />
      {r.others.length > 0 && <p className="mb-8 text-muted">Other attempts: {r.others.map((o, i) => <span key={String(o._id)}>{i > 0 && ", "}<Link className="font-medium text-brand-strong underline" href={`/attempts/${o._id}`}>attempt {o.attemptNo}, {Math.round(o.percentage)}%</Link></span>)}</p>}
      {staff && r.events.length > 0 && <Panel className="mb-8 overflow-hidden"><details><summary className="flex items-center gap-3 px-5 py-4"><span className="font-semibold">Activity during the exam</span><Badge tone={r.risk >= 50 ? "danger" : r.risk >= 20 ? "warn" : "neutral"}>Score {r.risk} of 100</Badge></summary><ol className="border-t border-line px-5 py-2">{r.events.map((e) => <li key={e.id} className="grid grid-cols-[5rem_1fr] gap-3 border-t border-line py-2 first:border-0"><span className="num text-muted">{fmtTime(e.at)}</span><span>{e.label}{e.durationMs >= 1000 && `, away ${fmtDuration(Math.round(e.durationMs / 1000))}`}{e.detail && <span className="block font-mono text-sm break-all text-muted">{e.detail}</span>}</span></li>)}</ol></details></Panel>}
      {!showKey && (exam.answerVisibility === "never" || examPhase(exam) !== "closed") && <p className="mb-6 rounded-xl border border-line bg-surface px-5 py-4">{exam.answerVisibility === "never" ? "Your teacher has chosen not to show the correct answers." : "Correct answers open here once everyone who started has submitted, or as soon as your teacher opens them. You can leave this page open."}{exam.answerVisibility !== "never" && <KeepFresh />}</p>}
      <ol className="space-y-4">{items.map(({ a: ans, q }, i) => {
        // Strip the key on the server: hiding it in the browser would still send it.
        const safe = plain({ question: q.question, imageUrl: q.imageUrl, codeSnippet: q.questionType === "practical" ? "" : q.codeSnippet, options: q.options, questionType: q.questionType, testCases: showKey ? q.testCases : q.testCases.filter((t) => t.isSample), correctAnswer: showKey ? q.correctAnswer : undefined });
        const coding = q.questionType === "practical", skipped = coding ? !ans.submittedCode?.trim() : !ans.selectedAnswer;
        return <li key={String(q._id)} id={`q${i + 1}`} className="scroll-mt-20"><Panel className="p-5">
          <div className="mb-3 flex items-center justify-between gap-3"><p className="text-sm text-muted">Question {i + 1}</p>{(showKey || coding || skipped) && <Badge tone={skipped ? "neutral" : ans.needsReview ? "warn" : ans.isCorrect ? "brand" : ans.marksEarned ? "gold" : "danger"}>{skipped ? "Skipped" : ans.needsReview ? "Being marked" : `${ans.marksEarned} of ${q.marks} marks`}</Badge>}</div>
          <QuestionBody q={safe} chosen={ans.selectedAnswer} />
          {coding && ans.submittedCode && <><h3 className="mt-5 mb-2">{staff ? "Submitted code" : "Your code"}</h3><pre className="code-block max-h-96 overflow-y-auto">{ans.submittedCode}</pre></>}
          {ans.aiFeedback && <div className="mt-4"><h3 className="mb-1">Feedback{ans.gradedBy === "ai" && <span className="font-normal text-muted"> (marked by AI{staff ? ", you can change it" : ""})</span>}</h3><p className="prose-text">{ans.aiFeedback}</p></div>}
          {showKey && q.explanation && <div className="mt-4"><h3 className="mb-1">Explanation</h3>{coding ? <pre className="code-block">{q.explanation}</pre> : <p className="prose-text text-muted">{q.explanation}</p>}</div>}
          {staff && !r.archived && coding && !skipped && <MarkAnswer attemptId={id} questionId={String(q._id)} max={q.marks} marks={ans.marksEarned} feedback={ans.aiFeedback ?? ""} />}
        </Panel></li>;
      })}</ol>
    </>
  );
}
