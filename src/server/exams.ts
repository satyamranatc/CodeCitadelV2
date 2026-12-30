import "server-only";
import { isValidObjectId, Types } from "mongoose";
import { UserError } from "@/lib/action";
import { aiConfigured, gradeCode } from "@/lib/ai";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import {
  allDone, attemptsAllowed, countLeaves, countsAsViolation, deadlineOf, defaultMonitoring, effectiveCloseAt, examPhase, gradeAnswers, isLeaving, isOverdue, isSignal,
  MAX_LEAVES, seededShuffle, tally,
} from "@/lib/exam-core";
import { Attempt, AttemptArchive, Batch, Exam, MonitorEvent, Question } from "@/lib/models";
import { can } from "@/lib/rbac";
import { dayLimit, QUIZ_MARKS_A_DAY, rateLimit } from "@/lib/rate-limit";
import { mailResult } from "./email-notify";
import { push } from "./push";
import type { ReadyUser } from "@/lib/session";
import type { AnswerDoc, AnyId, AttemptDoc, BatchDoc, ExamDoc, QuestionDoc } from "@/lib/types";

export async function findExam(id: string) {
  if (!isValidObjectId(id)) return null;
  await connectDb();
  return Exam.findById(id).lean<ExamDoc>();
}
export const ownsExam = (exam: ExamDoc, user: ReadyUser) => user.role === "admin" || (can(user, "exams:manage") && String(exam.teacherId) === user.id);

export async function examForStaff(id: string, user: ReadyUser) {
  const exam = await findExam(id);
  if (!exam || !ownsExam(exam, user)) throw new UserError("You don't have access to that exam.");
  return exam;
}
export async function studentCanOpen(exam: ExamDoc, user: ReadyUser) {
  if (exam.status === "draft") return false;
  // Self-practice levels and "open" exams are accessible to anyone on CodeCitadel,
  // even if they don't follow the teacher or belong to any of the teacher's classrooms.
  if (exam.selfPractice || exam.examType === "open") return true;
  return Boolean(await Batch.exists({ _id: { $in: exam.batches }, students: user.id }));
}
export const questionsOf = (examId: AnyId) => Question.find({ examId }).sort({ createdAt: 1, _id: 1 }).lean<QuestionDoc[]>();

/** For the moments a whole class hits at once. Up to 5 seconds old, so editing screens must not use these. */
const recentQuestions = (examId: AnyId) => cached(`questions:${examId}`, 5000, () => questionsOf(examId).exec());
const recentExam = (examId: AnyId) => cached(`exam:${examId}`, 5000, () => findExam(String(examId)));

export async function refreshExamTotals(examId: AnyId) {
  const [qs, exam] = await Promise.all([questionsOf(examId), Exam.findById(examId).select("passingPercent").lean<Pick<ExamDoc, "passingPercent">>()]), total = qs.reduce((s, q) => s + q.marks, 0);
  const coding = qs.filter((q) => q.questionType === "practical").length;
  await Exam.updateOne({ _id: examId }, {
    questionCount: qs.length, totalMarks: total,
    // The pass mark is chosen before there are any questions, so it is worked out again as the paper grows.
    ...(typeof exam?.passingPercent === "number" && { passingMarks: Math.round((total * exam.passingPercent) / 100) }),
    examFormat: coding === 0 ? "mcq" : coding === qs.length ? "practical" : "mixed",
  });
}

/** Everything the exam screen needs, with the answer key and hidden test cases left out. */
function paper(exam: ExamDoc, attempt: AttemptDoc, questions: QuestionDoc[], leaves = 0) {
  const byId = new Map(questions.map((q) => [String(q._id), q]));
  return {
    attemptId: String(attempt._id), title: exam.title, subject: exam.subject, language: exam.programmingLanguage || "python",
    monitoring: defaultMonitoring(exam), violationLimit: exam.violationLimit ?? 0, violations: attempt.violations, leaves,
    deadline: deadlineOf(attempt, exam.duration), serverNow: Date.now(),
    questions: attempt.answers.flatMap((a) => {
      const q = byId.get(String(a.questionId));
      if (!q) return [];
      return [{
        id: String(q._id), text: q.question, practical: q.questionType === "practical", imageUrl: q.imageUrl,
        code: q.codeSnippet, marks: q.marks,
        options: exam.shuffleOptions ? seededShuffle(q.options, `${attempt._id}${q._id}`) : q.options,
        samples: q.testCases.filter((t) => t.isSample).map(({ input, output }) => ({ input, output })),
        hidden: q.testCases.filter((t) => !t.isSample).length,
        selected: a.selectedAnswer, answerCode: a.submittedCode, marked: a.markedForReview,
      }];
    }),
  };
}
export type Paper = ReturnType<typeof paper>;

