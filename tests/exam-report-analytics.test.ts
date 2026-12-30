import { describe, expect, it } from "vitest";
import {
  assignCompetitionRanks,
  buildExamReportAnalytics,
  classifyObservedDifficulty,
  selectCanonicalAttempts,
  type AnalyticsExamMeta,
  type AnalyticsQuestionInput,
  type AnalyticsStudentMeta,
} from "@/lib/exam-report-analytics";

const BASE_EXAM: AnalyticsExamMeta = {
  id: "e1",
  title: "SQL Fundamentals Mid-Term",
  subject: "SQL",
  duration: 40,
  totalMarks: 10,
  passingMarks: 5,
  examType: "classroom",
  modules: ["SELECT", "GROUP BY"],
  monitoringLevel: "standard",
};

const QUESTIONS: AnalyticsQuestionInput[] = [
  {
    _id: "q1",
    question: "Which clause filters rows before grouping?",
    questionType: "text",
    options: [
      { id: "A", text: "WHERE" },
      { id: "B", text: "HAVING" },
      { id: "C", text: "ORDER BY" },
    ],
    correctAnswer: "A",
    marks: 2,
    difficulty: "easy",
    topic: "SELECT & Filtering",
  },
  {
    _id: "q2",
    question: "Which clause filters aggregated groups?",
    questionType: "text",
    options: [
      { id: "A", text: "WHERE" },
      { id: "B", text: "HAVING" },
      { id: "C", text: "LIMIT" },
    ],
    correctAnswer: "B",
    marks: 3,
    difficulty: "medium",
    topic: "GROUP BY & HAVING",
  },
  {
    _id: "q3",
    question: "Write a query returning department counts.",
    questionType: "practical",
    options: [],
    marks: 5,
    difficulty: "hard",
    topic: "GROUP BY & HAVING",
  },
];

const STUDENTS: AnalyticsStudentMeta[] = [
  { id: "s1", name: "Aarav Sharma", rollNumber: "SQL-01", email: "a@x.in", batchNames: ["SQL Evening"], primaryBatchId: "b1" },
  { id: "s2", name: "Bhavna Patel", rollNumber: "SQL-02", email: "b@x.in", batchNames: ["SQL Evening"], primaryBatchId: "b1" },
  { id: "s3", name: "Chirag Verma", rollNumber: "SQL-03", email: "c@x.in", batchNames: ["SQL Evening"], primaryBatchId: "b1" },
  { id: "s4", name: "Divya Nair", rollNumber: "SQL-04", email: "d@x.in", batchNames: ["SQL Evening"], primaryBatchId: "b1" },
  { id: "s5", name: "Eshan Roy", rollNumber: "SQL-05", email: "e@x.in", batchNames: ["SQL Evening"], primaryBatchId: "b1" },
];

