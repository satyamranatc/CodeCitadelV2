import "server-only";
import { attemptsAllowed, canSeeAnswers, countLeaves, defaultMonitoring, effectiveCloseAt, examPhase, isSignal, riskBand, riskScore, SIGNALS } from "@/lib/exam-core";
import { buildExamReportAnalytics, selectCanonicalAttempts } from "@/lib/exam-report-analytics";
import { questionStats } from "@/lib/exam-stats";
import {
  buildTeacherExamIntelligence,
  type HistoricalExamPoint,
  type QuestionStudentList,
  type StudentHistoricalTrend,
} from "@/lib/teacher-exam-intelligence";
import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { AcademicIntervention, Attempt, AttemptArchive, Batch, Exam, MonitorEvent, Question, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AcademicInterventionDoc, AttemptDoc, BatchDoc, ExamDoc, MonitorEventDoc, QuestionDoc, UserDoc } from "@/lib/types";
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

  // Build per-question student lists (missed, skipped, pending) from already-fetched canonical attempts — zero extra queries.
  const studentNameById = new Map(studentMeta.map((s) => [s.id, s.name]));
  const questionById = new Map(questionsRaw.map((q) => [String(q._id), q]));
  const canonicalAttempts = [...selectCanonicalAttempts(attemptsRaw).values()].filter((a) => a.status !== "in-progress");
  const questionStudentLists: Record<string, QuestionStudentList> = {};
  for (const q of questionsRaw) {
    questionStudentLists[String(q._id)] = { questionId: String(q._id), missed: [], skipped: [], pending: [] };
  }
  for (const a of canonicalAttempts) {
    const sid = String(a.studentId);
    const aid = String(a._id);
    const name = studentNameById.get(sid) ?? "Student";
    for (const ans of a.answers ?? []) {
      const qid = String(ans.questionId);
      const q = questionById.get(qid);
      const bucket = questionStudentLists[qid];
      if (!q || !bucket) continue;
      const practical = q.questionType === "practical";
      const answered = practical ? Boolean(ans.submittedCode?.trim()) : Boolean(ans.selectedAnswer);
      if (!answered) {
        bucket.skipped.push({ studentId: sid, attemptId: aid, name });
      } else if (ans.needsReview) {
        bucket.pending.push({ studentId: sid, attemptId: aid, name });
      } else if (!ans.isCorrect) {
        bucket.missed.push({
          studentId: sid,
          attemptId: aid,
          name,
          picked: !practical && ans.selectedAnswer ? ans.selectedAnswer : undefined,
        });
      }
    }
  }

  // Real Historical Batch / Subject Exam Performance (strictly from actual prior exams — zero fabricated data).
  const subjectName = exam.subject?.trim() || "General";
  const batchObjectIds = exam.batches ?? [];
  // Only exams from before this one. Looking back at an old exam, a later one would otherwise pass for "before" and call students worse or better than they were.
  const priorExamsFilter = {
    _id: { $ne: exam._id }, teacherId: exam.teacherId, startDate: { $lt: exam.startDate }, status: { $ne: "draft" as const }, selfPractice: { $ne: true },
    ...(batchObjectIds.length ? { $or: [{ batches: { $in: batchObjectIds } }, { subject: exam.subject }] } : { subject: exam.subject }),
  };

  const priorExams = await Exam.find(priorExamsFilter)
    .select("title subject startDate passingMarks totalMarks")
    .sort({ startDate: -1 })
    .limit(7)
    .lean<Pick<ExamDoc, "_id" | "title" | "subject" | "startDate" | "passingMarks" | "totalMarks">[]>();

  const priorExamIds = priorExams.map((e) => e._id);
  const [priorAttempts, priorQuestions] = priorExamIds.length
    ? await Promise.all([
        Attempt.find({ examId: { $in: priorExamIds }, status: { $ne: "in-progress" } })
          .select("examId studentId score totalMarks percentage attemptNo status answers.questionId answers.isCorrect answers.needsReview")
          .lean<AttemptDoc[]>(),
        Question.find({ examId: { $in: priorExamIds } })
          .select("examId questionType")
          .lean<Pick<QuestionDoc, "_id" | "examId" | "questionType">[]>(),
      ])
    : [[] as AttemptDoc[], [] as Pick<QuestionDoc, "_id" | "examId" | "questionType">[]];

  const qTypeById = new Map(priorQuestions.map((q) => [String(q._id), q.questionType]));
  const priorAttemptsByExam = Map.groupBy(priorAttempts, (a) => String(a.examId));
  const studentPriorScores = new Map<string, { at: number; pct: number }[]>();

  const priorPoints: HistoricalExamPoint[] = [];
  for (const pe of [...priorExams].sort((a, b) => +new Date(a.startDate) - +new Date(b.startDate))) {
    const raw = priorAttemptsByExam.get(String(pe._id)) ?? [];
    const graded = [...selectCanonicalAttempts(raw).values()].filter(
      (a) => a.status !== "in-progress" && !(a.answers ?? []).some((ans) => ans.needsReview),
    );
    if (!graded.length) continue;

    const avg = Math.round(graded.reduce((s, a) => s + a.percentage, 0) / graded.length);
    const passCount = graded.filter((a) => a.score >= (pe.passingMarks ?? 0)).length;
    const passRate = Math.round((passCount / graded.length) * 100);

    let mcqOk = 0, mcqTot = 0, pracOk = 0, pracTot = 0;
    // The class line may mix subjects, but one student's marks are only held against the same subject: that is what the page says it does.
    const sameSubject = (pe.subject?.trim() || "General").toLowerCase() === subjectName.toLowerCase();
    for (const a of graded) {
      const sid = String(a.studentId);
      const list = studentPriorScores.get(sid);
      const rec = { at: +new Date(pe.startDate), pct: Math.round(a.percentage) };
      if (sameSubject) {
        if (list) list.push(rec);
        else studentPriorScores.set(sid, [rec]);
      }

      for (const ans of a.answers ?? []) {
        const qt = qTypeById.get(String(ans.questionId));
        if (!qt || ans.needsReview) continue;
        if (qt === "practical") {
          pracTot++;
          if (ans.isCorrect) pracOk++;
        } else {
          mcqTot++;
          if (ans.isCorrect) mcqOk++;
        }
      }
    }

    priorPoints.push({
      examId: String(pe._id),
      title: pe.title,
      subject: pe.subject?.trim() || "General",
      date: new Date(pe.startDate).toISOString(),
      gradedCount: graded.length,
      avgScore: avg,
      passRate,
      mcqAccuracy: mcqTot > 0 ? Math.round((mcqOk / mcqTot) * 100) : null,
      practicalAccuracy: pracTot > 0 ? Math.round((pracOk / pracTot) * 100) : null,
      isCurrent: false,
    });
  }

  const curMcqQs = analytics.questions.filter((q) => !q.practical && q.evaluatedCount > 0);
  const curPracQs = analytics.questions.filter((q) => q.practical && q.evaluatedCount > 0);
  const curMcqEval = curMcqQs.reduce((s, q) => s + q.evaluatedCount, 0);
  const curPracEval = curPracQs.reduce((s, q) => s + q.evaluatedCount, 0);

  const currentPoint: HistoricalExamPoint = {
    examId: String(exam._id),
    title: exam.title,
    subject: subjectName,
    date: new Date(exam.startDate).toISOString(),
    gradedCount: analytics.summary.gradedCount,
    avgScore: analytics.summary.avgScore,
    passRate: analytics.summary.passRate,
    mcqAccuracy: curMcqEval > 0 ? Math.round((curMcqQs.reduce((s, q) => s + q.correctCount, 0) / curMcqEval) * 100) : null,
    practicalAccuracy: curPracEval > 0 ? Math.round((curPracQs.reduce((s, q) => s + q.correctCount, 0) / curPracEval) * 100) : null,
    isCurrent: true,
  };

  const history = [...priorPoints, currentPoint].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

  const studentTrends: Record<string, StudentHistoricalTrend> = {};
  for (const row of analytics.students) {
    if (row.percentage === null || row.status === "pending_review" || row.status === "in_progress") continue;
    const prev = (studentPriorScores.get(row.studentId) ?? []).sort((a, b) => a.at - b.at);
    if (!prev.length) continue;
    const priorAvg = Math.round(prev.reduce((s, x) => s + x.pct, 0) / prev.length);
    const latestPriorScore = prev[prev.length - 1]!.pct;
    const deltaFromPriorAvg = row.percentage - priorAvg;
    studentTrends[row.studentId] = {
      studentId: row.studentId,
      priorCount: prev.length,
      priorAvg,
      latestPriorScore,
      deltaFromPriorAvg,
      declining: deltaFromPriorAvg <= -12,
    };
  }

  const examInfo = {
    id: String(exam._id),
    title: exam.title,
    subject: subjectName,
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
  };

  const intelligence = buildTeacherExamIntelligence({
    exam: { ...examInfo, open: examInfo.phase !== "closed" },
    summary: analytics.summary,
    questions: analytics.questions,
    questionsSortedByNeed: analytics.questionsSortedByNeed,
    topicIntelligence: analytics.topicIntelligence,
    supportCases: analytics.supportCases,
    integrity: analytics.integrity,
    students: analytics.students,
    history,
    studentTrends,
  });

  return {
    exam: examInfo,
    summary: analytics.summary,
    distribution: analytics.distribution,
    timeDistribution: analytics.timeDistribution,
    questions: analytics.questions,
    questionsSortedByNeed: analytics.questionsSortedByNeed,
    questionStudentLists,
    topicIntelligence: analytics.topicIntelligence,
    insights: analytics.insights,
    supportCases: analytics.supportCases,
    integrity: analytics.integrity,
    students: analytics.students,
    thresholds: analytics.thresholds,
    intelligence,
    generatedAt: Date.now(),
  };
}