/** Starts, resumes or retakes. The timer always runs from the server's clock. */
export async function openAttempt(examId: string, user: ReadyUser, deviceId: string): Promise<Paper> {
  const exam = await findExam(examId);
  if (!exam || !(await studentCanOpen(exam, user))) throw new UserError("That exam isn't available to you.");
  const questions = await recentQuestions(exam._id);
  if (!questions.length) throw new UserError("This exam has no questions yet. Tell your teacher.");

  const current = await Attempt.findOne({ studentId: user.id, examId }).lean<AttemptDoc>();
  if (current?.status === "in-progress") {
    if (isOverdue(deadlineOf(current, exam.duration))) {
      await finalize(String(current._id), "time");
      throw new UserError("Time ran out on this attempt, so it was submitted with your saved answers.");
    }
    if (current.deviceId && current.deviceId !== deviceId) await recordSignals(current, [{ type: "second_device", agoMs: 0, durationMs: 0, detail: "" }]);
    await Attempt.updateOne({ _id: current._id }, { deviceId, lastSeenAt: new Date() });
    return paper(exam, current, questions, await leavesOf(current._id));
  }

  const phase = examPhase(exam);
  if (phase === "upcoming") throw new UserError("This exam hasn't opened yet.");
  if (phase !== "open") throw new UserError("This exam is closed.");

  // Earlier tries count from the archive too, and are read after the live one. While another tab is making room, the live one is
  // gone for a moment, and counting from it alone would start again at 1.
  const before = await AttemptArchive.findOne({ studentId: user.id, examId }).sort({ attemptNo: -1 }).select("attemptNo").lean<AttemptDoc>();
  const attemptNo = Math.max(...[current, before].map((a) => (a ? a.attemptNo ?? 1 : 0))) + 1;
  if (attemptNo > attemptsAllowed(exam)) throw new UserError("You've used all your attempts for this exam.");
  if (current) {
    // Keep the earlier result before making room: the live collection holds one attempt per student.
    await AttemptArchive.replaceOne({ _id: current._id }, current, { upsert: true });
    await Attempt.deleteOne({ _id: current._id, status: { $ne: "in-progress" } });
  }
  const ordered = exam.shuffleQuestions ? seededShuffle(questions, crypto.randomUUID()) : questions;
  try {
    const created = await Attempt.create({
      studentId: user.id, examId, attemptNo, deviceId, lastSeenAt: new Date(), startedAt: new Date(),
      totalMarks: questions.reduce((s, q) => s + q.marks, 0), skippedCount: questions.length,
      answers: ordered.map((q) => ({ questionId: q._id })),
    });
    return paper(exam, created.toObject() as AttemptDoc, questions);
  } catch (err) {
    if ((err as { code?: number }).code === 11000) throw new UserError("This exam was just started in another tab. Continue there, or reload.");
    throw err;
  }
}

/** How many times a student has left this attempt. */
const leavesOf = async (attemptId: AnyId) => countLeaves(await MonitorEvent.find({ attemptId, type: { $in: ["tab_hidden", "window_blur", "fullscreen_exit"] } }).select("type at").lean<{ type: string; at: Date }[]>());

const MAX_EVENTS = 1500;
export interface SignalIn { type: string; agoMs: number; durationMs: number; detail: string }
export interface AnswerIn { questionId: string; selected?: string | null; code?: string; marked?: boolean }

/** Stores what happened and returns how many count as alerts. The caller adds them to the attempt. */
async function recordSignals(attempt: Pick<AttemptDoc, "_id" | "examId" | "studentId">, signals: SignalIn[]) {
  const valid = signals.filter((s) => isSignal(s.type));
  if (!valid.length) return 0;
  // Far more than any real exam produces. Past it, a script is writing, and the database is small.
  if (await MonitorEvent.countDocuments({ attemptId: attempt._id }, { limit: MAX_EVENTS }) >= MAX_EVENTS) return 0;
  const now = Date.now();
  await MonitorEvent.insertMany(valid.map((s) => ({
    attemptId: attempt._id, examId: attempt.examId, studentId: attempt.studentId, type: s.type,
    at: new Date(now - s.agoMs), durationMs: s.durationMs, detail: s.detail,
  })));
  return valid.filter((s) => isSignal(s.type) && countsAsViolation(s.type)).length;
}

