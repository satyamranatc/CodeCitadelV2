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
  recommendedAction: "Write to them" | "Give practice" | "Talk to them" | "Mark the paper";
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
      reason: `${q.mostWrongOption.count} students picked ${q.mostWrongOption.id} and only ${q.correctCount} picked the right answer. Check the words and the answer key.`,
    };
  }

  if (q.authoredDifficulty === "easy" && q.accuracyPercent < 40) {
    return {
      questionId: q.id,
      flagged: true,
      reason: `It was meant to be easy, but only ${q.accuracyPercent}% got it right. Check if the words are clear.`,
    };
  }

  const skipRate = q.unansweredCount / q.evaluatedCount;
  if (q.evaluatedCount >= 5 && skipRate > 0.35) {
    return {
      questionId: q.id,
      flagged: true,
      reason: `${Math.round(skipRate * 100)}% skipped it. Check if it is too long or not clear.`,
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
    /** Students can still start it. */
    open?: boolean;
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
          title: `They know the answers better than they write the code`,
          observation: `Choosing an answer goes well. Writing the code alone is still hard for many.`,
          evidence: [
            `Multiple choice: ${mcqAcc}% right`,
            `Coding: ${pracAcc}% right`,
          ],
          suggestedAction: `Write one program together from an empty page in the next ${exam.subject} class.`,
        });
      } else if (gap <= -15) {
        insights.push({
          id: "practical-stronger-than-mcq",
          source: "data",
          category: "format_gap",
          severity: "medium",
          title: `They write code better than they answer questions about it`,
          observation: `They can write it, but reading a question about it closely is still hard for many.`,
          evidence: [
            `Coding: ${pracAcc}% right`,
            `Multiple choice: ${mcqAcc}% right`,
          ],
          suggestedAction: `Read a few short programs together and ask what each one prints.`,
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
        title: `${topWeak.map((t) => t.label).join(" and ")} ${topWeak.length === 1 ? "needs" : "need"} another look`,
        observation: `${topWeak[0]!.strugglingCount} ${topWeak[0]!.strugglingCount === 1 ? "student" : "students"} got less than half of ${topWeak[0]!.label} right. No topic went worse.`,
        evidence: topWeak.map((t) => `${t.label}: ${t.avgAccuracy}% right`),
        suggestedAction: `Start the next class with ${topWeak[0]!.label}: two examples on the board, then one quick question for everybody.`,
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
        title: `${weakDiff.label}: only ${weakDiff.avgAccuracy}% right`,
        observation: `${weakDiff.strugglingCount} ${weakDiff.strugglingCount === 1 ? "student" : "students"} got less than half of them right.`,
        evidence: [
          `${weakDiff.questionCount} ${weakDiff.questionCount === 1 ? "question" : "questions"}`,
          `${weakDiff.evaluatedResponses} ${weakDiff.evaluatedResponses === 1 ? "answer" : "answers"} marked`,
        ],
        suggestedAction: `Solve the hardest two together in class, one step at a time.`,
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
      title: `${unexpectedlyHard.length} easy ${unexpectedlyHard.length === 1 ? "question was" : "questions were"} not so easy`,
      observation: `Either the words are not clear, or many understood the idea the wrong way.`,
      evidence: sample.map((q) => `Question ${q.n}: ${q.accuracyPercent}% right`),
      suggestedAction: `Ask the class what they understood in ${sample.length === 1 ? "question" : "questions"} ${sample.map((q) => q.n).join(", ")}. Then you know if it was the words or the idea.`,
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
      title: `Most students missed ${hardQs.length} ${hardQs.length === 1 ? "question" : "questions"}`,
      observation: worst.mostWrongOption
        ? `In question ${worst.n}, ${worst.mostWrongOption.count} ${worst.mostWrongOption.count === 1 ? "student" : "students"} picked the same wrong answer, ${worst.mostWrongOption.id}.`
        : `Question ${worst.n}: ${worst.incorrectCount} wrong and ${worst.unansweredCount} skipped, in ${worst.evaluatedCount} papers.`,
      evidence: topHard.map((q) => `Question ${q.n}: ${q.accuracyPercent}% right`),
      suggestedAction: `Start the next ${exam.subject} class with ${topHard.length === 1 ? "question" : "questions"} ${topHard.map((q) => q.n).join(", ")}. Go through them slowly, one step at a time.`,
    });
  } else if (summary.gradedCount > 0) {
    insights.push({
      id: "solid-batch-mastery",
      source: "data",
      category: "strength",
      severity: "positive",
      title: `No question was too hard for the class`,
      observation: `The hardest one was still right in ${Math.min(...questions.flatMap((q) => q.accuracyPercent ?? []), 100)}% of the papers.`,
      evidence: [
        `Class average: ${summary.avgScore}%`,
        `${summary.passCount} of ${summary.gradedCount} passed`,
      ],
      suggestedAction: `Add one harder question next time, for those who found this easy.`,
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
          title: `The second half went worse`,
          observation: `From question ${mid + 1} on, far fewer answers were right. They may have run out of time, or the later topics are harder.`,
          evidence: [
            `Questions 1 to ${mid}: ${firstAcc}% right`,
            `Questions ${mid + 1} to ${questions.length}: ${secondAcc}% right, ${secondSkipRate}% skipped`,
          ],
          suggestedAction: `Ask them if the time was enough. If many skipped the end, give 5 to 10 minutes more next time.`,
        });
      }
    }
  }

  // 6. Pending Evaluations / Participation Denominator Notice
  // While the exam is open nobody has missed it: those who haven't started still can.
  const absent = exam.open ? 0 : summary.notTakenCount;
  if (summary.pendingReviewCount > 0 || absent > 0) {
    insights.push({
      id: "evaluation-participation-status",
      source: "data",
      category: "participation",
      severity: summary.pendingReviewCount > 0 ? "high" : "medium",
      title:
        summary.pendingReviewCount > 0
          ? `${summary.pendingReviewCount} ${summary.pendingReviewCount === 1 ? "paper is" : "papers are"} waiting for your marks`
          : `${absent} ${absent === 1 ? "student" : "students"} didn’t take the exam`,
      observation:
        summary.pendingReviewCount > 0
          ? `Until then the average and the ranks count only ${summary.gradedCount} of ${summary.submittedCount} papers.`
          : `They don’t count in the average.`,
      evidence: [
        `${summary.gradedCount} of ${summary.submittedCount} papers marked`,
        ...(summary.registeredCount !== null ? [`${summary.submittedCount} of ${summary.registeredCount} students handed in`] : []),
        ...(absent > 0 && summary.pendingReviewCount > 0 ? [`${absent} didn’t take it`] : []),
      ],
      suggestedAction:
        summary.pendingReviewCount > 0
          ? `Mark them first. Then all the numbers here are final.`
          : `Ask them what happened. Some may need a second date.`,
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
      reasons.push(`${Math.abs(trend.deltaFromPriorAvg)} points less than in earlier ${exam.subject} exams`);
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
          ? "Give practice"
          : sc.recommendedAction === "Talk to them"
            ? "Talk to them"
            : "Write to them",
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
        reasons: [`${row.needsReviewCount} ${row.needsReviewCount === 1 ? "answer" : "answers"} to mark`],
        recommendedAction: "Mark the paper",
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
        reasons: [`Passed, but ${Math.abs(trend.deltaFromPriorAvg)} points less than in earlier ${exam.subject} exams`],
        recommendedAction: "Talk to them",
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
      title: `Mark ${summary.pendingReviewCount} ${summary.pendingReviewCount === 1 ? "paper" : "papers"}`,
      detail: `The average and the ranks are final after that.`,
      evidence: `${summary.gradedCount} of ${summary.submittedCount} are marked`,
      kind: "grade_pending",
      href: firstPending?.attemptId ? `/attempts/${firstPending.attemptId}` : undefined,
    });
  }

  if (hardQs.length > 0) {
    const reviewNums = hardQs.slice(0, 4).map((q) => q.n);
    actions.push({
      id: "action-review-questions",
      priority: "high",
      title: `Go over ${reviewNums.length > 1 ? "questions" : "question"} ${reviewNums.join(", ")} in the next class`,
      detail: `Do it before anything new, so nobody carries the mistake along.`,
      evidence: hardQs
        .slice(0, 3)
        .map((q) => `Question ${q.n}: ${q.accuracyPercent}% right`)
        .join(", "),
      kind: "review_questions",
      questionNumbers: reviewNums,
    });
  }

  if (summary.failCount > 0) {
    actions.push({
      id: "action-contact-failed",
      priority: "high",
      title: `Write to ${summary.failCount} ${summary.failCount === 1 ? "student" : "students"} who did not pass`,
      detail: `A few kind words and a time for their doubts help most now.`,
      evidence: `They got less than ${exam.passingMarks} of ${exam.totalMarks} marks`,
      kind: "contact_students",
      targetAudience: "failed",
    });
  }

  if (primaryBatchId && (practicalQs.some((q) => (q.accuracyPercent ?? 100) < 55) || summary.failCount > 0)) {
    actions.push({
      id: "action-assign-practice",
      priority: "medium",
      title: `Give ${exam.batches[0]!.name} some ${exam.subject} practice`,
      detail: practicalQs.some((q) => (q.accuracyPercent ?? 100) < 55)
        ? `One short program about what went wrong in this exam is enough.`
        : `A small homework about the questions they missed is enough.`,
      evidence: "",
      kind: "assign_practice",
      href: `/classes/${primaryBatchId}/classwork`,
    });
  }

  if (absent > 0) {
    actions.push({
      id: "action-contact-absent",
      priority: "medium",
      title: `Ask ${absent} ${absent === 1 ? "student" : "students"} why they didn’t take it`,
      detail: `Maybe the time didn’t suit them, or something went wrong.`,
      evidence: `${absent} of ${summary.registeredCount ?? summary.participantCount} students`,
      kind: "contact_students",
      targetAudience: "not_taken",
    });
  }

  actions.push({
    id: "action-follow-up-quiz",
    priority: "normal",
    title: `Plan a short ${exam.subject} quiz`,
    detail: `In a week or two you see what stayed with them.`,
    evidence: history.length > 1 ? `You can compare it with ${history.length} exams` : `You can compare it with this one`,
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
