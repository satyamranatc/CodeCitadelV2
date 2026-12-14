import "server-only";
import { attemptsAllowed, canSeeAnswers, isSignal, riskBand, riskScore, SIGNALS } from "@/lib/exam-core";
import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { Attempt, AttemptArchive, MonitorEvent, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AttemptDoc, ExamDoc, MonitorEventDoc, QuestionDoc, UserDoc } from "@/lib/types";
import { closeIfDone, findExam, ownsExam, questionsOf, sweepOverdue } from "./exams";

/** Null when it doesn't exist or isn't theirs, so a guess at an id learns nothing. */
export async function attemptForPage(id: string, user: ReadyUser) {
  if (!isValidObjectId(id)) return null;
  await connectDb();
  const current = await Attempt.findById(id).lean<AttemptDoc>();
  const attempt = current ?? (await AttemptArchive.findById(id).lean<AttemptDoc>());
  let exam = attempt && (await findExam(String(attempt.examId)));
  if (!attempt || !exam) return null;
  // The quiet spell can end with nobody submitting, so whoever looks next opens the results.
  if (attempt.status !== "in-progress" && (await closeIfDone(exam._id))) exam = { ...exam, status: "expired" };
  const staff = ownsExam(exam, user), mine = String(attempt.studentId) === user.id;
  if (!staff && !mine) return null;
  const latestNo = current?.attemptNo ?? (await Attempt.findOne({ examId: exam._id, studentId: attempt.studentId }).select("attemptNo").lean<AttemptDoc>())?.attemptNo ?? 1;
  const showKey = staff || canSeeAnswers(exam, attempt.status, latestNo < attemptsAllowed(exam));
  const [questions, student, events, others] = await Promise.all([
    questionsOf(exam._id), User.findById(attempt.studentId).select("name email").lean<UserDoc>(),
    staff ? MonitorEvent.find({ attemptId: id }).sort({ at: 1 }).limit(300).lean<MonitorEventDoc[]>() : [],
    AttemptArchive.find({ examId: exam._id, studentId: attempt.studentId, _id: { $ne: id } }).select("attemptNo percentage").sort({ attemptNo: 1 }).lean<AttemptDoc[]>(),
  ]);
  const byId = new Map(questions.map((q) => [String(q._id), q]));
  const items = attempt.answers.flatMap((a) => { const q = byId.get(String(a.questionId)); return q ? [{ a, q }] : []; });
  return { attempt, exam, staff, archived: !current, latestNo, showKey, items, student, others, risk: riskScore(events), events: events.map((e) => ({ id: String(e._id), label: isSignal(e.type) ? SIGNALS[e.type].label : e.type, at: e.at, durationMs: e.durationMs, detail: e.detail })) };
}

export async function examResults(exam: ExamDoc) {
  await sweepOverdue(exam);
  const [attempts, questions, events] = await Promise.all([
    Attempt.find({ examId: exam._id, status: { $ne: "in-progress" } }).select("-answers.testCaseResults -answers.aiFeedback").sort({ percentage: -1, timeTaken: 1 }).lean<AttemptDoc[]>(),
    questionsOf(exam._id), MonitorEvent.find({ examId: exam._id }).select("attemptId type durationMs").lean<MonitorEventDoc[]>(),
  ]);
  const names = new Map((await User.find({ _id: { $in: attempts.map((a) => a.studentId) } }).select("name rollNumber").lean<UserDoc[]>()).map((u) => [String(u._id), u]));
  const byAttempt = Map.groupBy(events, (e) => String(e.attemptId));
  const marks = new Map<string, { n: number; right: number }>();
  for (const a of attempts) for (const x of a.answers) {
    if (x.needsReview) continue;
    const id = String(x.questionId), m = marks.get(id) ?? { n: 0, right: 0 };
    m.n++; if (x.isCorrect) m.right++;
    marks.set(id, m);
  }
  const rows = attempts.map((a) => ({
    id: String(a._id), name: names.get(String(a.studentId))?.name ?? "Removed student", score: a.score, total: a.totalMarks, percentage: a.percentage, timeTaken: a.timeTaken, attemptNo: a.attemptNo ?? 1,
    submittedAt: a.submittedAt, toMark: a.answers.filter((x) => x.needsReview).length, reason: a.submitReason ?? "", band: riskBand(riskScore(byAttempt.get(String(a._id)) ?? [])),
  }));
  const stats = questions.map((q: QuestionDoc, i) => {
    const m = marks.get(String(q._id));
    return { id: String(q._id), n: i + 1, text: q.question, right: m ? Math.round((m.right / m.n) * 100) : null };
  });
  return { rows, stats };
}
