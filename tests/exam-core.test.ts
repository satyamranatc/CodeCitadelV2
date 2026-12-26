import { describe, expect, it } from "vitest";
import { allDone, attemptsAllowed, AUTO_CLOSE_MS, canSeeAnswers, canStudentAccessExam, deadlineOf, effectiveCloseAt, examPhase, gradeAnswers, isOverdue, riskScore, seededShuffle, SUBMIT_GRACE_MS, tally } from "@/lib/exam-core";
import { parseRow } from "@/lib/question-import";

const now = Date.parse("2026-12-12T10:00:00Z");
const exam = { status: "published", startDate: "2026-12-12T09:00:00Z", endDate: "2026-12-12T12:00:00Z" };
const qs = [
  { _id: "1", questionType: "text", correctAnswer: "B", marks: 2, negativeMark: 0 },
  { _id: "2", questionType: "text", correctAnswer: "A", marks: 2, negativeMark: 1 },
  { _id: "3", questionType: "practical", marks: 5 },
];

describe("exam window", () => {
  it("moves through its phases and auto-closes after 36 hours", () => {
    expect(examPhase({ ...exam, status: "draft" }, now)).toBe("draft");
    expect(examPhase(exam, now - 2 * 3600e3)).toBe("upcoming");
    expect(examPhase(exam, now)).toBe("open");
    expect(examPhase(exam, now + 3 * 3600e3)).toBe("closed");
    const openNoEnd = { ...exam, endDate: null };
    const startMs = Date.parse(exam.startDate);
    expect(examPhase(openNoEnd, startMs + AUTO_CLOSE_MS - 1)).toBe("open");
    expect(examPhase(openNoEnd, startMs + AUTO_CLOSE_MS)).toBe("closed");
    expect(effectiveCloseAt(openNoEnd)).toBe(startMs + AUTO_CLOSE_MS);
    expect(effectiveCloseAt(exam)).toBe(Date.parse(exam.endDate));
    const self = { ...openNoEnd, selfPractice: true };
    expect(examPhase(self, startMs + 9e9)).toBe("open");
    expect(effectiveCloseAt(self)).toBeNull();
    expect(canSeeAnswers({ ...self, answerVisibility: "after-submit" }, "submitted", true, now)).toBe(true);
  });
  it("adds teacher-granted time to the deadline and allows only a short grace", () => {
    const d = deadlineOf({ startedAt: new Date(now), extraMinutes: 10 }, 30);
    expect(d).toBe(now + 40 * 60_000);
    expect(isOverdue(d, d + SUBMIT_GRACE_MS)).toBe(false);
    expect(isOverdue(d, d + SUBMIT_GRACE_MS + 1)).toBe(true);
  });
});

describe("answer key visibility", () => {
  it("is never shown during an attempt", () => {
    for (const answerVisibility of ["after-submit", "after-close", "never"] as const)
      expect(canSeeAnswers({ ...exam, answerVisibility }, "in-progress", false, now + 9e9)).toBe(false);
  });
  it("waits for closing when retakes are left", () => {
    expect(canSeeAnswers(exam, "submitted", true, now)).toBe(false);
    expect(canSeeAnswers(exam, "submitted", false, now)).toBe(true);
    expect(canSeeAnswers(exam, "submitted", true, now + 3 * 3600e3)).toBe(true);
  });
  it("honours after-close and never", () => {
    expect(canSeeAnswers({ ...exam, answerVisibility: "after-close" }, "submitted", false, now)).toBe(false);
    expect(canSeeAnswers({ ...exam, answerVisibility: "never" }, "submitted", false, now + 9e9)).toBe(false);
    // Closed, but someone who began late is still writing. A teacher can open the results all the same.
    const closed = { ...exam, answerVisibility: "after-close" as const, writing: true }, later = now + 3 * 3600e3;
    expect(canSeeAnswers(closed, "submitted", false, later)).toBe(false);
    expect(canSeeAnswers({ ...closed, writing: false }, "submitted", false, later)).toBe(true);
    expect(canSeeAnswers({ ...closed, answersOpen: true }, "submitted", false, later)).toBe(true);
  });
  it("keeps unlimited retakes for exams from the original site", () => expect(attemptsAllowed({})).toBe(Infinity));
});

describe("scoring", () => {
  it("applies negative marks to wrong answers but not skipped ones", () => {
    const graded = gradeAnswers([{ questionId: "1", selectedAnswer: "B" }, { questionId: "2", selectedAnswer: "C" }, { questionId: "3" }], qs);
    expect(tally(graded, qs)).toEqual({ score: 1, percentage: 11.11, correctCount: 1, wrongCount: 1, skippedCount: 1, pending: 0 });
  });
  it("never goes below zero", () =>
    expect(tally(gradeAnswers([{ questionId: "2", selectedAnswer: "C" }], qs), qs).score).toBe(0));
  it("holds coding answers for review instead of failing them", () => {
    const graded = gradeAnswers([{ questionId: "3", submittedCode: "print(1)" }], qs);
    expect(graded[0].needsReview).toBe(true);
    expect(tally(graded, qs)).toMatchObject({ pending: 1, wrongCount: 0 });
  });
  it("does not penalise partial credit", () =>
    expect(tally([{ questionId: "3", submittedCode: "x", marksEarned: 2, isCorrect: false }], qs, 1).score).toBe(2));
  it("keeps marks a teacher has set", () => {
    const [a] = gradeAnswers([{ questionId: "1", selectedAnswer: "A", marksEarned: 2, isCorrect: true, gradedBy: "teacher" }], qs);
    expect(a.marksEarned).toBe(2);
  });
});

