/**
 * Pure Teaching Intelligence calculation layer built on top of `exam-report-analytics.ts`.
 * Computes question-type gaps, intended-vs-observed mismatches, wording review candidates,
 * pacing/fatigue drops, multi-exam student declines, monitoring categories, and concrete
 * next-class teacher actions — strictly from genuine exam data.
 */
import type {
  EnhancedStudentReportRow,
  ExamAnalyticsSummary,
  ExamIntegrityAnalytics,
  ExamQuestionAnalytics,
  ExamTopicIntelligence,
  StudentSupportCase,
} from "./exam-report-analytics";

export type InsightSource = "data" | "rule";

export interface TeachingInsightItem {
  id: string;
  source: InsightSource;
  category: "format_gap" | "topic" | "question" | "mismatch" | "pacing" | "support" | "participation" | "strength";
  severity: "high" | "medium" | "positive";
  title: string;
  observation: string;
  evidence: string[];
  suggestedAction: string;
}

export interface QuestionWordingSignal {
  questionId: string;
  flagged: boolean;
  reason: string;
}

export interface QuestionStudentList {
  questionId: string;
  missed: { studentId: string; attemptId: string; name: string; picked?: string }[];
  skipped: { studentId: string; attemptId: string; name: string }[];
  pending: { studentId: string; attemptId: string; name: string }[];
}

export interface HistoricalExamPoint {
  examId: string;
  title: string;
  subject: string;
  date: string;
  gradedCount: number;
  avgScore: number | null;
  passRate: number | null;
  mcqAccuracy: number | null;
  practicalAccuracy: number | null;
  isCurrent: boolean;
}

export interface StudentHistoricalTrend {
  studentId: string;
  priorCount: number;
  priorAvg: number;
  latestPriorScore: number;
  deltaFromPriorAvg: number;
  declining: boolean;
}

export interface MonitoringCategorySummary {
  tabExits: number;
  fullscreenExits: number;
  outsideClicks: number;
  copyPasteEvents: number;
  connectionInterruptions: number;
  repeatedStudentsCount: number;
}

export interface ClassroomActionItem {
  id: string;
  priority: "high" | "medium" | "normal";
  title: string;
  detail: string;
  evidence: string;
  kind: "grade_pending" | "review_questions" | "contact_students" | "assign_practice" | "follow_up_exam";
  href?: string;
  targetAudience?: "all" | "passed" | "failed" | "not_taken";
  questionNumbers?: number[];
}

export interface AttentionStudentCard {
  studentId: string;
  attemptId: string | null;
  name: string;
  rollNumber: string;
  photo?: string;
  primaryBatchId: string | null;
  percentage: number | null;
  score: number | null;
  totalMarks: number;
  status: EnhancedStudentReportRow["status"];
  reasons: string[];
  recommendedAction: "Contact student" | "Assign revision work" | "Schedule 1-on-1 check-in" | "Complete evaluation";
  priority: "high" | "medium";
  priorDelta: number | null;
}

export interface TeacherExamIntelligence {
  insights: TeachingInsightItem[];
  wordingSignals: Record<string, QuestionWordingSignal>;
  monitoringCategories: MonitoringCategorySummary;
  actions: ClassroomActionItem[];
  attentionStudents: AttentionStudentCard[];
  history: HistoricalExamPoint[];
  studentTrends: Record<string, StudentHistoricalTrend>;
}

/**
 * Flags a question for optional wording/clarity review ONLY when statistical signals
 * point to potential ambiguity rather than genuine difficulty:
 * 1) An Easy-authored question with <40% accuracy and >=4 evaluated answers.
 * 2) An MCQ where a single wrong option attracted strictly MORE students than the right answer (with >=4 evaluated).
 * 3) A question left unanswered by >35% of evaluated students (with >=5 evaluated).
 */
