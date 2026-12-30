/**
 * Pure Academic Intelligence & Exam Report Card calculation engine.
 * Zero database or React imports so every formula, denominator, ranking,
 * topic/question breakdown, support signal, and integrity ledger can be unit tested.
 */
import { countLeaves, isSignal, riskBand, riskScore, SIGNALS } from "./exam-core";
import { BANDS, spread } from "./exam-stats";

export type ObservedDifficulty = "easy" | "moderate" | "difficult" | "unrated";
export type IntegrityReviewStatus = "no_flags" | "monitor_notice" | "review_required";
export type SupportActionLabel =
  | "Revision required"
  | "Additional practice recommended"
  | "Faculty follow-up suggested";

export interface DifficultyThresholds {
  /** Minimum accuracy % (inclusive) to classify a question/topic as Easy. */
  easyMinAccuracy: number;
  /** Minimum accuracy % (inclusive) to classify as Moderate; below this is Difficult. */
  moderateMinAccuracy: number;
}

export const DEFAULT_DIFFICULTY_THRESHOLDS: DifficultyThresholds = {
  easyMinAccuracy: 75,
  moderateMinAccuracy: 45,
};

export function classifyObservedDifficulty(
  accuracyPercent: number | null,
  thresholds: DifficultyThresholds = DEFAULT_DIFFICULTY_THRESHOLDS,
): ObservedDifficulty {
  if (accuracyPercent === null) return "unrated";
  if (accuracyPercent >= thresholds.easyMinAccuracy) return "easy";
  if (accuracyPercent >= thresholds.moderateMinAccuracy) return "moderate";
  return "difficult";
}

export function integrityStatusFromSignals(band: "low" | "medium" | "high", leaves: number, eventCount: number): IntegrityReviewStatus {
  if (band === "high" || leaves >= 3) return "review_required";
  if (band === "medium" || leaves > 0 || eventCount > 0) return "monitor_notice";
  return "no_flags";
}

export interface AnalyticsAnswerInput {
  questionId: unknown;
  selectedAnswer?: string | null;
  submittedCode?: string | null;
  isCorrect?: boolean;
  marksEarned?: number;
  needsReview?: boolean;
}

export interface AnalyticsAttemptInput {
  _id: unknown;
  studentId: unknown;
  status: "in-progress" | "submitted" | "auto-submitted" | string;
  score: number;
  totalMarks: number;
  percentage: number;
  correctCount?: number;
  wrongCount?: number;
  skippedCount?: number;
  timeTaken?: number;
  attemptNo?: number;
  submittedAt?: Date | string | null;
  submitReason?: string;
  answers?: AnalyticsAnswerInput[];
}

export interface AnalyticsQuestionInput {
  _id: unknown;
  question: string;
  questionType: "text" | "image" | "code" | "practical" | string;
  options?: { id: string; text: string }[];
  correctAnswer?: string;
  marks: number;
  negativeMark?: number;
  difficulty?: "easy" | "medium" | "hard" | string;
  topic?: string | null;
}

export interface AnalyticsEventInput {
  attemptId: unknown;
  type: string;
  at: Date | string | number;
  durationMs?: number;
  detail?: string;
}

export interface AnalyticsStudentMeta {
  id: string;
  name: string;
  rollNumber: string;
  email: string;
  photo?: string;
  batchNames: string[];
  primaryBatchId: string | null;
}

export interface AnalyticsExamMeta {
  id: string;
  title: string;
  subject: string;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  examType: "classroom" | "open";
  modules?: string[];
  monitoringLevel: "off" | "standard" | "strict";
}

export interface QuestionOptionStat {
  id: string;
  text: string;
  count: number;
  percent: number;
  isCorrect: boolean;
}

export interface ExamQuestionAnalytics {
  id: string;
  n: number;
  text: string;
  topic: string | null;
  questionType: "text" | "image" | "code" | "practical";
  authoredDifficulty: "easy" | "medium" | "hard";
  marks: number;
  negativeMark: number;
  practical: boolean;
  /** Number of graded responses (correct + partial + incorrect + unanswered), excluding pending review. */
  evaluatedCount: number;
  correctCount: number;
  partialCount: number;
  /** Answered wrong with 0 marks (strictly excludes unanswered questions). */
  incorrectCount: number;
  /** Left blank / empty (strictly separate from incorrect). */
  unansweredCount: number;
  /** Submitted answers still awaiting manual teacher grading. */
  pendingCount: number;
  accuracyPercent: number | null;
  /** Percentage of evaluated responses that were not fully correct (incorrect + unanswered + partial). */
  wrongPercent: number | null;
  observedDifficulty: ObservedDifficulty;
  optionDistribution: QuestionOptionStat[];
  mostWrongOption: { id: string; text: string; count: number; percent: number } | null;
}

export interface ExamGroupAnalytics {
  key: string;
  label: string;
  questionCount: number;
  totalMarks: number;
  evaluatedResponses: number;
  avgAccuracy: number | null;
  highestStudent: { studentId: string; name: string; accuracy: number } | null;
  lowestStudent: { studentId: string; name: string; accuracy: number } | null;
  strugglingCount: number;
  observedDifficulty: ObservedDifficulty;
}

export interface ExamTopicIntelligence {
  metadataAvailable: boolean;
  taggedQuestionCount: number;
  totalQuestionCount: number;
  examModules: string[];
  topics: ExamGroupAnalytics[];
  byDifficulty: ExamGroupAnalytics[];
  byQuestionType: ExamGroupAnalytics[];
  recommendedTaggingFields: { field: string; example: string; purpose: string }[];
}

export interface ExamInsight {
  id: string;
  category: "topic" | "question" | "support" | "pacing" | "participation" | "strength";
  severity: "high" | "medium" | "positive";
  observation: string;
  supportingMetric: string;
  explanation: string;
  suggestedAction: string;
}

export interface StudentSupportCase {
  studentId: string;
  name: string;
  rollNumber: string;
  percentage: number | null;
  score: number | null;
  totalMarks: number;
  unansweredCount: number;
  questionCount: number;
  weakAreas: string[];
  criteria: string[];
  recommendedAction: SupportActionLabel;
  priority: "high" | "medium";
}