describe("shuffle", () => {
  const items = Array.from({ length: 20 }, (_, i) => i);
  it("is stable per attempt, differs between attempts and loses nothing", () => {
    expect(seededShuffle(items, "a")).toEqual(seededShuffle(items, "a"));
    expect(seededShuffle(items, "a")).not.toEqual(seededShuffle(items, "b"));
    expect([...seededShuffle(items, "a")].sort((x, y) => x - y)).toEqual(items);
  });
});

describe("risk", () => {
  it("ignores lost connections, damps repeats and caps at 100", () => {
    expect(riskScore([{ type: "offline" }, { type: "offline" }])).toBe(0);
    expect(riskScore([{ type: "tab_hidden" }, { type: "tab_hidden" }])).toBeLessThan(24);
    expect(riskScore([{ type: "tab_hidden", durationMs: 60_000 }])).toBe(24);
    expect(riskScore(Array(500).fill({ type: "second_device" }))).toBe(100);
  });
});

describe("spreadsheet import", () => {
  const mcq = { Question: "2+2?", "Option A": "3", "Option B": "4", "Option C": "2", "Option D": "5" };
  it("reads answers by letter or text, and text beats position", () => {
    expect(parseRow({ ...mcq, "Correct Answer": "b" })).toMatchObject({ ok: true, question: { correctAnswer: "B" } });
    expect(parseRow({ ...mcq, "Correct Answer": "4" })).toMatchObject({ ok: true, question: { correctAnswer: "B" } });
  });
  it("reports an unknown answer instead of guessing A", () =>
    expect(parseRow({ ...mcq, "Correct Answer": "banana" })).toEqual({ ok: false, reason: 'answer "banana" matches no option' }));
  it("reads coding rows with test cases", () =>
    expect(parseRow({ "﻿Type": "practical", question: "Add", test_input_1: "1 2", test_output_1: "3" })).toMatchObject({ ok: true, question: { questionType: "practical", testCases: [{ input: "1 2", output: "3", isSample: true }] } }));
});

describe("results that open by themselves", () => {
  const now = Date.now(), ago = (m: number) => new Date(now - m * 60_000), base = { writing: 0, roster: 4, minutes: 30 };
  it("waits for everyone who started, and never for one early student alone", () => {
    expect(allDone({ ...base, started: [ago(1), ago(1), ago(1), ago(1)] }, now)).toBe(true);
    expect(allDone({ ...base, writing: 1, started: [ago(40), ago(40), ago(40), ago(40)] }, now)).toBe(false);
    expect(allDone({ ...base, started: [ago(40)] }, now)).toBe(false); // under half the class
    expect(allDone({ ...base, started: [ago(40), ago(5)] }, now)).toBe(false); // someone only just arrived
    expect(allDone({ ...base, started: [ago(40), ago(12)] }, now)).toBe(true);
    expect(allDone({ ...base, started: [ago(40), ago(12)], endDate: new Date(now + 1e6) }, now)).toBe(false); // the teacher's own closing time stands
  });
});

describe("exam visibility & access control", () => {
  const teacherA = "tA", teacherB = "tB", batch1 = "b1", batch2 = "b2";
  const classroomExam = { status: "published", examType: "classroom" as const, teacherId: teacherA, batches: [batch1] };
  const openExam = { status: "published", examType: "open" as const, teacherId: teacherA, batches: [] };
  const otherTeacherOpen = { status: "published", examType: "open" as const, teacherId: teacherB, batches: [] };
  const selfPracticeExam = { status: "published", examType: "open" as const, teacherId: teacherB, batches: [], selfPractice: true };

  it("blocks drafts for everyone", () => {
    expect(canStudentAccessExam({ ...openExam, status: "draft" }, { batchIds: [batch1], followingIds: [teacherA], teacherIdsOfBatches: [teacherA] })).toBe(false);
  });
  it("restricts Classroom Only exams to enrolled batches", () => {
    expect(canStudentAccessExam(classroomExam, { batchIds: [batch1], followingIds: [], teacherIdsOfBatches: [teacherA] })).toBe(true);
    expect(canStudentAccessExam(classroomExam, { batchIds: [batch2], followingIds: [teacherA], teacherIdsOfBatches: [teacherA] })).toBe(false);
  });
  it("allows Every Student exams only to followers or students in any of that teacher's classrooms", () => {
    // Unconnected student cannot access via ID or API
    expect(canStudentAccessExam(openExam, { batchIds: [batch2], followingIds: [], teacherIdsOfBatches: [teacherB] })).toBe(false);
    // Community follower can access
    expect(canStudentAccessExam(openExam, { batchIds: [], followingIds: [teacherA], teacherIdsOfBatches: [] })).toBe(true);
    // Student in any classroom managed by teacherA can access
    expect(canStudentAccessExam(openExam, { batchIds: [batch2], followingIds: [], teacherIdsOfBatches: [teacherA] })).toBe(true);
    // Cannot access another teacher's Every Student exam
    expect(canStudentAccessExam(otherTeacherOpen, { batchIds: [batch1], followingIds: [teacherA], teacherIdsOfBatches: [teacherA] })).toBe(false);
  });
  it("keeps platform self-practice progressive exams accessible to all learners", () => {
    expect(canStudentAccessExam(selfPracticeExam, { batchIds: [], followingIds: [], teacherIdsOfBatches: [] })).toBe(true);
  });
});