export function evaluateQuestionWording(q: ExamQuestionAnalytics): QuestionWordingSignal {
  if (q.evaluatedCount < 4 || q.accuracyPercent === null) {
    return { questionId: q.id, flagged: false, reason: "" };
  }

  if (
    !q.practical &&
    q.mostWrongOption &&
    q.mostWrongOption.count > q.correctCount &&
    q.mostWrongOption.count >= 3
  ) {
    return {
      questionId: q.id,
      flagged: true,
      reason: `Option ${q.mostWrongOption.id} (${q.mostWrongOption.count} students) outperformed the keyed answer (${q.correctCount}) — verify wording and key.`,
    };
  }

  if (q.authoredDifficulty === "easy" && q.accuracyPercent < 40) {
    return {
      questionId: q.id,
      flagged: true,
      reason: `Authored as Easy but only ${q.accuracyPercent}% answered correctly — check for unclear phrasing or prerequisite gap.`,
    };
  }

  const skipRate = q.unansweredCount / q.evaluatedCount;
  if (q.evaluatedCount >= 5 && skipRate > 0.35) {
    return {
      questionId: q.id,
      flagged: true,
      reason: `${Math.round(skipRate * 100)}% of students skipped this question — check if instructions or length slowed them down.`,
    };
  }

  return { questionId: q.id, flagged: false, reason: "" };
}

/** Computes grouped monitoring counts strictly from recorded MonitorEvents. */
export function summarizeMonitoringCategories(integrity: ExamIntegrityAnalytics): MonitoringCategorySummary {
  const countOf = (type: string) =>
    integrity.eventBreakdown.find((e) => e.type === type)?.count ?? 0;

  return {
    tabExits: countOf("tab_hidden"),
    fullscreenExits: countOf("fullscreen_exit"),
    outsideClicks: countOf("window_blur"),
    copyPasteEvents: countOf("copy") + countOf("paste") + countOf("large_insert"),
    connectionInterruptions: countOf("offline"),
    repeatedStudentsCount: integrity.records.filter((r) => r.eventCount >= 3 || r.leaves >= 3).length,
  };
}

/**
 * Computes Teaching Insights, Wording Checks, Attention Priorities, and Classroom Next Actions
 * strictly from actual exam analytics + optional historical records.
 */
