import "server-only";
import { attemptsAllowed, canSeeAnswers, countLeaves, defaultMonitoring, effectiveCloseAt, examPhase, isSignal, riskBand, riskScore, SIGNALS } from "@/lib/exam-core";
import { buildExamReportAnalytics } from "@/lib/exam-report-analytics";
import { questionStats } from "@/lib/exam-stats";
import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { Attempt, AttemptArchive, Batch, MonitorEvent, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AttemptDoc, BatchDoc, ExamDoc, MonitorEventDoc, UserDoc } from "@/lib/types";
import { closeIfDone, findExam, ownsExam, questionsOf, sweepOverdue, withWriting } from "./exams";

/** Null when it doesn't exist or isn't theirs, so a guess at an id learns nothing. */
export async function attemptForPage(id: string, user: ReadyUser) {
  if (!isValidObjectId(id)) return null;
  await connectDb();
  const current = await Attempt.findById(id).lean<AttemptDoc>();
  const attempt = current ?? (await AttemptArchive.findById(id).lean<AttemptDoc>());
  let found = attempt && (await findExam(String(attempt.examId)));
  if (!attempt || !found) return null;
  // The quiet spell can end with nobody submitting, so whoever looks next opens the results.
  if (attempt.status !== "in-progress" && (await closeIfDone(found._id))) found = { ...found, status: "expired" };
  const staff = ownsExam(found, user), mine = String(attempt.studentId) === user.id;
  if (!staff && !mine) return null;
  const exam = await withWriting(found);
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
    questionsOf(exam._id), MonitorEvent.find({ examId: exam._id }).select("attemptId type at durationMs").lean<MonitorEventDoc[]>(),
  ]);
  const names = new Map((await User.find({ _id: { $in: attempts.map((a) => a.studentId) } }).select("name rollNumber").lean<UserDoc[]>()).map((u) => [String(u._id), u]));
  const byAttempt = Map.groupBy(events, (e) => String(e.attemptId));
  const rows = attempts.map((a) => ({
    id: String(a._id), name: names.get(String(a.studentId))?.name ?? "Removed student", score: a.score, total: a.totalMarks, percentage: a.percentage, timeTaken: a.timeTaken, attemptNo: a.attemptNo ?? 1,
    submittedAt: a.submittedAt, toMark: a.answers.filter((x) => x.needsReview).length, reason: a.submitReason ?? "", band: riskBand(riskScore(byAttempt.get(String(a._id)) ?? [])), leaves: countLeaves(byAttempt.get(String(a._id)) ?? []),
  }));
  return { rows, stats: questionStats(attempts, questions) };
}

/** Full enterprise exam analytics + student report card for the Teacher's /exams/[id]/results page. */
export async function examTeacherAnalytics(exam: ExamDoc) {
  await sweepOverdue(exam);
  const [teacherDoc, batchesRaw, questionsRaw, attemptsRaw, eventsRaw] = await Promise.all([
    User.findById(exam.teacherId).select("name email photo").lean<UserDoc>(),
    exam.batches?.length
      ? Batch.find({ _id: { $in: exam.batches } }).select("name students").lean<BatchDoc[]>()
      : Promise.resolve([] as BatchDoc[]),
    questionsOf(exam._id),
    Attempt.find({ examId: exam._id })
      .select(
        "studentId status score totalMarks percentage correctCount wrongCount skippedCount timeTaken attemptNo submittedAt submitReason answers.questionId answers.selectedAnswer answers.submittedCode answers.isCorrect answers.marksEarned answers.needsReview",
      )
      .lean<AttemptDoc[]>(),
    MonitorEvent.find({ examId: exam._id }).select("attemptId type at durationMs detail").lean<MonitorEventDoc[]>(),
  ]);

  const rosterIds = new Set<string>(batchesRaw.flatMap((b) => b.students.map(String)));
  const attemptStudentIds = attemptsRaw.map((a) => String(a.studentId));
  const allStudentIds = [...new Set([...rosterIds, ...attemptStudentIds])];

  const [studentsRaw, studentBatchesRaw] = await Promise.all([
    allStudentIds.length
      ? User.find({ _id: { $in: allStudentIds } }).select("name email rollNumber photo").lean<UserDoc[]>()
      : Promise.resolve([] as UserDoc[]),
    allStudentIds.length
      ? Batch.find({ archivedAt: null, students: { $in: allStudentIds } }).select("name students").lean<BatchDoc[]>()
      : Promise.resolve([] as BatchDoc[]),
  ]);

  const batchesByStudent = new Map<string, { id: string; name: string }[]>();
  for (const b of studentBatchesRaw) {
    for (const s of b.students) {
      const sid = String(s);
      const list = batchesByStudent.get(sid);
      const entry = { id: String(b._id), name: b.name };
      if (list) list.push(entry);
      else batchesByStudent.set(sid, [entry]);
    }
  }

  const studentMeta = studentsRaw.map((u) => {
    const id = String(u._id);
    const stuBatches = batchesByStudent.get(id) ?? [];
    return {
      id,
      name: u.name,
      rollNumber: u.rollNumber ?? "",
      email: u.email ?? "",
      photo: u.photo,
      batchNames: stuBatches.map((b) => b.name),
      primaryBatchId: stuBatches[0]?.id ?? null,
    };
  });

  const monitoringLevel = defaultMonitoring(exam);
  const analytics = buildExamReportAnalytics({
    exam: {
      id: String(exam._id),
      title: exam.title,
      subject: exam.subject?.trim() || "General",
      duration: exam.duration,
      totalMarks: exam.totalMarks ?? 0,
      passingMarks: exam.passingMarks ?? 0,
      examType: exam.examType === "open" ? "open" : "classroom",
      modules: exam.modules ?? [],
      monitoringLevel,
    },
    questions: questionsRaw,
    attempts: attemptsRaw,
    events: eventsRaw,
    students: studentMeta,
    rosterIds,
  });

  const closeMs = effectiveCloseAt(exam);

  return {
    exam: {
      id: String(exam._id),
      title: exam.title,
      subject: exam.subject?.trim() || "General",
      description: exam.description ?? "",
      kind: (exam.kind === "quiz" ? "quiz" : "exam") as "exam" | "quiz",
      examType: (exam.examType === "open" ? "open" : "classroom") as "classroom" | "open",
      phase: examPhase(exam),
      startDate: new Date(exam.startDate).toISOString(),
      closeAt: closeMs ? new Date(closeMs).toISOString() : null,
      duration: exam.duration,
      questionCount: questionsRaw.length || exam.questionCount || 0,
      totalMarks: analytics.summary.totalMaxMarks,
      passingMarks: exam.passingMarks ?? 0,
      negativeMarking: exam.negativeMarking ?? 0,
      monitoringLevel,
      modules: exam.modules ?? [],
      teacherId: String(exam.teacherId),
      teacherName: teacherDoc?.name ?? "Unknown",
      batches: batchesRaw.map((b) => ({ id: String(b._id), name: b.name })),
    },
    summary: analytics.summary,
    distribution: analytics.distribution,
    timeDistribution: analytics.timeDistribution,
    questions: analytics.questions,
    questionsSortedByNeed: analytics.questionsSortedByNeed,
    topicIntelligence: analytics.topicIntelligence,
    insights: analytics.insights,
    supportCases: analytics.supportCases,
    integrity: analytics.integrity,
    students: analytics.students,
    thresholds: analytics.thresholds,
    generatedAt: Date.now(),
  };
}