export interface IntegrityEventItem {
  type: string;
  label: string;
  at: string;
  durationMs: number;
}

export interface StudentIntegrityRecord {
  studentId: string;
  attemptId: string;
  name: string;
  rollNumber: string;
  attemptStatus: "in_progress" | "submitted" | "auto_submitted";
  gradingStatus: "graded" | "pending_review" | "in_progress";
  reviewStatus: IntegrityReviewStatus;
  eventCount: number;
  leaves: number;
  riskScore: number;
  band: "low" | "medium" | "high";
  latestEventAt: string | null;
  eventTypeCounts: { type: string; label: string; count: number }[];
  recentEvents: IntegrityEventItem[];
}

export interface ExamIntegrityAnalytics {
  monitoringLevel: "off" | "standard" | "strict";
  totalEvents: number;
  attemptsEvaluated: number;
  noFlagsCount: number;
  monitorNoticeCount: number;
  reviewRequiredCount: number;
  eventBreakdown: { type: string; label: string; count: number; studentsAffected: number }[];
  records: StudentIntegrityRecord[];
}

export interface TimeBucket {
  label: string;
  rangeText: string;
  count: number;
  percent: number;
}

export interface EnhancedStudentReportRow {
  studentId: string;
  attemptId: string | null;
  rank: number | null;
  name: string;
  rollNumber: string;
  email: string;
  photo?: string;
  batchNames: string[];
  primaryBatchId: string | null;
  status: "passed" | "failed" | "pending_review" | "in_progress" | "not_taken";
  attemptStatus: "not_started" | "in_progress" | "submitted" | "auto_submitted";
  gradingStatus: "not_started" | "in_progress" | "pending_review" | "graded";
  score: number | null;
  totalMarks: number;
  percentage: number | null;
  exactPercentage: number | null;
  correctCount: number;
  partialCount: number;
  wrongCount: number;
  skippedCount: number;
  timeTaken: number;
  attemptNo: number;
  submittedAt: string | null;
  submitReason: string;
  needsReviewCount: number;
  leaves: number;
  risk: number;
  band: "low" | "medium" | "high";
  integrityStatus: IntegrityReviewStatus;
  eventCount: number;
}

export interface ExamAnalyticsSummary {
  /** Enrolled roster for classroom exams; null for open exams. */
  registeredCount: number | null;
  /** Distinct students who started an attempt (submitted + currently writing). */
  participantCount: number;
  /** Distinct students who submitted an attempt (graded + pending manual marking). */
  submittedCount: number;
  /** Distinct students with completely graded attempts (denominator for score & pass metrics). */
  gradedCount: number;
  pendingReviewCount: number;
  inProgressCount: number;
  notTakenCount: number;
  /** Backward-compatible alias for registeredCount. */
  rosterCount: number | null;
  avgScore: number | null;
  avgScoreExact: number | null;
  medianScore: number | null;
  highestScore: number | null;
  lowestScore: number | null;
  passCount: number;
  failCount: number;
  passRate: number | null;
  avgTimeSeconds: number | null;
  flaggedIntegrityCount: number;
  monitorNoticeCount: number;
  totalMaxMarks: number;
}

const QTYPE_LABEL: Record<string, string> = {
  text: "Text MCQ",
  code: "Code MCQ",
  image: "Image MCQ",
  practical: "Practical Coding",
};