export function buildTeacherExamIntelligence({
  exam,
  summary,
  questions,
  questionsSortedByNeed,
  topicIntelligence,
  supportCases,
  integrity,
  students,
  history,
  studentTrends,
}: {
  exam: {
    id: string;
    title: string;
    subject: string;
    duration: number;
    passingMarks: number;
    totalMarks: number;
    batches: { id: string; name: string }[];
  };
  summary: ExamAnalyticsSummary;
  questions: ExamQuestionAnalytics[];
  questionsSortedByNeed: ExamQuestionAnalytics[];
  topicIntelligence: ExamTopicIntelligence;
  supportCases: StudentSupportCase[];
  integrity: ExamIntegrityAnalytics;
  students: EnhancedStudentReportRow[];
  history: HistoricalExamPoint[];
  studentTrends: Record<string, StudentHistoricalTrend>;
}): TeacherExamIntelligence {
  const insights: TeachingInsightItem[] = [];
  const wordingSignals: Record<string, QuestionWordingSignal> = {};
  for (const q of questions) {
    wordingSignals[q.id] = evaluateQuestionWording(q);
  }

  // 1. Question-type accuracy gap (MCQs vs Practical coding questions)
  const mcqQs = questions.filter((q) => !q.practical && q.evaluatedCount > 0);
  const practicalQs = questions.filter((q) => q.practical && q.evaluatedCount > 0);
  if (mcqQs.length > 0 && practicalQs.length > 0) {
    const mcqEval = mcqQs.reduce((s, q) => s + q.evaluatedCount, 0);
    const mcqOk = mcqQs.reduce((s, q) => s + q.correctCount, 0);
    const pracEval = practicalQs.reduce((s, q) => s + q.evaluatedCount, 0);
    const pracOk = practicalQs.reduce((s, q) => s + q.correctCount, 0);
    if (mcqEval > 0 && pracEval > 0) {
      const mcqAcc = Math.round((mcqOk / mcqEval) * 100);
      const pracAcc = Math.round((pracOk / pracEval) * 100);
      const gap = mcqAcc - pracAcc;
      if (gap >= 15) {
        insights.push({
          id: "mcq-vs-practical-gap",
          source: "rule",
          category: "format_gap",
          severity: gap >= 25 ? "high" : "medium",
          title: `Students scored significantly higher on MCQs than practical ${exam.subject} tasks`,
          observation: `Conceptual recognition is stronger than hands-on execution (${gap}-point accuracy gap between objective questions and practical coding).`,
          evidence: [
            `MCQ accuracy: ${mcqAcc}% across ${mcqQs.length} ${mcqQs.length === 1 ? "question" : "questions"}`,
            `Practical coding accuracy: ${pracAcc}% across ${practicalQs.length} ${practicalQs.length === 1 ? "question" : "questions"}`,
          ],
          suggestedAction: `Run a live guided coding walkthrough in the next ${exam.subject} session focused on writing solutions from scratch before giving the next test.`,
        });
      } else if (gap <= -15) {
        insights.push({
          id: "practical-stronger-than-mcq",
          source: "data",
          category: "format_gap",
          severity: "medium",
          title: `Students performed stronger on practical coding than conceptual MCQs`,
          observation: `Students solved coding tasks more reliably than theory questions (${Math.abs(gap)}-point difference).`,
          evidence: [
            `Practical coding accuracy: ${pracAcc}% (${practicalQs.length} ${practicalQs.length === 1 ? "question" : "questions"})`,
            `MCQ accuracy: ${mcqAcc}% (${mcqQs.length} ${mcqQs.length === 1 ? "question" : "questions"})`,
          ],
          suggestedAction: `Review conceptual definitions, edge cases, and output-tracing questions where students chose distractor options.`,
        });
      }
    }
  }

  // 2. Weakest Topic (when topic metadata exists) OR Weakest Authored Difficulty
  if (topicIntelligence.metadataAvailable) {
    const weakTopics = topicIntelligence.topics.filter((t) => t.avgAccuracy !== null && t.avgAccuracy < 55);
    if (weakTopics.length > 0) {
      const topWeak = weakTopics.slice(0, 2);
      insights.push({
        id: "weak-topics",
        source: "rule",
        category: "topic",
        severity: (topWeak[0]!.avgAccuracy ?? 100) < 40 ? "high" : "medium",
        title: `Topic gap detected in ${topWeak.map((t) => t.label).join(" and ")}`,
        observation: `${topWeak[0]!.label} recorded the lowest accuracy across tagged syllabus topics, with ${topWeak[0]!.strugglingCount} ${topWeak[0]!.strugglingCount === 1 ? "student" : "students"} scoring below 50%.`,
        evidence: topWeak.map((t) => `${t.label}: ${t.avgAccuracy}% avg accuracy (${t.questionCount} Qs, ${t.strugglingCount} struggling)`),
        suggestedAction: `Dedicate the first 15 minutes of the next class to re-teaching ${topWeak[0]!.label} with two worked examples and a quick check-for-understanding poll.`,
      });
    }
  } else {
    const weakDiff = topicIntelligence.byDifficulty.find((d) => d.avgAccuracy !== null && d.avgAccuracy < 55);
    if (weakDiff) {
      insights.push({
        id: "weak-difficulty-band",
        source: "data",
        category: "topic",
        severity: weakDiff.avgAccuracy !== null && weakDiff.avgAccuracy < 40 ? "high" : "medium",
        title: `${weakDiff.label} averaged ${weakDiff.avgAccuracy}% accuracy`,
        observation: `${weakDiff.strugglingCount} ${weakDiff.strugglingCount === 1 ? "student" : "students"} scored below 50% on questions authored as ${weakDiff.label.toLowerCase()}.`,
        evidence: [
          `${weakDiff.label}: ${weakDiff.avgAccuracy}% accuracy across ${weakDiff.questionCount} questions`,
          `${weakDiff.evaluatedResponses} evaluated responses`,
        ],
        suggestedAction: `Walk through the lowest-accuracy items from this tier together in class and model step-by-step elimination.`,
      });
    }
  }

  // 3. Unexpectedly Difficult Questions (authored Easy, observed <45% OR shared distractor)
  const unexpectedlyHard = questionsSortedByNeed.filter(
    (q) => q.authoredDifficulty === "easy" && q.accuracyPercent !== null && q.accuracyPercent < 45 && q.evaluatedCount >= 3,
  );
  if (unexpectedlyHard.length > 0) {
    const sample = unexpectedlyHard.slice(0, 3);
    insights.push({
      id: "unexpectedly-difficult",
      source: "data",
      category: "mismatch",
      severity: "high",
      title: `${unexpectedlyHard.length} Easy-tagged ${unexpectedlyHard.length === 1 ? "question" : "questions"} performed far harder than expected`,
      observation: `Questions intended as foundational checks had low accuracy, pointing to either an unaddressed misconception or wording ambiguity.`,
      evidence: sample.map((q) => `Q${q.n} (Easy): ${q.accuracyPercent}% right (${q.incorrectCount} wrong, ${q.unansweredCount} skipped)`),
      suggestedAction: `Review Q${sample.map((q) => q.n).join(", Q")} early in the next class — check whether students misunderstood the prompt or the underlying rule.`,
    });
  }

  // 4. Hardest Questions & Shared Distractor Misconception
  const hardQs = questionsSortedByNeed.filter((q) => q.observedDifficulty === "difficult" && q.evaluatedCount > 0);
  if (hardQs.length > 0) {
    const topHard = hardQs.slice(0, 3);
    const worst = topHard[0]!;
    insights.push({
      id: "top-missed-questions",
      source: "rule",
      category: "question",
      severity: "high",
      title: `${hardQs.length} ${hardQs.length === 1 ? "question" : "questions"} fell below the 45% accuracy threshold`,
      observation: worst.mostWrongOption
        ? `On Q${worst.n}, ${worst.mostWrongOption.count} students (${worst.mostWrongOption.percent}%) selected the same wrong option (${worst.mostWrongOption.id}), indicating a shared misconception.`
        : `Q${worst.n} had ${worst.incorrectCount} incorrect and ${worst.unansweredCount} unanswered responses out of ${worst.evaluatedCount} graded papers.`,
      evidence: topHard.map((q) => `Q${q.n}: ${q.accuracyPercent}% right (${q.correctCount}/${q.evaluatedCount})`),
      suggestedAction: `Start the next ${exam.subject} class with a 10-minute review of Q${topHard.map((q) => q.n).join(", Q")} explaining why the common wrong answer fails.`,
    });
  } else if (summary.gradedCount > 0) {
    insights.push({
      id: "solid-batch-mastery",
      source: "data",
      category: "strength",
      severity: "positive",
      title: `Every evaluated question cleared the difficulty threshold`,
      observation: `No individual question dropped below 45% accuracy across ${summary.gradedCount} graded ${summary.gradedCount === 1 ? "submission" : "submissions"}.`,
      evidence: [
        `Batch average: ${summary.avgScore}% (Median: ${summary.medianScore ?? "—"}%)`,
        `Pass rate: ${summary.passRate}% (${summary.passCount} of ${summary.gradedCount})`,
      ],
      suggestedAction: `Introduce one applied multi-step problem in the next assessment to stretch top performers.`,
    });
  }

  // 5. Fatigue / Pacing Drop (First Half vs Second Half of Exam)
  if (questions.length >= 6 && summary.gradedCount >= 3) {
    const mid = Math.floor(questions.length / 2);
    const firstHalf = questions.slice(0, mid).filter((q) => q.evaluatedCount > 0);
    const secondHalf = questions.slice(mid).filter((q) => q.evaluatedCount > 0);
    const firstEval = firstHalf.reduce((s, q) => s + q.evaluatedCount, 0);
    const secondEval = secondHalf.reduce((s, q) => s + q.evaluatedCount, 0);
    if (firstEval > 0 && secondEval > 0) {
      const firstAcc = Math.round((firstHalf.reduce((s, q) => s + q.correctCount, 0) / firstEval) * 100);
      const secondAcc = Math.round((secondHalf.reduce((s, q) => s + q.correctCount, 0) / secondEval) * 100);
      const secondSkipRate = Math.round((secondHalf.reduce((s, q) => s + q.unansweredCount, 0) / secondEval) * 100);
      if (firstAcc - secondAcc >= 18) {
        insights.push({
          id: "second-half-drop",
          source: "data",
          category: "pacing",
          severity: "medium",
          title: `Accuracy dropped in the second half of the paper`,
          observation: `Students performed ${firstAcc - secondAcc} percentage points lower on Q${mid + 1}–Q${questions.length} compared to Q1–Q${mid}, suggesting either time pressure or tougher late topics.`,
          evidence: [
            `Q1–Q${mid} accuracy: ${firstAcc}%`,
            `Q${mid + 1}–Q${questions.length} accuracy: ${secondAcc}% (${secondSkipRate}% skipped)`,
          ],
          suggestedAction: `Check whether students ran short on time or struggled with later topics; consider adding 5–10 minutes if skips were concentrated near the end.`,
        });
      }
    }
  }

  // 6. Pending Evaluations / Participation Denominator Notice
  if (summary.pendingReviewCount > 0 || summary.notTakenCount > 0) {
    insights.push({
      id: "evaluation-participation-status",
      source: "data",
      category: "participation",
      severity: summary.pendingReviewCount > 0 ? "high" : "medium",
      title:
        summary.pendingReviewCount > 0
          ? `${summary.pendingReviewCount} submitted ${summary.pendingReviewCount === 1 ? "paper awaits" : "papers await"} manual evaluation`
          : `${summary.notTakenCount} registered ${summary.notTakenCount === 1 ? "student did" : "students did"} not participate`,
      observation:
        summary.pendingReviewCount > 0
          ? `Current averages and rankings reflect only the ${summary.gradedCount} fully graded submissions out of ${summary.submittedCount} submitted papers.`
          : `Absent students are excluded from score averages and pass-rate denominators.`,
      evidence: [
        `${summary.gradedCount} graded of ${summary.submittedCount} submitted`,
        ...(summary.registeredCount !== null ? [`${summary.submittedCount} of ${summary.registeredCount} registered submitted`] : []),
        ...(summary.notTakenCount > 0 ? [`${summary.notTakenCount} did not participate`] : []),
      ],
      suggestedAction:
        summary.pendingReviewCount > 0
          ? `Finish grading the pending coding responses so final class averages and student ranks are complete.`
          : `Check in with non-participating students to confirm if they need a make-up window.`,
    });
  }

  // 7. Build unified Students Requiring Attention (supportCases + multi-exam decliners + pending evaluations)
  const studentById = new Map(students.map((s) => [s.studentId, s]));
  const attentionMap = new Map<string, AttentionStudentCard>();

  for (const sc of supportCases) {
    const row = studentById.get(sc.studentId);
    const trend = studentTrends[sc.studentId];
    const reasons = [...sc.criteria];
    if (trend?.declining) {
      reasons.push(`Dropped ${Math.abs(trend.deltaFromPriorAvg)} pts from prior ${exam.subject} avg (${trend.priorAvg}%)`);
    }
    attentionMap.set(sc.studentId, {
      studentId: sc.studentId,
      attemptId: row?.attemptId ?? null,
      name: sc.name,
      rollNumber: sc.rollNumber,
      photo: row?.photo,
      primaryBatchId: row?.primaryBatchId ?? exam.batches[0]?.id ?? null,
      percentage: sc.percentage,
      score: sc.score,
      totalMarks: sc.totalMarks,
      status: row?.status ?? "failed",
      reasons,
      recommendedAction:
        sc.recommendedAction === "Needs revision"
          ? "Assign revision work"
          : sc.recommendedAction === "Talk to them"
            ? "Schedule 1-on-1 check-in"
            : "Contact student",
      priority: sc.priority,
      priorDelta: trend ? trend.deltaFromPriorAvg : null,
    });
  }

  // Add students showing multi-exam decline who passed this exam (so teachers spot early slips!)
  for (const row of students) {
    if (attentionMap.has(row.studentId)) continue;
    const trend = studentTrends[row.studentId];
    if (row.status === "pending_review") {
      attentionMap.set(row.studentId, {
        studentId: row.studentId,
        attemptId: row.attemptId,
        name: row.name,
        rollNumber: row.rollNumber,
        photo: row.photo,
        primaryBatchId: row.primaryBatchId ?? exam.batches[0]?.id ?? null,
        percentage: null,
        score: null,
        totalMarks: row.totalMarks,
        status: row.status,
        reasons: [`${row.needsReviewCount} ${row.needsReviewCount === 1 ? "answer awaits" : "answers await"} manual grading`],
        recommendedAction: "Complete evaluation",
        priority: "medium",
        priorDelta: trend ? trend.deltaFromPriorAvg : null,
      });
    } else if (row.status === "passed" && trend?.declining) {
      attentionMap.set(row.studentId, {
        studentId: row.studentId,
        attemptId: row.attemptId,
        name: row.name,
        rollNumber: row.rollNumber,
        photo: row.photo,
        primaryBatchId: row.primaryBatchId ?? exam.batches[0]?.id ?? null,
        percentage: row.percentage,
        score: row.score,
        totalMarks: row.totalMarks,
        status: row.status,
        reasons: [`Score dipped ${Math.abs(trend.deltaFromPriorAvg)} pts below their prior ${exam.subject} average (${trend.priorAvg}%)`],
        recommendedAction: "Schedule 1-on-1 check-in",
        priority: "medium",
        priorDelta: trend.deltaFromPriorAvg,
      });
    }
  }

  const attentionStudents = [...attentionMap.values()].sort(
    (a, b) =>
      (a.priority === "high" ? 0 : 1) - (b.priority === "high" ? 0 : 1) ||
      (a.percentage ?? 101) - (b.percentage ?? 101) ||
      a.name.localeCompare(b.name),
  );

  // 8. Classroom Action Center ("What Should I Do Next?")
  const actions: ClassroomActionItem[] = [];
  const primaryBatchId = exam.batches[0]?.id ?? null;

  if (summary.pendingReviewCount > 0) {
    const firstPending = students.find((s) => s.status === "pending_review" && s.attemptId);
    actions.push({
      id: "action-grade-pending",
      priority: "high",
      title: `Complete ${summary.pendingReviewCount} pending ${summary.pendingReviewCount === 1 ? "evaluation" : "evaluations"}`,
      detail: `Manual grading is holding back final averages and ranks for ${summary.pendingReviewCount} submitted ${summary.pendingReviewCount === 1 ? "paper" : "papers"}.`,
      evidence: `${summary.gradedCount} of ${summary.submittedCount} submitted papers graded`,
      kind: "grade_pending",
      href: firstPending?.attemptId ? `/attempts/${firstPending.attemptId}` : undefined,
    });
  }

  if (hardQs.length > 0) {
    const reviewNums = hardQs.slice(0, 4).map((q) => q.n);
    actions.push({
      id: "action-review-questions",
      priority: "high",
      title: `Review Question${reviewNums.length > 1 ? "s" : ""} ${reviewNums.join(", ")} in the next class`,
      detail: `Walk through the exact mistakes and common distractors from the lowest-accuracy items before introducing new material.`,
      evidence: hardQs
        .slice(0, 3)
        .map((q) => `Q${q.n} (${q.accuracyPercent}%)`)
        .join(" · "),
      kind: "review_questions",
      questionNumbers: reviewNums,
    });
  }

  if (summary.failCount > 0) {
    actions.push({
      id: "action-contact-failed",
      priority: "high",
      title: `Send supportive feedback to ${summary.failCount} ${summary.failCount === 1 ? "student" : "students"} who did not pass`,
      detail: `Share targeted revision notes and invite them for a short doubt-clearing session so they can recover quickly.`,
      evidence: `${summary.failCount} of ${summary.gradedCount} graded scored below ${exam.passingMarks}/${exam.totalMarks}`,
      kind: "contact_students",
      targetAudience: "failed",
    });
  }

  if (primaryBatchId && (practicalQs.some((q) => (q.accuracyPercent ?? 100) < 55) || summary.failCount > 0)) {
    actions.push({
      id: "action-assign-practice",
      priority: "medium",
      title: `Assign a targeted ${exam.subject} revision task in ${exam.batches[0]!.name}`,
      detail: practicalQs.some((q) => (q.accuracyPercent ?? 100) < 55)
        ? `Create a short hands-on coding exercise targeting the practical concepts missed in this exam.`
        : `Post a focused revision assignment or practice set covering the weak questions.`,
      evidence: `Links directly to ${exam.batches[0]!.name} Classwork`,
      kind: "assign_practice",
      href: `/classes/${primaryBatchId}/classwork`,
    });
  }

  if (summary.notTakenCount > 0) {
    actions.push({
      id: "action-contact-absent",
      priority: "medium",
      title: `Follow up with ${summary.notTakenCount} ${summary.notTakenCount === 1 ? "student" : "students"} who did not participate`,
      detail: `Check whether they missed the window due to schedule or technical issues.`,
      evidence: `${summary.notTakenCount} of ${summary.registeredCount ?? summary.participantCount} registered`,
      kind: "contact_students",
      targetAudience: "not_taken",
    });
  }

  actions.push({
    id: "action-follow-up-quiz",
    priority: "normal",
    title: `Schedule a short follow-up ${exam.subject} check-in quiz`,
    detail: `Verify that concepts reviewed after this exam have stuck in the next 1–2 weeks.`,
    evidence: history.length > 1 ? `${history.length} exams tracked in ${exam.subject} trend` : `Starts your ${exam.subject} trend line`,
    kind: "follow_up_exam",
    href: "/exams/new",
  });

  return {
    insights,
    wordingSignals,
    monitoringCategories: summarizeMonitoringCategories(integrity),
    actions,
    attentionStudents,
    history,
    studentTrends,
  };
}