describe("exam report analytics engine", () => {
  it("deduplicates multiple attempts per student and assigns competition ranks on ties", () => {
    const canonical = selectCanonicalAttempts([
      { _id: "a1", studentId: "s1", status: "submitted", score: 5, totalMarks: 10, percentage: 50, attemptNo: 1 },
      { _id: "a2", studentId: "s1", status: "submitted", score: 8, totalMarks: 10, percentage: 80, attemptNo: 2 },
      { _id: "a3", studentId: "s2", status: "submitted", score: 8, totalMarks: 10, percentage: 80, attemptNo: 1 },
      { _id: "a4", studentId: "s3", status: "submitted", score: 4, totalMarks: 10, percentage: 40, attemptNo: 1 },
    ]);
    expect(canonical.size).toBe(3);
    expect(canonical.get("s1")?._id).toBe("a2");

    const ranks = assignCompetitionRanks([
      { studentId: "s1", percentage: 80, score: 8, timeTaken: 600 },
      { studentId: "s2", percentage: 80, score: 8, timeTaken: 900 },
      { studentId: "s3", percentage: 40, score: 4, timeTaken: 500 },
    ]);
    expect(ranks.get("s1")).toBe(1);
    expect(ranks.get("s2")).toBe(1);
    expect(ranks.get("s3")).toBe(3);
  });

  it("separates registered, submitted, graded, pending, zero-mark, partial, and unanswered counts accurately", () => {
    const res = buildExamReportAnalytics({
      exam: BASE_EXAM,
      questions: QUESTIONS,
      rosterIds: new Set(["s1", "s2", "s3", "s4", "s5"]),
      students: STUDENTS,
      attempts: [
        // s1: 10/10 (100%)
        {
          _id: "att1",
          studentId: "s1",
          status: "submitted",
          score: 10,
          totalMarks: 10,
          percentage: 100,
          timeTaken: 900,
          attemptNo: 1,
          answers: [
            { questionId: "q1", selectedAnswer: "A", isCorrect: true, marksEarned: 2 },
            { questionId: "q2", selectedAnswer: "B", isCorrect: true, marksEarned: 3 },
            { questionId: "q3", submittedCode: "SELECT dept, COUNT(*) ...", isCorrect: true, marksEarned: 5 },
          ],
        },
        // s2: partial credit on practical (5/10 = 50%, passed!)
        {
          _id: "att2",
          studentId: "s2",
          status: "submitted",
          score: 5,
          totalMarks: 10,
          percentage: 50,
          timeTaken: 1500,
          attemptNo: 1,
          answers: [
            { questionId: "q1", selectedAnswer: "A", isCorrect: true, marksEarned: 2 },
            { questionId: "q2", selectedAnswer: "A", isCorrect: false, marksEarned: 0 },
            { questionId: "q3", submittedCode: "SELECT dept FROM emp", isCorrect: false, marksEarned: 3 },
          ],
        },
        // s3: zero-mark attempt with 1 wrong + 2 unanswered (0/10 = 0%, failed — NOT treated as missing)
        {
          _id: "att3",
          studentId: "s3",
          status: "auto-submitted",
          score: 0,
          totalMarks: 10,
          percentage: 0,
          timeTaken: 2400,
          attemptNo: 1,
          answers: [
            { questionId: "q1", selectedAnswer: "B", isCorrect: false, marksEarned: 0 },
            { questionId: "q2", selectedAnswer: null, isCorrect: false, marksEarned: 0 },
            { questionId: "q3", submittedCode: "", isCorrect: false, marksEarned: 0 },
          ],
        },
        // s4: submitted but q3 pending manual review -> excluded from graded average & pass rate!
        {
          _id: "att4",
          studentId: "s4",
          status: "submitted",
          score: 2,
          totalMarks: 10,
          percentage: 20,
          timeTaken: 1200,
          attemptNo: 1,
          answers: [
            { questionId: "q1", selectedAnswer: "A", isCorrect: true, marksEarned: 2 },
            { questionId: "q2", selectedAnswer: "A", isCorrect: false, marksEarned: 0 },
            { questionId: "q3", submittedCode: "SELECT ...", isCorrect: false, marksEarned: 0, needsReview: true },
          ],
        },
        // s5: not taken!
      ],
      events: [
        { attemptId: "att3", type: "tab_hidden", at: "2026-12-30T10:00:00Z", durationMs: 8000 },
        { attemptId: "att3", type: "tab_hidden", at: "2026-12-30T10:05:00Z", durationMs: 6000 },
        { attemptId: "att3", type: "tab_hidden", at: "2026-12-30T10:10:00Z", durationMs: 12000 },
        { attemptId: "att3", type: "paste", at: "2026-12-30T10:12:00Z", durationMs: 0 },
      ],
    });

    // Population denominators
    expect(res.summary.registeredCount).toBe(5);
    expect(res.summary.participantCount).toBe(4);
    expect(res.summary.submittedCount).toBe(4);
    expect(res.summary.gradedCount).toBe(3); // s1, s2, s3 (s4 pending review excluded!)
    expect(res.summary.pendingReviewCount).toBe(1);
    expect(res.summary.notTakenCount).toBe(1);

    // Graded score math: (100 + 50 + 0) / 3 = 50% avg, 50% median, 2/3 passed = 67%
    expect(res.summary.avgScore).toBe(50);
    expect(res.summary.medianScore).toBe(50);
    expect(res.summary.highestScore).toBe(100);
    expect(res.summary.lowestScore).toBe(0);
    expect(res.summary.passCount).toBe(2);
    expect(res.summary.failCount).toBe(1);
    expect(res.summary.passRate).toBe(67);

    // Question q2 separates incorrect (2: s2 & s4 chose A) vs unanswered (1: s3 left blank) vs correct (1: s1 chose B)
    const q2 = res.questions.find((q) => q.id === "q2")!;
    expect(q2.correctCount).toBe(1);
    expect(q2.incorrectCount).toBe(2);
    expect(q2.unansweredCount).toBe(1);
    expect(q2.evaluatedCount).toBe(4);
    expect(q2.accuracyPercent).toBe(25);
    expect(q2.mostWrongOption?.id).toBe("A");
    expect(q2.mostWrongOption?.count).toBe(2);

    // Question q3 excludes pending review (s4) from evaluatedCount and preserves partial (s2)
    const q3 = res.questions.find((q) => q.id === "q3")!;
    expect(q3.pendingCount).toBe(1);
    expect(q3.evaluatedCount).toBe(3);
    expect(q3.correctCount).toBe(1);
    expect(q3.partialCount).toBe(1);
    expect(q3.unansweredCount).toBe(1);

    // Topic intelligence populated when questions carry real topic tags
    expect(res.topicIntelligence.metadataAvailable).toBe(true);
    expect(res.topicIntelligence.topics.length).toBe(2);
    expect(res.topicIntelligence.topics[0]!.label).toBe("GROUP BY & HAVING");

    // Integrity separated & accurate
    expect(res.integrity.reviewRequiredCount).toBe(1);
    expect(res.integrity.totalEvents).toBe(4);
    expect(res.integrity.records[0]!.studentId).toBe("s3");
    expect(res.integrity.records[0]!.reviewStatus).toBe("review_required");

    // Support cases flag s3 with transparent reasons
    expect(res.supportCases.some((c) => c.studentId === "s3" && c.recommendedAction === "Revision required")).toBe(true);
  });

  it("honestly reports missing topic metadata and supports custom difficulty thresholds", () => {
    const untagged = QUESTIONS.map((q) => ({ ...q, topic: undefined }));
    const res = buildExamReportAnalytics({
      exam: BASE_EXAM,
      questions: untagged,
      rosterIds: new Set(["s1"]),
      students: [STUDENTS[0]!],
      attempts: [],
      events: [],
    });

    expect(res.topicIntelligence.metadataAvailable).toBe(false);
    expect(res.topicIntelligence.topics).toHaveLength(0);
    expect(res.topicIntelligence.byDifficulty.length).toBe(3);
    expect(res.topicIntelligence.recommendedTaggingFields.length).toBeGreaterThan(0);

    expect(classifyObservedDifficulty(70, { easyMinAccuracy: 80, moderateMinAccuracy: 50 })).toBe("moderate");
    expect(classifyObservedDifficulty(70, { easyMinAccuracy: 65, moderateMinAccuracy: 40 })).toBe("easy");
    expect(classifyObservedDifficulty(null)).toBe("unrated");
  });
});