/** All changed answers in one update, however many there are. */
function answersUpdate(answers: AnswerIn[]) {
  const set: Record<string, unknown> = {}, arrayFilters: Record<string, unknown>[] = [];
  for (const a of new Map(answers.map((x) => [x.questionId, x])).values()) {
    const name = `a${arrayFilters.length}`, at = `answers.$[${name}]`;
    if (a.selected === undefined && a.code === undefined && a.marked === undefined) continue;
    if (a.selected !== undefined) set[`${at}.selectedAnswer`] = a.selected;
    if (a.code !== undefined) set[`${at}.submittedCode`] = a.code;
    if (a.marked !== undefined) set[`${at}.markedForReview`] = a.marked;
    arrayFilters.push({ [`${name}.questionId`]: new Types.ObjectId(a.questionId) });
  }
  return { set, arrayFilters };
}

/** One call carries autosave, activity signals and the heartbeat: one small read and one write. */
export async function pulse(attemptId: string, user: ReadyUser, input: { deviceId: string; answers: AnswerIn[]; signals: SignalIn[]; current: number }) {
  const attempt = await Attempt.findOne({ _id: attemptId, studentId: user.id }).select("-answers").lean<AttemptDoc>();
  if (!attempt) throw new UserError("Attempt not found.");
  if (attempt.status !== "in-progress") return { state: "submitted" as const, reason: attempt.submitReason ?? "" };
  if (attempt.deviceId && attempt.deviceId !== input.deviceId) return { state: "moved" as const };

  const exam = await recentExam(attempt.examId);
  if (!exam) throw new UserError("This exam was removed.");
  const deadline = deadlineOf(attempt, exam.duration);
  if (isOverdue(deadline)) {
    await finalize(attemptId, "time");
    return { state: "submitted" as const, reason: "time" };
  }
  const added = defaultMonitoring(exam) !== "off" ? await recordSignals(attempt, input.signals) : 0;
  const { set, arrayFilters } = answersUpdate(input.answers);
  await Attempt.updateOne(
    { _id: attempt._id, status: "in-progress" },
    { $set: { ...set, lastSeenAt: new Date(), currentQuestion: input.current }, ...(added && { $inc: { violations: added } }) },
    arrayFilters.length ? { arrayFilters } : {},
  );

  const violations = attempt.violations + added;
  // Only counted when someone has just left, so an ordinary save stays one read and one write.
  const leaves = added && input.signals.some((s) => isLeaving(s.type)) ? await leavesOf(attempt._id) : undefined;
  if (leaves !== undefined && leaves > MAX_LEAVES) {
    await finalize(attemptId, "left");
    return { state: "submitted" as const, reason: "left" };
  }
  if (defaultMonitoring(exam) === "strict" && exam.violationLimit && violations >= exam.violationLimit) {
    await finalize(attemptId, "violations");
    return { state: "submitted" as const, reason: "violations" };
  }
  return {
    state: "ok" as const, deadline, serverNow: Date.now(), violations, ...(leaves !== undefined && { leaves }),
    notices: (attempt.notices ?? []).map((n) => ({ id: String(n._id), text: n.text })),
  };
}

/**
 * Ends an attempt exactly once. The write only lands if nothing changed since the answers were
 * read, so an autosave arriving at the same moment is included rather than lost.
 */
export async function finalize(attemptId: string, reason: "student" | "time" | "violations" | "left" | "teacher") {
  for (let i = 0; i < 5; i++) {
    const attempt = await Attempt.findById(attemptId).lean<AttemptDoc & { updatedAt: Date }>();
    if (!attempt || attempt.status !== "in-progress") return false;
    const [exam, questions] = await Promise.all([recentExam(attempt.examId), recentQuestions(attempt.examId)]);
    const answers = gradeAnswers(attempt.answers, questions);
    const { pending: _pending, ...totals } = tally(answers, questions, exam?.negativeMarking);
    const end = reason === "time" && exam ? Math.min(Date.now(), deadlineOf(attempt, exam.duration)) : Date.now();
    const done = await Attempt.updateOne({ _id: attempt._id, status: "in-progress", updatedAt: attempt.updatedAt }, {
      answers, ...totals, submitReason: reason, submittedAt: new Date(end),
      status: reason === "student" ? "submitted" : "auto-submitted",
      timeTaken: Math.round((end - +new Date(attempt.startedAt)) / 1000),
    });
    if (done.modifiedCount) { await closeIfDone(attempt.examId); return true; }
  }
  throw new UserError("Your answers are still saving. Try submitting again.");
}

