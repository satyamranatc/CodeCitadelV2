import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { ExamFeedback, KeepFresh } from "@/components/feedback";
import { AttemptTeacherPanel } from "@/components/attempt-teacher-panel";
import { ExamNotes } from "@/components/exam-notes";
import { MarkAnswer } from "@/components/exam-forms";
import { QuestionBody } from "@/components/question";
import { Buddy } from "@/components/buddy";
import { Blossom } from "@/components/exam-moments";
import { AnswerRing, Answers, ExamBars, type Kind } from "@/components/exam-report";
import { Badge, Facts, LinkButton, PageHeader, Panel } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { examPhase } from "@/lib/exam-core";
import { fmtDateTime, fmtDuration, fmtTime, plural } from "@/lib/format";
import { isLearnerRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { plain } from "@/lib/types";
import { resultsForStudent } from "@/server/dashboard";
import { closeOverdue, feedbackFor } from "@/server/feedback";
import { gradeLeftover } from "@/server/exams";
import { examNotes } from "@/server/exam-notes";
import { attemptForPage, attemptTeacherContext } from "@/server/results";
export const metadata: Metadata = { title: "Result" };
const REASON: Record<string, string> = { time: "Time ran out, so your saved answers were submitted.", violations: "The alert limit was reached, so your saved answers were submitted. Talk to your teacher if something went wrong.", left: "You left the exam more than 4 times, so it was ended with the answers you had saved. Talk to your teacher if something went wrong.", teacher: "Your teacher submitted it for you." };

export default async function AttemptPage({ params }: PageProps<"/attempts/[id]">) {
  const user = await requirePageUser();
  const { id } = await params;
  await connectDb();
  let [r] = await Promise.all([attemptForPage(id, user), (isLearnerRole(user.role) || user.role === "fellowship") && closeOverdue(user.id)]);
  // It may have been handed in just now because the time had run out.
  if (r?.attempt.status === "in-progress") r = await attemptForPage(id, user);
  if (!r) notFound();
  const { attempt: a, exam, staff, showKey, items } = r, waiting = items.filter((x) => x.a.needsReview).length;
  if (a.status === "in-progress") return <><PageHeader title={exam.title} art={<RoadArt name="target" />} lead={staff ? `${r.student?.name} is still writing.` : "You're still writing this exam."} /><LinkButton href={staff ? `/exams/${exam._id}/monitor` : `/exams/${exam._id}`}>{staff ? "Open monitor" : "Continue exam"}</LinkButton></>;
  if (waiting && !r.archived) after(() => gradeLeftover(a));
  const passed = a.score >= exam.passingMarks, name = r.student?.name.split(" ")[0] ?? user.name.split(" ")[0]!;
  const [feedback, all, notes, teacherCtx] = await Promise.all([
    feedbackFor(r),
    resultsForStudent(String(a.studentId)),
    examNotes(String(exam._id), String(a.studentId)),
    staff ? attemptTeacherContext(String(a.studentId), exam, user) : Promise.resolve(null),
  ]);
  // For the teacher: how each kind of question went on this paper.
  const categoryStats = new Map<string, { label: string; right: number; total: number }>();
  if (staff) {
    const typeName: Record<string, string> = { text: "Multiple choice", code: "Reading code", image: "Picture questions", practical: "Writing code" };
    const diffName: Record<string, string> = { easy: "Easy questions", medium: "Medium questions", hard: "Hard questions" };
    for (const { a: ans, q } of items) {
      if (ans.needsReview) continue;
      for (const [key, label] of [
        [`t:${q.questionType}`, typeName[q.questionType] ?? q.questionType],
        [`d:${q.difficulty || "medium"}`, diffName[q.difficulty || "medium"] ?? "Medium questions"],
      ] as const) {
        const cur = categoryStats.get(key) ?? { label, right: 0, total: 0 };
        cur.total++;
        if (ans.isCorrect) cur.right++;
        categoryStats.set(key, cur);
      }
    }
  }
  const catRows = [...categoryStats.values()]
    .filter((c) => c.total >= 1)
    .map((c) => ({ ...c, pct: Math.round((c.right / c.total) * 100) }));
  const teacherStrengths = catRows.filter((c) => c.pct >= 70).sort((a, b) => b.pct - a.pct).slice(0, 4);
  const teacherWeakAreas = catRows.filter((c) => c.pct < 55).sort((a, b) => a.pct - b.pct).slice(0, 4);
  // What was right stays out of an exam whose answers aren't open, here as in the list below.
  const kinds = items.map(({ a: x, q }): Kind => { const coding = q.questionType === "practical"; return (coding ? !x.submittedCode?.trim() : !x.selectedAnswer) ? "skipped" : x.needsReview ? "marking" : !showKey && !coding ? "given" : x.isCorrect ? "right" : x.marksEarned ? "part" : "wrong"; });
  const before = all.filter((x) => !x.pending && x.exam?.subject === exam.subject && String(x.attempt._id) !== id && +new Date(x.attempt.submittedAt ?? 0) < +new Date(a.submittedAt ?? 0)).slice(0, 5).reverse();
  const last = before.at(-1), up = last ? Math.round(a.percentage) - Math.round(last.attempt.percentage) : 0, mood = a.percentage >= 75 ? "great" : passed ? "good" : "kind";
  const [title, line] = waiting ? ["Almost there", `${plural(waiting, "answer")} still being marked. Your score can still go up.`] : mood === "great" ? [`Wonderful work, ${name}`, "You clearly know this. See what little is left to polish."] : mood === "good" ? [`Well done, ${name}`, "You passed. A few things below will take you further."] : [`Good that you tried, ${name}`, "This one was hard. Start with the first step of your plan, and it gets easier from there."];
  return (
    <>
      <PageHeader title={exam.title} art={<RoadArt name="target" />} lead={staff ? `${r.student?.name}, submitted ${fmtDateTime(a.submittedAt!)}` : `Submitted ${a.submittedAt ? fmtDateTime(a.submittedAt) : ""}`}><LinkButton variant="secondary" href={staff ? `/exams/${exam._id}/results` : `/exams/${exam._id}`}>{staff ? "All results" : "Exam details"}</LinkButton></PageHeader>
      {passed && !waiting && !staff && <Blossom attemptId={id} />}
      <Panel className="mb-6 overflow-hidden">
        {!staff && <div className="flex items-center gap-4 bg-brand-soft px-5 py-5 sm:gap-6 sm:px-7"><Buddy mood={mood} className="size-20 shrink-0 sm:size-24" /><div><h2 className="text-2xl">{title}</h2><p className="mt-1 max-w-[52ch]">{line}</p></div></div>}
        <div className="grid grid-cols-1 gap-x-12 gap-y-7 p-5 sm:p-7 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:items-center">
          <AnswerRing percent={a.percentage} passed={passed && !waiting && !staff} kinds={showKey || staff ? kinds : [...Array<Kind>(a.correctCount).fill("right"), ...Array<Kind>(a.wrongCount).fill("wrong"), ...Array<Kind>(a.skippedCount).fill("skipped")]} />
          <div><div className="mb-5 flex flex-wrap items-center gap-2.5">{waiting ? <Badge tone="warn">{plural(waiting, "answer")} still being marked</Badge> : <Badge tone={passed ? "brand" : "neutral"}>{passed ? "Passed" : "Below pass mark"}</Badge>}{!waiting && up !== 0 && last && <span className={up > 0 ? "font-medium text-brand-strong" : "text-muted"}>{Math.abs(up)} {up > 0 ? "points up from" : "points under"} your last {exam.subject} exam</span>}</div>
            <Facts items={[["Marks", `${a.score} of ${a.totalMarks}`], ["To pass", exam.passingMarks], ["Time taken", fmtDuration(a.timeTaken)]]} /></div>
        </div>
      </Panel>
      {staff && teacherCtx && (
        <AttemptTeacherPanel
          examId={String(exam._id)}
          attemptId={id}
          studentId={String(a.studentId)}
          studentName={r.student?.name ?? "Student"}
          primaryBatch={teacherCtx.primaryBatch}
          durationMin={exam.duration}
          timeTakenSec={a.timeTaken}
          skippedCount={kinds.filter((k) => k === "skipped").length}
          totalQuestions={items.length}
          strengths={teacherStrengths}
          weakAreas={teacherWeakAreas}
          initialNotes={teacherCtx.notes}
        />
      )}
      {before.length > 0 && !waiting && <Panel className="mb-6 p-5 sm:p-7"><h2 className="mb-5">{staff ? "Their" : "Your"} {exam.subject} exams so far</h2><ExamBars rows={[...before.map((x) => ({ id: String(x.attempt._id), title: x.exam!.title, percent: Math.round(x.attempt.percentage), now: false })), { id, title: exam.title, percent: Math.round(a.percentage), now: true }]} /></Panel>}
      {!staff && REASON[a.submitReason ?? ""] && <p className="mb-8 rounded-xl border border-line bg-surface px-5 py-4">{REASON[a.submitReason!]}</p>}
      <ExamNotes notes={notes} />
      <ExamFeedback attemptId={id} view={feedback} staff={staff} />
      {r.others.length > 0 && <p className="mb-8 text-muted">Other attempts: {r.others.map((o, i) => <span key={String(o._id)}>{i > 0 && ", "}<Link className="tap font-medium text-brand-strong underline" href={`/attempts/${o._id}`}>attempt {o.attemptNo}, {Math.round(o.percentage)}%</Link></span>)}</p>}
      {staff && r.events.length > 0 && <Panel className="mb-8 overflow-hidden"><details><summary className="flex items-center gap-3 px-5 py-4"><span className="font-semibold">Activity during the exam</span><Badge tone={r.risk >= 50 ? "danger" : r.risk >= 20 ? "warn" : "neutral"}>Score {r.risk} of 100</Badge></summary><ol className="border-t border-line px-5 py-2">{r.events.map((e) => <li key={e.id} className="grid grid-cols-[5rem_1fr] gap-3 border-t border-line py-2 first:border-0"><span className="num text-muted">{fmtTime(e.at)}</span><span>{e.label}{e.durationMs >= 1000 && `, away ${fmtDuration(Math.round(e.durationMs / 1000))}`}{e.detail && <span className="block font-mono text-sm break-all text-muted">{e.detail}</span>}</span></li>)}</ol></details></Panel>}
      {!showKey && (exam.answerVisibility === "never" || exam.writing || examPhase(exam) !== "closed") && <p className="mb-6 rounded-xl border border-line bg-surface px-5 py-4">{exam.answerVisibility === "never" ? "Your teacher has chosen not to show the correct answers." : "Correct answers open here once everyone who started has submitted, or as soon as your teacher opens them. You can leave this page open."}{exam.answerVisibility !== "never" && <KeepFresh />}</p>}
      <Answers kinds={kinds} theirs={staff}>{items.map(({ a: ans, q }, i) => {
        // Strip the key on the server: hiding it in the browser would still send it.
        const safe = plain({ question: q.question, imageUrl: q.imageUrl, codeSnippet: q.questionType === "practical" ? "" : q.codeSnippet, options: q.options, questionType: q.questionType, testCases: showKey ? q.testCases : q.testCases.filter((t) => t.isSample), correctAnswer: showKey ? q.correctAnswer : undefined });
        const coding = q.questionType === "practical", skipped = coding ? !ans.submittedCode?.trim() : !ans.selectedAnswer;
        return <li key={String(q._id)} id={`q${i + 1}`} data-kind={kinds[i]} className="scroll-mt-20"><Panel className="p-5">
          <div className="mb-3 flex items-center justify-between gap-3"><p className="text-sm text-muted">Question {i + 1}</p>{(showKey || coding || skipped) && <Badge tone={skipped ? "neutral" : ans.needsReview ? "warn" : ans.isCorrect ? "brand" : ans.marksEarned ? "gold" : "danger"}>{skipped ? "Skipped" : ans.needsReview ? "Being marked" : `${ans.marksEarned} of ${q.marks} marks`}</Badge>}</div>
          <QuestionBody q={safe} chosen={ans.selectedAnswer} />
          {coding && ans.submittedCode && <><h3 className="mt-5 mb-2">{staff ? "Submitted code" : "Your code"}</h3><pre className="code-block max-h-96 overflow-y-auto">{ans.submittedCode}</pre></>}
          {ans.aiFeedback && <div className="mt-4"><h3 className="mb-1">Feedback{ans.gradedBy === "ai" && <span className="font-normal text-muted"> (marked by AI{staff ? ", you can change it" : ""})</span>}</h3><p className="prose-text">{ans.aiFeedback}</p></div>}
          {showKey && q.explanation && <div className="mt-4 rounded-xl bg-sunken p-4"><h3 className="mb-1">Why</h3>{coding ? <pre className="code-block">{q.explanation}</pre> : <p className="prose-text ">{q.explanation}</p>}</div>}
          {staff && ans.needsReview && ans.unsure && <p className="mt-4 rounded-xl bg-sunken p-4">The AI wanted to give more marks than its own tests support, so nothing was saved. Please mark this one yourself.</p>}
          {staff && !r.archived && coding && !skipped && <MarkAnswer attemptId={id} questionId={String(q._id)} max={q.marks} marks={ans.marksEarned} feedback={ans.aiFeedback ?? ""} />}
        </Panel></li>;
      })}</Answers>
    </>
  );
}
