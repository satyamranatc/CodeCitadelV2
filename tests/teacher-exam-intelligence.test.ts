import { describe, expect, it } from "vitest";
import { buildExamReportAnalytics } from "@/lib/exam-report-analytics";
import {
  buildTeacherExamIntelligence,
  evaluateQuestionWording,
  summarizeMonitoringCategories,
} from "@/lib/teacher-exam-intelligence";

describe("teacher exam intelligence engine", () => {
  it("detects MCQ vs practical coding gap, wording candidates, monitoring breakdown, and next-class actions", () => {
    const questions = [
      {
        _id: "q1",
        question: "What does SELECT DISTINCT return?",
        questionType: "text",
        options: [
          { id: "A", text: "Unique rows" },
          { id: "B", text: "Sorted rows" },
          { id: "C", text: "Null rows" },
        ],
        correctAnswer: "A",
        marks: 2,
        difficulty: "easy",
      },
      {
        _id: "q2",
        question: "Which clause filters grouped rows?",
        questionType: "text",
        options: [
          { id: "A", text: "HAVING" },
          { id: "B", text: "WHERE" },
        ],
        correctAnswer: "A",
        marks: 2,
        difficulty: "easy",
      },
      {
        _id: "q3",
        question: "Write a SQL query to find top 3 departments by average salary.",
        questionType: "practical",
        marks: 6,
        difficulty: "hard",
      },
    ];

    const students = [
      { id: "s1", name: "Aarav", rollNumber: "STU-1", email: "a@x.com", batchNames: ["SQL 6:15 PM"], primaryBatchId: "b1" },
      { id: "s2", name: "Bhavna", rollNumber: "STU-2", email: "b@x.com", batchNames: ["SQL 6:15 PM"], primaryBatchId: "b1" },
      { id: "s3", name: "Chirag", rollNumber: "STU-3", email: "c@x.com", batchNames: ["SQL 6:15 PM"], primaryBatchId: "b1" },
      { id: "s4", name: "Diya", rollNumber: "STU-4", email: "d@x.com", batchNames: ["SQL 6:15 PM"], primaryBatchId: "b1" },
      { id: "s5", name: "Esha", rollNumber: "STU-5", email: "e@x.com", batchNames: ["SQL 6:15 PM"], primaryBatchId: "b1" },
    ];

    const attempts = [
      {
        _id: "a1",
        studentId: "s1",
        status: "submitted",
        score: 10,
        totalMarks: 10,
        percentage: 100,
        timeTaken: 900,
        answers: [
          { questionId: "q1", selectedAnswer: "A", isCorrect: true, marksEarned: 2 },
          { questionId: "q2", selectedAnswer: "A", isCorrect: true, marksEarned: 2 },
          { questionId: "q3", submittedCode: "SELECT ...", isCorrect: true, marksEarned: 6 },
        ],
      },
      {
        _id: "a2",
        studentId: "s2",
        status: "submitted",
        score: 2,
        totalMarks: 10,
        percentage: 20,
        timeTaken: 1100,
        answers: [
          { questionId: "q1", selectedAnswer: "A", isCorrect: true, marksEarned: 2 },
          { questionId: "q2", selectedAnswer: "B", isCorrect: false, marksEarned: 0 },
          { questionId: "q3", submittedCode: "SELECT *", isCorrect: false, marksEarned: 0 },
        ],
      },
      {
        _id: "a3",
        studentId: "s3",
        status: "submitted",
        score: 2,
        totalMarks: 10,
        percentage: 20,
        timeTaken: 1200,
        answers: [
          { questionId: "q1", selectedAnswer: "A", isCorrect: true, marksEarned: 2 },
          { questionId: "q2", selectedAnswer: "B", isCorrect: false, marksEarned: 0 },
          { questionId: "q3", submittedCode: "SELECT *", isCorrect: false, marksEarned: 0 },
        ],
      },
      {
        _id: "a4",
        studentId: "s4",
        status: "submitted",
        score: 2,
        totalMarks: 10,
        percentage: 20,
        timeTaken: 1300,
        answers: [
          { questionId: "q1", selectedAnswer: "A", isCorrect: true, marksEarned: 2 },
          { questionId: "q2", selectedAnswer: "B", isCorrect: false, marksEarned: 0 },
          { questionId: "q3", submittedCode: "", isCorrect: false, marksEarned: 0 },
        ],
      },
    ];

    const events = [
      { attemptId: "a2", type: "tab_hidden", at: "2026-12-31T10:05:00Z", durationMs: 4000 },
      { attemptId: "a2", type: "fullscreen_exit", at: "2026-12-31T10:06:00Z" },
      { attemptId: "a2", type: "copy", at: "2026-12-31T10:07:00Z" },
      { attemptId: "a3", type: "offline", at: "2026-12-31T10:08:00Z" },
      { attemptId: "a3", type: "window_blur", at: "2026-12-31T10:09:00Z" },
    ];

    const base = buildExamReportAnalytics({
      exam: {
        id: "e1",
        title: "SQL Quiz 2",
        subject: "SQL",
        duration: 30,
        totalMarks: 10,
        passingMarks: 4,
        examType: "classroom",
        monitoringLevel: "standard",
      },
      questions,
      attempts,
      events,
      students,
      rosterIds: new Set(["s1", "s2", "s3", "s4", "s5"]),
    });

    const intel = buildTeacherExamIntelligence({
      exam: {
        id: "e1",
        title: "SQL Quiz 2",
        subject: "SQL",
        duration: 30,
        passingMarks: 4,
        totalMarks: 10,
        batches: [{ id: "b1", name: "SQL 6:15 PM" }],
      },
      summary: base.summary,
      questions: base.questions,
      questionsSortedByNeed: base.questionsSortedByNeed,
      topicIntelligence: base.topicIntelligence,
      supportCases: base.supportCases,
      integrity: base.integrity,
      students: base.students,
      history: [],
      studentTrends: {
        s1: { studentId: "s1", priorCount: 1, priorAvg: 95, latestPriorScore: 95, deltaFromPriorAvg: 5, declining: false },
        s2: { studentId: "s2", priorCount: 1, priorAvg: 70, latestPriorScore: 70, deltaFromPriorAvg: -50, declining: true },
      },
    });

    // MCQ accuracy = 5/8 = 63%, Practical accuracy = 1/4 = 25% -> 38pt gap detected
    expect(intel.insights.some((i) => i.id === "mcq-vs-practical-gap")).toBe(true);
    // Q2 was Easy-authored and option B (3) beat right option A (1) -> flagged for wording review
    expect(intel.wordingSignals.q2?.flagged).toBe(true);
    expect(intel.wordingSignals.q1?.flagged).toBe(false);
    // Monitoring categories match exact counts
    const cats = summarizeMonitoringCategories(base.integrity);
    expect(cats.tabExits).toBe(1);
    expect(cats.fullscreenExits).toBe(1);
    expect(cats.outsideClicks).toBe(1);
    expect(cats.copyPasteEvents).toBe(1);
    expect(cats.connectionInterruptions).toBe(1);
    expect(cats.repeatedStudentsCount).toBe(1);
    // Actions include reviewing hard questions, contacting failed students, and following up absent
    expect(intel.actions.some((a) => a.kind === "review_questions")).toBe(true);
    expect(intel.actions.some((a) => a.kind === "contact_students" && a.targetAudience === "failed")).toBe(true);
    expect(intel.actions.some((a) => a.kind === "contact_students" && a.targetAudience === "not_taken")).toBe(true);
    // Declining student carries historical decline reason
    const bhavna = intel.attentionStudents.find((s) => s.studentId === "s2");
    expect(bhavna?.reasons.some((r) => r.startsWith("50 points less than in earlier"))).toBe(true);
  });

  it("does not automatically flag difficult questions as badly worded when evaluated count is small", () => {
    const sig = evaluateQuestionWording({
      id: "q9",
      n: 9,
      text: "Hard edge case",
      topic: null,
      questionType: "practical",
      authoredDifficulty: "hard",
      marks: 10,
      negativeMark: 0,
      practical: true,
      evaluatedCount: 8,
      correctCount: 2,
      partialCount: 2,
      incorrectCount: 4,
      unansweredCount: 0,
      pendingCount: 0,
      accuracyPercent: 25,
      wrongPercent: 75,
      observedDifficulty: "difficult",
      optionDistribution: [],
      mostWrongOption: null,
    });
    expect(sig.flagged).toBe(false);
  });
});