/** The exam with whether a classmate is still inside their own time, which can last past the closing time. Only asked when the answers depend on it. */
export async function withWriting(exam: ExamDoc): Promise<ExamDoc & { writing: boolean }> {
  if (exam.answerVisibility !== "after-close" || exam.answersOpen || examPhase(exam) !== "closed") return { ...exam, writing: false };
  const open = await Attempt.find({ examId: exam._id, status: "in-progress" }).select("startedAt extraMinutes").lean<AttemptDoc[]>();
  return { ...exam, writing: open.some((a) => !isOverdue(deadlineOf(a, exam.duration))) };
}
/** Results open by themselves once everyone who started has submitted. A teacher can open them sooner by closing the exam. */
export async function closeIfDone(examId: AnyId) {
  const exam = await findExam(String(examId));
  if (!exam || exam.answerVisibility !== "after-close" || exam.examType === "open" || attemptsAllowed(exam) !== 1 || examPhase(exam) !== "open") return false;
  const [tries, classes] = await Promise.all([Attempt.find({ examId }).select("studentId status startedAt extraMinutes").lean<AttemptDoc[]>(), Batch.find({ _id: { $in: exam.batches } }).select("students").lean<BatchDoc[]>()]);
  const roster = new Set(classes.flatMap((c) => c.students.map(String))), own = tries.filter((a) => roster.has(String(a.studentId)));
  // Someone whose time is up isn't writing any more, even if their browser never came back.
  const writing = tries.filter((a) => a.status === "in-progress" && !isOverdue(deadlineOf(a, exam.duration))).length;
  if (!allDone({ started: own.map((a) => a.startedAt), writing, roster: roster.size, minutes: exam.duration, endDate: exam.endDate })) return false;
  return Boolean((await Exam.updateOne({ _id: examId, status: "published" }, { status: "expired" })).modifiedCount);
}

export async function submit(attemptId: string, user: ReadyUser, input: { deviceId: string; answers: AnswerIn[]; signals: SignalIn[]; current: number }) {
  const result = await pulse(attemptId, user, input);
  if (result.state === "moved") throw new UserError("This exam is open on another device. Submit it from there.");
  if (result.state === "ok") await finalize(attemptId, Date.now() >= result.deadline - 1000 ? "time" : "student");
}

export async function recompute(attemptId: AnyId) {
  const attempt = await Attempt.findById(attemptId).lean<AttemptDoc>();
  if (!attempt) return;
  const [exam, questions] = await Promise.all([findExam(String(attempt.examId)), questionsOf(attempt.examId)]);
  const { pending: _pending, ...totals } = tally(attempt.answers, questions, exam?.negativeMarking);
  await Attempt.updateOne({ _id: attempt._id }, totals);
}