export type TeacherExamAnalyticsDetail = Awaited<ReturnType<typeof examTeacherAnalytics>>;

/** What a teacher sees on a paper beside the marks: the class, and the private notes of teachers. What the office writes stays with the office and The Architect, as its box promises. */
export async function attemptTeacherContext(studentId: string, exam: ExamDoc, viewer: ReadyUser) {
  await connectDb();
  const [batch, all] = await Promise.all([
    exam.batches?.length
      ? Batch.findOne({ _id: { $in: exam.batches }, students: studentId }).select("name").lean<Pick<BatchDoc, "_id" | "name"> | null>()
      : Batch.findOne({ teacherId: exam.teacherId, archivedAt: null, students: studentId }).select("name").lean<Pick<BatchDoc, "_id" | "name"> | null>(),
    AcademicIntervention.find({ studentId })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean<AcademicInterventionDoc[]>(),
  ]);
  const teachers = viewer.role === "admin" || !all.length ? null : new Set((await User.find({ _id: { $in: all.map((n) => n.createdBy) }, role: "teacher" }).select("_id").lean<UserDoc[]>()).map((u) => String(u._id)));
  const notes = all.filter((n) => !teachers || teachers.has(String(n.createdBy))).slice(0, 10);
  return {
    primaryBatch: batch ? { id: String(batch._id), name: batch.name } : null,
    notes: notes.map((n) => ({
      id: String(n._id),
      category: n.category,
      status: n.status,
      note: n.note,
      createdByName: n.createdByName,
      createdAt: new Date(n.createdAt).toISOString(),
    })),
  };
}