const DIFF_LABEL: Record<string, string> = {
  easy: "Easy (Authored)",
  medium: "Medium (Authored)",
  hard: "Hard (Authored)",
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Selects one canonical attempt per student so retakes or legacy duplicates never
 * double-count a student in averages, rankings, or question accuracy.
 * Priority: graded submitted > pending submitted > in-progress; then higher attemptNo > higher percentage.
 */
export function selectCanonicalAttempts<T extends AnalyticsAttemptInput>(attempts: T[]): Map<string, T> {
  const rankAttempt = (a: T) => {
    const isSubmitted = a.status !== "in-progress";
    const isGraded = isSubmitted && !(a.answers ?? []).some((ans) => ans.needsReview);
    const tier = isGraded ? 3 : isSubmitted ? 2 : 1;
    return { tier, attemptNo: a.attemptNo ?? 1, pct: a.percentage ?? 0 };
  };

  const out = new Map<string, T>();
  for (const a of attempts) {
    const sid = String(a.studentId);
    const prev = out.get(sid);
    if (!prev) {
      out.set(sid, a);
      continue;
    }
    const curR = rankAttempt(a);
    const prevR = rankAttempt(prev);
    if (
      curR.tier > prevR.tier ||
      (curR.tier === prevR.tier && curR.attemptNo > prevR.attemptNo) ||
      (curR.tier === prevR.tier && curR.attemptNo === prevR.attemptNo && curR.pct > prevR.pct)
    ) {
      out.set(sid, a);
    }
  }
  return out;
}

/** Standard competition ranking (1, 1, 3) on equal (roundedPercentage, score). */
export function assignCompetitionRanks(
  graded: { studentId: string; percentage: number; score: number; timeTaken: number }[],
): Map<string, number> {
  const sorted = [...graded].sort(
    (a, b) =>
      Math.round(b.percentage) - Math.round(a.percentage) ||
      b.score - a.score ||
      a.timeTaken - b.timeTaken,
  );
  const ranks = new Map<string, number>();
  let currentRank = 0;
  let prevPct: number | null = null;
  let prevScore: number | null = null;
  sorted.forEach((item, idx) => {
    const rp = Math.round(item.percentage);
    if (rp !== prevPct || item.score !== prevScore) {
      currentRank = idx + 1;
      prevPct = rp;
      prevScore = item.score;
    }
    ranks.set(item.studentId, currentRank);
  });
  return ranks;
}

function isAnswered(ans: AnalyticsAnswerInput, practical: boolean): boolean {
  return practical ? Boolean(ans.submittedCode?.trim()) : Boolean(ans.selectedAnswer);
}

/**
 * Reconciles a student's answer counts directly from answers + question definitions when available,
 * ensuring weighted questions, partial marks, and unanswered items are never conflated.
 */
function reconcileAttemptCounts(
  attempt: AnalyticsAttemptInput,
  questionById: Map<string, AnalyticsQuestionInput>,
) {
  const answers = attempt.answers ?? [];
  if (!answers.length || !questionById.size) {
    return {
      correctCount: attempt.correctCount ?? 0,
      partialCount: 0,
      wrongCount: attempt.wrongCount ?? 0,
      skippedCount: attempt.skippedCount ?? 0,
      needsReviewCount: answers.filter((x) => x.needsReview).length,
    };
  }

  let correctCount = 0;
  let partialCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;
  let needsReviewCount = 0;

  for (const ans of answers) {
    const q = questionById.get(String(ans.questionId));
    if (!q) continue;
    const practical = q.questionType === "practical";
    if (!isAnswered(ans, practical)) {
      skippedCount++;
      continue;
    }
    if (ans.needsReview) {
      needsReviewCount++;
      continue;
    }
    if (ans.isCorrect) {
      correctCount++;
    } else if ((ans.marksEarned ?? 0) > 0) {
      partialCount++;
    } else {
      wrongCount++;
    }
  }

  return { correctCount, partialCount, wrongCount, skippedCount, needsReviewCount };
}

function buildGroupAnalytics(
  groups: Map<string, { label: string; questions: AnalyticsQuestionInput[] }>,
  submittedCanonical: AnalyticsAttemptInput[],
  studentNameById: Map<string, string>,
  thresholds: DifficultyThresholds,
): ExamGroupAnalytics[] {
  const out: ExamGroupAnalytics[] = [];

  for (const [key, group] of groups) {
    const qMap = new Map(group.questions.map((q) => [String(q._id), q]));
    const totalMarks = group.questions.reduce((s, q) => s + (q.marks ?? 0), 0);

    let totalEval = 0;
    let totalMarksEarned = 0;
    let totalMarksPossible = 0;
    let totalCorrect = 0;

    const studentPerfs: { studentId: string; name: string; accuracy: number }[] = [];

    for (const attempt of submittedCanonical) {
      const sid = String(attempt.studentId);
      let sEval = 0;
      let sMarksEarned = 0;
      let sMarksPossible = 0;
      let sCorrect = 0;

      for (const ans of attempt.answers ?? []) {
        const q = qMap.get(String(ans.questionId));
        if (!q || ans.needsReview) continue;
        sEval++;
        const qMarks = q.marks ?? 0;
        sMarksPossible += qMarks;
        const practical = q.questionType === "practical";
        if (isAnswered(ans, practical)) {
          if (ans.isCorrect) {
            sCorrect++;
            sMarksEarned += ans.marksEarned !== undefined ? ans.marksEarned : qMarks;
          } else if ((ans.marksEarned ?? 0) > 0) {
            sMarksEarned += ans.marksEarned ?? 0;
          }
        }
      }

      if (sEval > 0) {
        totalEval += sEval;
        totalCorrect += sCorrect;
        totalMarksEarned += sMarksEarned;
        totalMarksPossible += sMarksPossible;
        const acc =
          sMarksPossible > 0
            ? Math.round((sMarksEarned / sMarksPossible) * 100)
            : Math.round((sCorrect / sEval) * 100);
        studentPerfs.push({ studentId: sid, name: studentNameById.get(sid) ?? "Student", accuracy: acc });
      }
    }

    const avgAccuracy =
      totalEval === 0
        ? null
        : totalMarksPossible > 0
          ? Math.round((totalMarksEarned / totalMarksPossible) * 100)
          : Math.round((totalCorrect / totalEval) * 100);

    studentPerfs.sort((a, b) => b.accuracy - a.accuracy || a.name.localeCompare(b.name));
    const highestStudent = studentPerfs.length > 0 ? studentPerfs[0]! : null;
    const lowestStudent = studentPerfs.length > 0 ? studentPerfs[studentPerfs.length - 1]! : null;
    const strugglingCount = studentPerfs.filter((p) => p.accuracy < 50).length;

    out.push({
      key,
      label: group.label,
      questionCount: group.questions.length,
      totalMarks,
      evaluatedResponses: totalEval,
      avgAccuracy,
      highestStudent,
      lowestStudent,
      strugglingCount,
      observedDifficulty: classifyObservedDifficulty(avgAccuracy, thresholds),
    });
  }

  return out;
}

export function buildExamReportAnalytics({
  exam,
  questions,
  attempts,
  events,
  students,
  rosterIds,
  thresholds = DEFAULT_DIFFICULTY_THRESHOLDS,
}: {
  exam: AnalyticsExamMeta;
  questions: AnalyticsQuestionInput[];
  attempts: AnalyticsAttemptInput[];
  events: AnalyticsEventInput[];
  students: AnalyticsStudentMeta[];
  rosterIds: Set<string>;
  thresholds?: DifficultyThresholds;
}) {
  const questionById = new Map(questions.map((q) => [String(q._id), q]));
  const studentById = new Map(students.map((s) => [s.id, s]));
  const studentNameById = new Map(students.map((s) => [s.id, s.name]));

  const canonicalByStudent = selectCanonicalAttempts(attempts);
  const canonicalAttempts = [...canonicalByStudent.values()];
  const submittedCanonical = canonicalAttempts.filter((a) => a.status !== "in-progress");
  const gradedCanonical = submittedCanonical.filter(
    (a) => !(a.answers ?? []).some((ans) => ans.needsReview),
  );

  const eventsByAttempt = new Map<string, AnalyticsEventInput[]>();
  for (const ev of events) {
    const k = String(ev.attemptId);
    const list = eventsByAttempt.get(k);
    if (list) list.push(ev);
    else eventsByAttempt.set(k, [ev]);
  }

  const questionSumMarks = questions.reduce((sum, q) => sum + (q.marks ?? 0), 0);
  const totalMaxMarks = questionSumMarks > 0 ? questionSumMarks : exam.totalMarks;

  const rankByStudent = assignCompetitionRanks(
    gradedCanonical.map((a) => ({
      studentId: String(a.studentId),
      percentage: a.percentage,
      score: a.score,
      timeTaken: a.timeTaken ?? 0,
    })),
  );

  const allStudentIds = [...new Set([...rosterIds, ...canonicalByStudent.keys()])];
  const studentRows: EnhancedStudentReportRow[] = [];
  const integrityRecords: StudentIntegrityRecord[] = [];

  for (const sid of allStudentIds) {
    const meta = studentById.get(sid);
    const a = canonicalByStudent.get(sid);

    if (!a) {
      studentRows.push({
        studentId: sid,
        attemptId: null,
        rank: null,
        name: meta?.name ?? "Removed student",
        rollNumber: meta?.rollNumber ?? "",
        email: meta?.email ?? "",
        photo: meta?.photo,
        batchNames: meta?.batchNames ?? [],
        primaryBatchId: meta?.primaryBatchId ?? null,
        status: "not_taken",
        attemptStatus: "not_started",
        gradingStatus: "not_started",
        score: null,
        totalMarks: totalMaxMarks,
        percentage: null,
        exactPercentage: null,
        correctCount: 0,
        partialCount: 0,
        wrongCount: 0,
        skippedCount: 0,
        timeTaken: 0,
        attemptNo: 0,
        submittedAt: null,
        submitReason: "",
        needsReviewCount: 0,
        leaves: 0,
        risk: 0,
        band: "low",
        integrityStatus: "no_flags",
        eventCount: 0,
      });
      continue;
    }

    const evs = (eventsByAttempt.get(String(a._id)) ?? []).sort((x, y) => +new Date(x.at) - +new Date(y.at));
    const meaningfulEvs = evs.filter((e) => e.type !== "returned");
    const risk = riskScore(evs);
    const band = riskBand(risk);
    const leaves = countLeaves(evs);
    const integrityStatus = integrityStatusFromSignals(band, leaves, meaningfulEvs.length);

    const counts = reconcileAttemptCounts(a, questionById);
    const isInProgress = a.status === "in-progress";
    const attemptStatus: EnhancedStudentReportRow["attemptStatus"] = isInProgress
      ? "in_progress"
      : a.status === "auto-submitted"
        ? "auto_submitted"
        : "submitted";
    const gradingStatus: EnhancedStudentReportRow["gradingStatus"] = isInProgress
      ? "in_progress"
      : counts.needsReviewCount > 0
        ? "pending_review"
        : "graded";

    const status: EnhancedStudentReportRow["status"] = isInProgress
      ? "in_progress"
      : counts.needsReviewCount > 0
        ? "pending_review"
        : a.score >= exam.passingMarks
          ? "passed"
          : "failed";

    const attemptMaxMarks = a.totalMarks > 0 ? a.totalMarks : totalMaxMarks;
    const exactPct = isInProgress ? null : round1(a.percentage);

    studentRows.push({
      studentId: sid,
      attemptId: String(a._id),
      rank: rankByStudent.get(sid) ?? null,
      name: meta?.name ?? "Removed student",
      rollNumber: meta?.rollNumber ?? "",
      email: meta?.email ?? "",
      photo: meta?.photo,
      batchNames: meta?.batchNames ?? [],
      primaryBatchId: meta?.primaryBatchId ?? null,
      status,
      attemptStatus,
      gradingStatus,
      score: isInProgress ? null : a.score,
      totalMarks: attemptMaxMarks,
      percentage: isInProgress ? null : Math.round(a.percentage),
      exactPercentage: exactPct,
      correctCount: counts.correctCount,
      partialCount: counts.partialCount,
      wrongCount: counts.wrongCount,
      skippedCount: counts.skippedCount,
      timeTaken: a.timeTaken ?? 0,
      attemptNo: a.attemptNo ?? 1,
      submittedAt: a.submittedAt ? new Date(a.submittedAt).toISOString() : null,
      submitReason: a.submitReason ?? "",
      needsReviewCount: counts.needsReviewCount,
      leaves,
      risk,
      band,
      integrityStatus,
      eventCount: meaningfulEvs.length,
    });

    if (meaningfulEvs.length > 0 || integrityStatus !== "no_flags") {
      const typeMap = new Map<string, number>();
      for (const e of meaningfulEvs) {
        typeMap.set(e.type, (typeMap.get(e.type) ?? 0) + 1);
      }
      const eventTypeCounts = [...typeMap.entries()]
        .map(([type, count]) => ({
          type,
          label: isSignal(type) ? SIGNALS[type].label : type,
          count,
        }))
        .sort((x, y) => y.count - x.count);

      integrityRecords.push({
        studentId: sid,
        attemptId: String(a._id),
        name: meta?.name ?? "Removed student",
        rollNumber: meta?.rollNumber ?? "",
        attemptStatus: attemptStatus as "in_progress" | "submitted" | "auto_submitted",
        gradingStatus: gradingStatus as "graded" | "pending_review" | "in_progress",
        reviewStatus: integrityStatus,
        eventCount: meaningfulEvs.length,
        leaves,
        riskScore: risk,
        band,
        latestEventAt: meaningfulEvs.length
          ? new Date(meaningfulEvs[meaningfulEvs.length - 1]!.at).toISOString()
          : null,
        eventTypeCounts,
        recentEvents: meaningfulEvs.slice(-6).reverse().map((e) => ({
          type: e.type,
          label: isSignal(e.type) ? SIGNALS[e.type].label : e.type,
          at: new Date(e.at).toISOString(),
          durationMs: e.durationMs ?? 0,
        })),
      });
    }
  }

  // Sort report card: ranked graded students first, then pending, in-progress, not taken
  const statusOrder: Record<EnhancedStudentReportRow["status"], number> = {
    passed: 0,
    failed: 0,
    pending_review: 1,
    in_progress: 2,
    not_taken: 3,
  };
  studentRows.sort(
    (a, b) =>
      statusOrder[a.status] - statusOrder[b.status] ||
      (a.rank ?? 99999) - (b.rank ?? 99999) ||
      a.name.localeCompare(b.name),
  );

  // Summary metrics (all score/pass metrics use gradedCanonical as exact denominator)
  const exactGradedPcts = gradedCanonical.map((a) => a.percentage).sort((a, b) => a - b);
  const roundedGradedPcts = exactGradedPcts.map((p) => Math.round(p));

  const avgScoreExact =
    exactGradedPcts.length > 0
      ? round1(exactGradedPcts.reduce((s, p) => s + p, 0) / exactGradedPcts.length)
      : null;
  const avgScore = avgScoreExact !== null ? Math.round(avgScoreExact) : null;

  const medianScore =
    exactGradedPcts.length === 0
      ? null
      : exactGradedPcts.length % 2 === 1
        ? Math.round(exactGradedPcts[Math.floor(exactGradedPcts.length / 2)]!)
        : Math.round(
            (exactGradedPcts[exactGradedPcts.length / 2 - 1]! + exactGradedPcts[exactGradedPcts.length / 2]!) / 2,
          );

  const highestScore = roundedGradedPcts.length > 0 ? Math.max(...roundedGradedPcts) : null;
  const lowestScore = roundedGradedPcts.length > 0 ? Math.min(...roundedGradedPcts) : null;

  const passCount = gradedCanonical.filter((a) => a.score >= exam.passingMarks).length;
  const failCount = gradedCanonical.length - passCount;
  const passRate = gradedCanonical.length > 0 ? Math.round((passCount / gradedCanonical.length) * 100) : null;

  const timedSubmissions = submittedCanonical.filter((a) => (a.timeTaken ?? 0) > 0);
  const avgTimeSeconds =
    timedSubmissions.length > 0
      ? Math.round(timedSubmissions.reduce((s, a) => s + (a.timeTaken ?? 0), 0) / timedSubmissions.length)
      : null;

  const pendingReviewCount = submittedCanonical.length - gradedCanonical.length;
  const inProgressCount = canonicalAttempts.length - submittedCanonical.length;
  const notTakenCount = studentRows.filter((r) => r.status === "not_taken").length;
  const reviewRequiredCount = studentRows.filter((r) => r.integrityStatus === "review_required").length;
  const monitorNoticeCount = studentRows.filter((r) => r.integrityStatus === "monitor_notice").length;
  const noFlagsCount = canonicalAttempts.length - reviewRequiredCount - monitorNoticeCount;

  const summary: ExamAnalyticsSummary = {
    registeredCount: exam.examType === "classroom" ? rosterIds.size : null,
    rosterCount: exam.examType === "classroom" ? rosterIds.size : null,
    participantCount: canonicalAttempts.length,
    submittedCount: submittedCanonical.length,
    gradedCount: gradedCanonical.length,
    pendingReviewCount,
    inProgressCount,
    notTakenCount,
    avgScore,
    avgScoreExact,
    medianScore,
    highestScore,
    lowestScore,
    passCount,
    failCount,
    passRate,
    avgTimeSeconds,
    flaggedIntegrityCount: reviewRequiredCount,
    monitorNoticeCount,
    totalMaxMarks,
  };

  // Score distribution (0–19%, 20–39%, 40–59%, 60–79%, 80–100%) over graded students
  const distribution = spread(roundedGradedPcts).map((count, i) => ({
    label: BANDS[i]!.replace(" to ", "–"),
    count,
    percent: roundedGradedPcts.length > 0 ? Math.round((count / roundedGradedPcts.length) * 100) : 0,
  }));

  // Completion-time distribution over submitted attempts with recorded duration
  const durSec = Math.max(60, exam.duration * 60);
  const q1 = Math.round(exam.duration * 0.25);
  const q2 = Math.round(exam.duration * 0.5);
  const q3 = Math.round(exam.duration * 0.75);
  const timeCounts = [0, 0, 0, 0];
  for (const a of timedSubmissions) {
    const ratio = (a.timeTaken ?? 0) / durSec;
    if (ratio < 0.25) timeCounts[0]!++;
    else if (ratio < 0.5) timeCounts[1]!++;
    else if (ratio < 0.75) timeCounts[2]!++;
    else timeCounts[3]!++;
  }
  const timeDistribution: TimeBucket[] = [
    { label: "Fast (< 25%)", rangeText: `Under ${q1}m`, count: timeCounts[0]! },
    { label: "Brisk (25–50%)", rangeText: `${q1}–${q2}m`, count: timeCounts[1]! },
    { label: "Steady (50–75%)", rangeText: `${q2}–${q3}m`, count: timeCounts[2]! },
    { label: "Full Time (75%+)", rangeText: `${q3}–${exam.duration}m`, count: timeCounts[3]! },
  ].map((b) => ({
    ...b,
    percent: timedSubmissions.length > 0 ? Math.round((b.count / timedSubmissions.length) * 100) : 0,
  }));

  // Question-level analytics (non-overlapping correct / partial / incorrect / unanswered / pending + option distribution)
  const answersByQuestion = new Map<string, AnalyticsAnswerInput[]>();
  for (const a of submittedCanonical) {
    for (const ans of a.answers ?? []) {
      const qid = String(ans.questionId);
      const list = answersByQuestion.get(qid);
      if (list) list.push(ans);
      else answersByQuestion.set(qid, [ans]);
    }
  }

  const questionAnalytics: ExamQuestionAnalytics[] = questions.map((q, idx) => {
    const qid = String(q._id);
    const all = answersByQuestion.get(qid) ?? [];
    const practical = q.questionType === "practical";

    let correctCount = 0;
    let partialCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    let pendingCount = 0;

    const optionCounts = new Map<string, number>();

    for (const ans of all) {
      if (!isAnswered(ans, practical)) {
        unansweredCount++;
        continue;
      }
      if (ans.needsReview) {
        pendingCount++;
        continue;
      }
      if (!practical && ans.selectedAnswer) {
        optionCounts.set(ans.selectedAnswer, (optionCounts.get(ans.selectedAnswer) ?? 0) + 1);
      }
      if (ans.isCorrect) {
        correctCount++;
      } else if ((ans.marksEarned ?? 0) > 0) {
        partialCount++;
      } else {
        incorrectCount++;
      }
    }

    const evaluatedCount = correctCount + partialCount + incorrectCount + unansweredCount;
    const accuracyPercent = evaluatedCount > 0 ? Math.round((correctCount / evaluatedCount) * 100) : null;
    const nonCorrect = partialCount + incorrectCount + unansweredCount;
    const wrongPercent = evaluatedCount > 0 ? Math.round((nonCorrect / evaluatedCount) * 100) : null;

    const optionDistribution: QuestionOptionStat[] = !practical
      ? (q.options ?? []).map((opt) => {
          const count = optionCounts.get(opt.id) ?? 0;
          return {
            id: opt.id,
            text: opt.text,
            count,
            percent: evaluatedCount > 0 ? Math.round((count / evaluatedCount) * 100) : 0,
            isCorrect: Boolean(q.correctAnswer && opt.id === q.correctAnswer),
          };
        })
      : [];

    const wrongOptions = optionDistribution
      .filter((o) => !o.isCorrect && o.count > 0)
      .sort((a, b) => b.count - a.count);
    const topWrong = wrongOptions[0];
    const mostWrongOption =
      topWrong && topWrong.count >= 2
        ? { id: topWrong.id, text: topWrong.text, count: topWrong.count, percent: topWrong.percent }
        : topWrong && evaluatedCount <= 4
          ? { id: topWrong.id, text: topWrong.text, count: topWrong.count, percent: topWrong.percent }
          : null;

    const qType =
      q.questionType === "practical" || q.questionType === "code" || q.questionType === "image"
        ? q.questionType
        : "text";
    const authoredDiff =
      q.difficulty === "easy" || q.difficulty === "hard" ? q.difficulty : "medium";

    return {
      id: qid,
      n: idx + 1,
      text: q.question,
      topic: q.topic?.trim() || null,
      questionType: qType,
      authoredDifficulty: authoredDiff,
      marks: q.marks ?? 0,
      negativeMark: q.negativeMark ?? 0,
      practical,
      evaluatedCount,
      correctCount,
      partialCount,
      incorrectCount,
      unansweredCount,
      pendingCount,
      accuracyPercent,
      wrongPercent,
      observedDifficulty: classifyObservedDifficulty(accuracyPercent, thresholds),
      optionDistribution,
      mostWrongOption,
    };
  });

  // Sort questions per spec: 1. Lowest accuracy, 2. Highest incorrect count, 3. Highest unanswered count, 4. Q#
  const questionsSortedByNeed = [...questionAnalytics].sort((a, b) => {
    const aAcc = a.accuracyPercent ?? 101;
    const bAcc = b.accuracyPercent ?? 101;
    return (
      aAcc - bAcc ||
      b.incorrectCount - a.incorrectCount ||
      b.unansweredCount - a.unansweredCount ||
      a.n - b.n
    );
  });

  // Topic-Wise Academic Intelligence (strictly grounded in real metadata — NEVER invented!)
  const taggedQuestions = questions.filter((q) => Boolean(q.topic?.trim()));
  const topicGroups = new Map<string, { label: string; questions: AnalyticsQuestionInput[] }>();
  for (const q of taggedQuestions) {
    const label = q.topic!.trim();
    const key = label.toLowerCase();
    const entry = topicGroups.get(key);
    if (entry) entry.questions.push(q);
    else topicGroups.set(key, { label, questions: [q] });
  }
  const topics = buildGroupAnalytics(topicGroups, submittedCanonical, studentNameById, thresholds).sort(
    (a, b) => (a.avgAccuracy ?? 101) - (b.avgAccuracy ?? 101),
  );

  // Real metadata breakdowns that DO exist on every question today: Authored Difficulty & Question Type
  const diffGroups = new Map<string, { label: string; questions: AnalyticsQuestionInput[] }>();
  for (const diff of ["easy", "medium", "hard"] as const) {
    const qs = questions.filter((q) => (q.difficulty || "medium") === diff);
    if (qs.length > 0) diffGroups.set(diff, { label: DIFF_LABEL[diff]!, questions: qs });
  }
  const byDifficulty = buildGroupAnalytics(diffGroups, submittedCanonical, studentNameById, thresholds);

  const typeGroups = new Map<string, { label: string; questions: AnalyticsQuestionInput[] }>();
  for (const q of questions) {
    const t = q.questionType || "text";
    const entry = typeGroups.get(t);
    if (entry) entry.questions.push(q);
    else typeGroups.set(t, { label: QTYPE_LABEL[t] ?? t, questions: [q] });
  }
  const byQuestionType = buildGroupAnalytics(typeGroups, submittedCanonical, studentNameById, thresholds);

  const topicIntelligence: ExamTopicIntelligence = {
    metadataAvailable: taggedQuestions.length > 0,
    taggedQuestionCount: taggedQuestions.length,
    totalQuestionCount: questions.length,
    examModules: (exam.modules ?? []).filter(Boolean),
    topics,
    byDifficulty,
    byQuestionType,
    recommendedTaggingFields: [
      {
        field: "question.topic",
        example: exam.subject.toLowerCase().includes("sql")
          ? '"GROUP BY & HAVING"'
          : `"Core ${exam.subject} Concepts"`,
        purpose: "Maps every question to a syllabus topic for per-topic accuracy & student mastery tracking.",
      },
      {
        field: "question.subtopic",
        example: exam.subject.toLowerCase().includes("sql")
          ? '"Aggregate filtering vs WHERE"'
          : '"Applied syntax & edge cases"',
        purpose: "Distinguishes specific misconceptions within broader chapters.",
      },
      {
        field: "question.learningObjective",
        example: '"Construct multi-table query"',
        purpose: "Links exam performance directly to syllabus outcomes and targeted revision plans.",
      },
    ],
  };

  // Student Risk & Support Analysis (transparent, non-judgmental criteria)
  const supportCases: StudentSupportCase[] = [];
  const totalQCount = questions.length;
  const studentAttemptMap = canonicalByStudent;

  for (const row of studentRows) {
    if (row.status !== "passed" && row.status !== "failed") continue;

    const criteria: string[] = [];
    const weakAreas: string[] = [];

    const belowPass = row.status === "failed";
    if (belowPass) {
      criteria.push(`Below passing mark (${row.score}/${row.totalMarks}; pass is ${exam.passingMarks})`);
    }

    const belowAvg =
      summary.gradedCount >= 3 &&
      summary.avgScore !== null &&
      row.percentage !== null &&
      row.percentage <= summary.avgScore - 15;
    if (belowAvg) {
      criteria.push(`${summary.avgScore! - row.percentage!} pts below batch average (${summary.avgScore}%)`);
    }

    const highUnanswered = totalQCount >= 4 && row.skippedCount / totalQCount >= 0.25;
    if (highUnanswered) {
      criteria.push(
        `${row.skippedCount} of ${totalQCount} questions unanswered (${Math.round((row.skippedCount / totalQCount) * 100)}%)`,
      );
    }

    // Check weak tagged topics or Easy-authored questions for this student
    const stuAttempt = studentAttemptMap.get(row.studentId);
    if (stuAttempt) {
      if (topicIntelligence.metadataAvailable) {
        for (const [key, grp] of topicGroups) {
          if (grp.questions.length < 2) continue;
          const qIds = new Set(grp.questions.map((q) => String(q._id)));
          const relevant = (stuAttempt.answers ?? []).filter((a) => qIds.has(String(a.questionId)) && !a.needsReview);
          if (relevant.length >= 2) {
            const ok = relevant.filter((a) => a.isCorrect).length;
            const acc = Math.round((ok / relevant.length) * 100);
            if (acc < 40) weakAreas.push(`${grp.label} (${acc}%)`);
          }
          void key;
        }
      } else {
        const easyQs = diffGroups.get("easy")?.questions ?? [];
        if (easyQs.length >= 2) {
          const qIds = new Set(easyQs.map((q) => String(q._id)));
          const relevant = (stuAttempt.answers ?? []).filter((a) => qIds.has(String(a.questionId)) && !a.needsReview);
          if (relevant.length >= 2) {
            const ok = relevant.filter((a) => a.isCorrect).length;
            const acc = Math.round((ok / relevant.length) * 100);
            if (acc < 50) weakAreas.push(`Foundational Easy Qs (${acc}%)`);
          }
        }
      }
    }

    if (weakAreas.length > 0 && criteria.length === 0 && (row.percentage ?? 100) < 70) {
      criteria.push(`Low accuracy in ${weakAreas.join(", ")}`);
    }

    if (criteria.length > 0) {
      const highPriority = belowPass || (belowAvg && highUnanswered);
      const recommendedAction: SupportActionLabel = belowPass
        ? "Revision required"
        : highUnanswered
          ? "Faculty follow-up suggested"
          : "Additional practice recommended";

      supportCases.push({
        studentId: row.studentId,
        name: row.name,
        rollNumber: row.rollNumber,
        percentage: row.percentage,
        score: row.score,
        totalMarks: row.totalMarks,
        unansweredCount: row.skippedCount,
        questionCount: totalQCount,
        weakAreas,
        criteria,
        recommendedAction,
        priority: highPriority ? "high" : "medium",
      });
    }
  }
  supportCases.sort(
    (a, b) =>
      (a.priority === "high" ? 0 : 1) - (b.priority === "high" ? 0 : 1) ||
      (a.percentage ?? 101) - (b.percentage ?? 101) ||
      a.name.localeCompare(b.name),
  );

  // Traceable Faculty Insights & Recommendations (strictly derived from real exam data)
  const insights: ExamInsight[] = [];

  // 1. Weakest Topic (if topic tags exist) OR Weakest Authored Difficulty / Question Type
  if (topicIntelligence.metadataAvailable) {
    const weakTopics = topics.filter((t) => t.avgAccuracy !== null && t.avgAccuracy < 55);
    if (weakTopics.length > 0) {
      const w = weakTopics[0]!;
      insights.push({
        id: "weak-topic",
        category: "topic",
        severity: "high",
        observation: `Lowest performance observed in "${w.label}"`,
        supportingMetric: `${w.avgAccuracy}% avg accuracy across ${w.questionCount} ${w.questionCount === 1 ? "question" : "questions"} (${w.strugglingCount} struggling)`,
        explanation: `Students scored significantly lower on ${w.label} compared to other tested topics in ${exam.subject}.`,
        suggestedAction: `Schedule a focused 15–20 minute revision segment on ${w.label} with 2 worked examples before advancing to the next module.`,
      });
    }
  } else {
    const weakDiff = byDifficulty.find((d) => d.avgAccuracy !== null && d.avgAccuracy < 55);
    if (weakDiff) {
      insights.push({
        id: "weak-difficulty",
        category: "topic",
        severity: "medium",
        observation: `Lower accuracy on ${weakDiff.label.toLowerCase()} questions`,
        supportingMetric: `${weakDiff.avgAccuracy}% avg accuracy across ${weakDiff.questionCount} Qs (${weakDiff.strugglingCount} below 50%)`,
        explanation: `This question tier produced the lowest batch accuracy. Note: per-question topic tags are not yet configured on this exam.`,
        suggestedAction: `Review the missed ${weakDiff.label.toLowerCase()} questions in class and add topic tags to future exams to isolate exact syllabus gaps.`,
      });
    }
  }

  // 2. Difficult Questions
  const hardQs = questionsSortedByNeed.filter(
    (q) => q.observedDifficulty === "difficult" && q.evaluatedCount > 0,
  );
  if (hardQs.length > 0) {
    const topHard = hardQs.slice(0, 3);
    const worst = topHard[0]!;
    insights.push({
      id: "hard-questions",
      category: "question",
      severity: "high",
      observation: `${hardQs.length} ${hardQs.length === 1 ? "question showed" : "questions showed"} low accuracy (< ${thresholds.moderateMinAccuracy}%)`,
      supportingMetric: `${topHard.map((q) => `Q${q.n}: ${q.accuracyPercent}%`).join(" · ")} (${worst.incorrectCount} incorrect, ${worst.unansweredCount} unanswered)`,
      explanation: worst.mostWrongOption
        ? `On Q${worst.n}, option ${worst.mostWrongOption.id} was picked by ${worst.mostWrongOption.count} students (${worst.mostWrongOption.percent}%), pointing to a shared misconception.`
        : `Multiple students either answered incorrectly or left these questions blank.`,
      suggestedAction: `Open your next ${exam.subject} session by walking through ${topHard.map((q) => `Q${q.n}`).join(", ")} and clarifying why the distractor options fail.`,
    });
  } else if (summary.gradedCount > 0) {
    insights.push({
      id: "strong-questions",
      category: "strength",
      severity: "positive",
      observation: `No question fell into the difficult band (< ${thresholds.moderateMinAccuracy}% accuracy)`,
      supportingMetric: `${summary.avgScore}% average · ${summary.passRate}% pass rate (${summary.gradedCount} graded)`,
      explanation: `Batch accuracy stayed consistently at or above moderate across every evaluated question.`,
      suggestedAction: `Maintain momentum and introduce one applied or edge-case challenge in the next ${exam.subject} assessment.`,
    });
  }

  // 3. Student Support
  if (supportCases.length > 0) {
    const highRiskCount = supportCases.filter((c) => c.priority === "high").length;
    insights.push({
      id: "student-support",
      category: "support",
      severity: highRiskCount > 0 ? "high" : "medium",
      observation: `${supportCases.length} ${supportCases.length === 1 ? "student meets" : "students meet"} academic support criteria`,
      supportingMetric: `${summary.failCount} below pass · ${supportCases.length} of ${summary.gradedCount} graded flagged for support`,
      explanation: `Students in the support list scored below the passing threshold, trailed the batch average by 15+ points, or left 25%+ of questions unanswered.`,
      suggestedAction: `Send tailored post-exam revision feedback via CodeCitadel and arrange brief 1-on-1 check-ins for the ${highRiskCount || supportCases.length} highest-priority learners.`,
    });
  }

  // 4. Completion Time / Pacing
  if (summary.avgTimeSeconds !== null && exam.duration > 0) {
    const avgMin = Math.round(summary.avgTimeSeconds / 60);
    const ratio = summary.avgTimeSeconds / (exam.duration * 60);
    if (ratio < 0.45) {
      insights.push({
        id: "pacing-fast",
        category: "pacing",
        severity: "medium",
        observation: `Most students finished well ahead of the ${exam.duration}-minute limit`,
        supportingMetric: `Avg completion ${avgMin}m (${Math.round(ratio * 100)}% of ${exam.duration}m across ${timedSubmissions.length} submitted)`,
        explanation: `Very rapid completion can indicate either strong familiarity or rushing without reviewing answers.`,
        suggestedAction: `Remind students to double-check tricky answers before submitting, or include 1–2 multi-step scenario questions next time.`,
      });
    } else if (ratio > 0.85) {
      insights.push({
        id: "pacing-tight",
        category: "pacing",
        severity: "medium",
        observation: `Students used nearly the full ${exam.duration}-minute window`,
        supportingMetric: `Avg completion ${avgMin}m (${Math.round(ratio * 100)}% of ${exam.duration}m across ${timedSubmissions.length} submitted)`,
        explanation: `High time utilization paired with unanswered questions suggests time pressure near the end of the paper.`,
        suggestedAction: `Review question length and consider adding 5–10 minutes or slightly fewer items for similar multi-step papers.`,
      });
    }
  }

  // 5. Pending Evaluation or Missing Participation
  if (summary.pendingReviewCount > 0 || summary.notTakenCount > 0) {
    insights.push({
      id: "participation-pending",
      category: "participation",
      severity: "medium",
      observation:
        summary.pendingReviewCount > 0
          ? `${summary.pendingReviewCount} submitted ${summary.pendingReviewCount === 1 ? "paper awaits" : "papers await"} manual evaluation`
          : `${summary.notTakenCount} registered ${summary.notTakenCount === 1 ? "student has" : "students have"} not taken this exam`,
      supportingMetric: [
        summary.registeredCount !== null && `${summary.submittedCount}/${summary.registeredCount} submitted`,
        summary.pendingReviewCount > 0 && `${summary.pendingReviewCount} pending marking`,
        summary.notTakenCount > 0 && `${summary.notTakenCount} not taken`,
      ]
        .filter(Boolean)
        .join(" · "),
      explanation: `Pending evaluations are excluded from score averages and rankings so incomplete papers never distort batch metrics.`,
      suggestedAction:
        summary.pendingReviewCount > 0
          ? `Complete manual grading for pending papers so final averages and student report cards reflect the full cohort.`
          : `Follow up with absent students to clarify whether they need a makeup slot or technical assistance.`,
    });
  }

  // Integrity event type breakdown across all canonical attempts
  const globalEventMap = new Map<string, { count: number; students: Set<string> }>();
  let totalMeaningfulEvents = 0;
  for (const a of canonicalAttempts) {
    const sid = String(a.studentId);
    const evs = (eventsByAttempt.get(String(a._id)) ?? []).filter((e) => e.type !== "returned");
    for (const ev of evs) {
      totalMeaningfulEvents++;
      const entry = globalEventMap.get(ev.type);
      if (entry) {
        entry.count++;
        entry.students.add(sid);
      } else {
        globalEventMap.set(ev.type, { count: 1, students: new Set([sid]) });
      }
    }
  }
  const eventBreakdown = [...globalEventMap.entries()]
    .map(([type, data]) => ({
      type,
      label: isSignal(type) ? SIGNALS[type].label : type,
      count: data.count,
      studentsAffected: data.students.size,
    }))
    .sort((a, b) => b.count - a.count);

  integrityRecords.sort(
    (a, b) =>
      (a.reviewStatus === "review_required" ? 0 : 1) - (b.reviewStatus === "review_required" ? 0 : 1) ||
      b.riskScore - a.riskScore ||
      b.eventCount - a.eventCount ||
      a.name.localeCompare(b.name),
  );

  const integrity: ExamIntegrityAnalytics = {
    monitoringLevel: exam.monitoringLevel,
    totalEvents: totalMeaningfulEvents,
    attemptsEvaluated: canonicalAttempts.length,
    noFlagsCount: Math.max(0, noFlagsCount),
    monitorNoticeCount,
    reviewRequiredCount,
    eventBreakdown,
    records: integrityRecords,
  };

  return {
    summary,
    distribution,
    timeDistribution,
    questions: questionAnalytics,
    questionsSortedByNeed,
    topicIntelligence,
    insights,
    supportCases,
    integrity,
    students: studentRows,
    thresholds,
  };
}