/** Runs after the response is sent. Anything the AI can't grade simply stays in the teacher's queue. */
export async function gradePendingCode(attemptId: string) {
  if (!aiConfigured()) return;
  const attempt = await Attempt.findOne({ _id: attemptId, status: { $ne: "in-progress" }, "answers.needsReview": true }).lean<AttemptDoc>();
  if (!attempt) return; // nothing but multiple choice, or still open
  const exam = await findExam(String(attempt.examId));
  const byId = new Map((await questionsOf(attempt.examId)).map((q) => [String(q._id), q]));
  // Without a limit on tries, one student could use up the AI that marks for everybody. What is over the limit waits, and is marked the next day when the result is opened, or by a teacher.
  const written = attempt.answers.filter((a) => a.needsReview && !a.unsure && a.submittedCode?.trim()).length;
  if (exam && written && attemptsAllowed(exam) === Infinity && !(await dayLimit("quiz-mark", String(attempt.studentId), QUIZ_MARKS_A_DAY, "", Math.min(written, QUIZ_MARKS_A_DAY)).then(() => true, () => false))) return;
  await Promise.all(attempt.answers.filter((a) => a.needsReview && !a.unsure).map(async (a: AnswerDoc) => {
    const q = byId.get(String(a.questionId));
    if (!q) return;
    try {
      const g = await gradeCode({ question: q.question, language: exam?.programmingLanguage || "python", code: a.submittedCode ?? "", testCases: q.testCases, maxMarks: q.marks });
      // The marks say one thing and the tests another, so a teacher decides. In a practice quiz nobody waits for a teacher, and the tests count.
      if (!g.fits && !exam?.selfPractice) return void (await Attempt.updateOne({ _id: attempt._id, answers: { $elemMatch: { questionId: a.questionId, needsReview: true } } }, { $set: { "answers.$.testCaseResults": g.testResults, "answers.$.unsure": true } }));
      if (!g.fits) Object.assign(g, g.byTests);
      await Attempt.updateOne(
        { _id: attempt._id, answers: { $elemMatch: { questionId: a.questionId, needsReview: true } } },
        { $set: { "answers.$.marksEarned": g.marksEarned, "answers.$.isCorrect": g.isCorrect, "answers.$.aiFeedback": g.feedback, "answers.$.testCaseResults": g.testResults, "answers.$.needsReview": false, "answers.$.gradedBy": "ai" } },
      );
    } catch (err) {
      console.warn("[grading] left for teacher:", err instanceof Error ? err.message : err);
    }
  }));
  await recompute(attempt._id);
  await resultReady(attemptId);
}
/** Tells the student once nothing is waiting to be marked. Called only by what marks the waiting answers, so a result that was there at once says nothing. */
export async function resultReady(attemptId: string) {
  const a = await Attempt.findOne({ _id: attemptId, "answers.needsReview": { $ne: true } }).select("studentId examId").lean<AttemptDoc>(), e = a && await findExam(String(a.examId));
  if (!a || !e) return;
  push([a.studentId], { title: "Your result is ready", body: e.title, href: `/attempts/${attemptId}`, channel: "reminders", tag: `result:${attemptId}` });
  mailResult(a.studentId, attemptId, e.title);
}

/** A whole class hands in at once, and the AI can be too busy for some of them. Opening the result tries those again, at most once a minute. */
export async function gradeLeftover(attempt: Pick<AttemptDoc, "_id" | "submittedAt">) {
  if (!aiConfigured() || Date.now() - +new Date(attempt.submittedAt ?? 0) < 45_000) return;
  if (await rateLimit("mark", String(attempt._id), 1, 60).then(() => true, () => false)) await gradePendingCode(String(attempt._id));
}

/** Closes attempts whose browser went away before time ran out. Called when results are viewed. */
export async function sweepOverdue(exam: ExamDoc) {
  const open = await Attempt.find({ examId: exam._id, status: "in-progress" }).select("startedAt extraMinutes").lean<AttemptDoc[]>();
  const late = open.filter((a) => isOverdue(deadlineOf(a, exam.duration)));
  await Promise.all(late.map((a) => finalize(String(a._id), "time")));
  return late.map((a) => String(a._id));
}

/**
 * Closes exams and quizzes whose time is over, and hands in whatever was left open in them. It only ever closes: questions,
 * attempts and results stay until a teacher deletes the exam by hand.
 */
export async function closeFinishedExams(now = Date.now()) {
  await connectDb();
  const exams = await Exam.find({ status: "published", selfPractice: { $ne: true } }).select("status startDate endDate duration selfPractice").lean<ExamDoc[]>();
  const over = exams.flatMap((exam) => { const at = effectiveCloseAt(exam); return at !== null && now >= at ? [{ exam, at }] : []; });
  // One after another, so a long list never crowds the database out for people using the site.
  for (const { exam, at } of over) {
    await Exam.updateOne({ _id: exam._id, status: "published" }, { status: "expired", ...(!exam.endDate && { endDate: new Date(at) }) });
    await sweepOverdue(exam);
  }
  return { closed: over.length };
}

const CLOSE_EVERY_MS = 10 * 60_000;
let lastClosed = 0;
/** For after a page is sent, at most every 10 minutes on each server. Nobody waits for it: pages work out for themselves what is closed. */
export async function maybeCloseExams(now = Date.now()) {
  if (now - lastClosed < CLOSE_EVERY_MS) return;
  lastClosed = now;
  await closeFinishedExams(now).catch((err) => { lastClosed = 0; console.warn("[exams]", err instanceof Error ? err.message : err); });
}
