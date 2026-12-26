import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { Attempt, AttemptArchive, Batch, Exam, MonitorEvent, Post, Question } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AttemptDoc } from "@/lib/types";
import { closeFinishedExams, finalize, openAttempt, pulse, submit, sweepOverdue } from "@/server/exams";
import { leaderboard } from "@/server/leaderboard";
import { monitorSnapshot } from "@/server/monitor";
import { attemptForPage, examResults } from "@/server/results";
import { vi } from "vitest";

vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const who = (role: ReadyUser["role"]): ReadyUser => ({ id: String(new Types.ObjectId()), name: role, email: `${role}@example.com`, photo: "", photoHidden: false, role, approved: true, rollNumber: "", className: "" });
const student = who("student"), outsider = who("student"), outsider2 = who("student"), teacher = who("teacher"), otherTeacher = who("teacher");
const A = "device-aaaa", B = "device-bbbb", idle = { signals: [], answers: [], current: 0 };
let examId: string, qid: string[];
const read = (id: string) => Attempt.findById(id).lean<AttemptDoc>();

async function makeExam(over: object = {}) {
  const batch = await Batch.create({ name: "T", code: String(Math.random()).slice(2, 8), teacherId: teacher.id, students: [student.id] });
  const exam = await Exam.create({ title: "T", teacherId: teacher.id, class: "T", subject: "S", duration: 10, startDate: new Date(Date.now() - 60_000), status: "published", examType: "classroom", batches: [batch._id], maxAttempts: 1, monitoring: "strict", totalMarks: 7, passingMarks: 3, ...over } as object) as unknown as { _id: Types.ObjectId };
  examId = String(exam._id);
  const qs = await Question.insertMany([
    { examId, question: "1+1", options: [{ id: "A", text: "1" }, { id: "B", text: "2" }], correctAnswer: "B", marks: 2, createdAt: new Date(1) },
    { examId, question: "code", questionType: "practical", marks: 5, testCases: [{ input: "1", output: "SECRET", isSample: false }, { input: "2", output: "shown", isSample: true }], createdAt: new Date(2) },
  ] as object[]);
  qid = qs.map((q) => String(q._id));
}
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); await mongoose.connection.db!.collection("attempts").createIndex({ studentId: 1, examId: 1 }, { unique: true }); });
beforeEach(() => makeExam());
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("the paper never carries the key or hidden test cases", async () => {
  const sent = JSON.stringify(await openAttempt(examId, student, A));
  expect(sent).not.toContain("SECRET"); expect(sent).not.toContain("correctAnswer"); expect(sent).toContain("shown");
});
test("a student outside the class can't open it", async () => { await expect(openAttempt(examId, outsider, A)).rejects.toThrow("isn't available"); });
test("answers save, then submitting grades them and queues code for marking", async () => {
  const p = await openAttempt(examId, student, A);
  await pulse(p.attemptId, student, { ...idle, deviceId: A, answers: [{ questionId: qid[0]!, selected: "B" }] });
  await submit(p.attemptId, student, { ...idle, deviceId: A, answers: [{ questionId: qid[1]!, code: "print(1)" }] });
  const a = (await read(p.attemptId))!;
  expect([a.status, a.score, a.totalMarks, a.correctCount]).toEqual(["submitted", 2, 7, 1]);
  expect(a.answers[1]!.needsReview).toBe(true);
  await pulse(p.attemptId, student, { ...idle, deviceId: A, answers: [{ questionId: qid[0]!, selected: "A" }] });
  expect((await read(p.attemptId))!.answers[0]!.selectedAnswer).toBe("B");
});
test("someone else's attempt can't be written to", async () => {
  const p = await openAttempt(examId, student, A);
  await expect(pulse(p.attemptId, outsider, { ...idle, deviceId: A })).rejects.toThrow("not found");
});
test("a second device takes over, is flagged, and the first stops saving", async () => {
  const p = await openAttempt(examId, student, A);
  await openAttempt(examId, student, B);
  expect(await pulse(p.attemptId, student, { ...idle, deviceId: A, answers: [{ questionId: qid[0]!, selected: "A" }] })).toEqual({ state: "moved" });
  expect((await read(p.attemptId))!.answers[0]!.selectedAnswer).toBeNull();
  expect(await MonitorEvent.countDocuments({ attemptId: p.attemptId, type: "second_device" })).toBe(1);
});
test("strict exams submit at the alert limit", async () => {
  await makeExam({ violationLimit: 2 });
  const p = await openAttempt(examId, student, A), s = { type: "tab_hidden", agoMs: 0, durationMs: 0, detail: "" };
  expect((await pulse(p.attemptId, student, { ...idle, deviceId: A, signals: [s] })).state).toBe("ok");
  expect(await pulse(p.attemptId, student, { ...idle, deviceId: A, signals: [s, { ...s, type: "made_up" }] })).toEqual({ state: "submitted", reason: "violations" });
});
test("leaving is counted by the server, and the fifth time ends the exam with the saved answers", async () => {
  await Exam.updateOne({ _id: examId }, { monitoring: "standard" });
  const p = await openAttempt(examId, student, A), left = (secondsAgo: number) => [{ type: "fullscreen_exit", agoMs: secondsAgo * 1000, durationMs: 0, detail: "" }, { type: "tab_hidden", agoMs: secondsAgo * 1000 - 300, durationMs: 0, detail: "" }];
  expect(p.leaves).toBe(0);
  await pulse(p.attemptId, student, { ...idle, deviceId: A, answers: [{ questionId: qid[0]!, selected: "B" }] });
  for (const [i, ago] of [50, 40, 30, 20].entries()) expect(await pulse(p.attemptId, student, { ...idle, deviceId: A, signals: left(ago) })).toMatchObject({ state: "ok", leaves: i + 1 });
  expect((await openAttempt(examId, student, A)).leaves).toBe(4);
  expect(await pulse(p.attemptId, student, { ...idle, deviceId: A, signals: left(10) })).toEqual({ state: "submitted", reason: "left" });
  const a = (await read(p.attemptId))!;
  expect([a.status, a.submitReason, a.score]).toEqual(["auto-submitted", "left", 2]);
  const { rows, stats } = await examResults((await Exam.findById(examId).lean())!);
  expect([rows[0]!.leaves, rows[0]!.reason, stats[0]!.wrong]).toEqual([5, "left", 0]);
});
test("nobody is sent out of an exam that isn't monitored", async () => {
  await Exam.updateOne({ _id: examId }, { monitoring: "off" });
  const p = await openAttempt(examId, student, A);
  for (const ago of [60, 50, 40, 30, 20, 10]) expect((await pulse(p.attemptId, student, { ...idle, deviceId: A, signals: [{ type: "tab_hidden", agoMs: ago * 1000, durationMs: 0, detail: "" }] })).state).toBe("ok");
});
test("time is enforced by the server, and abandoned attempts are closed", async () => {
  const p = await openAttempt(examId, student, A);
  await pulse(p.attemptId, student, { ...idle, deviceId: A, answers: [{ questionId: qid[0]!, selected: "B" }] });
  await Attempt.updateOne({ _id: p.attemptId }, { startedAt: new Date(Date.now() - 11 * 60_000) });
  await sweepOverdue((await Exam.findById(examId).lean())!);
  const a = (await read(p.attemptId))!;
  expect([a.status, a.submitReason, a.score, a.timeTaken]).toEqual(["auto-submitted", "time", 2, 600]);
});
test("extra time moves the deadline", async () => {
  const p = await openAttempt(examId, student, A);
  await Attempt.updateOne({ _id: p.attemptId }, { startedAt: new Date(Date.now() - 11 * 60_000), extraMinutes: 5 });
  expect((await pulse(p.attemptId, student, { ...idle, deviceId: A })).state).toBe("ok");
});
test("two clicks on start make one attempt", async () => {
  const r = await Promise.allSettled([openAttempt(examId, student, A), openAttempt(examId, student, A), openAttempt(examId, student, A)]);
  expect(r.some((x) => x.status === "fulfilled")).toBe(true);
  expect(await Attempt.countDocuments({ examId })).toBe(1);
});
test("submitting twice at once grades once", async () => {
  const p = await openAttempt(examId, student, A);
  expect((await Promise.all([finalize(p.attemptId, "student"), finalize(p.attemptId, "teacher")])).filter(Boolean)).toHaveLength(1);
});
test("one attempt means one; a retake keeps the earlier result", async () => {
  const p = await openAttempt(examId, student, A); await finalize(p.attemptId, "student");
  await expect(openAttempt(examId, student, A)).rejects.toThrow("used all your attempts");
  await Exam.updateOne({ _id: examId }, { maxAttempts: 2 });
  const second = await openAttempt(examId, student, A);
  expect(second.attemptId).not.toBe(p.attemptId);
  expect(await AttemptArchive.countDocuments({ _id: p.attemptId })).toBe(1);
  expect(await Attempt.countDocuments({ examId })).toBe(1);
});
test("results stay private, and the key stays hidden until the exam closes", async () => {
  await Exam.updateOne({ _id: examId }, { answerVisibility: "after-close" });
  await Batch.updateOne({ students: student.id, _id: (await Exam.findById(examId).lean())!.batches![0] }, { $push: { students: { $each: [outsider2.id, new Types.ObjectId()] } } });
  const p = await openAttempt(examId, student, A); await finalize(p.attemptId, "student");
  expect(await attemptForPage(p.attemptId, outsider)).toBeNull(); expect(await attemptForPage(p.attemptId, otherTeacher)).toBeNull();
  expect((await attemptForPage(p.attemptId, student))!.showKey).toBe(false);
  expect((await attemptForPage(p.attemptId, teacher))!.showKey).toBe(true);
  await Exam.updateOne({ _id: examId }, { status: "expired" });
  expect((await attemptForPage(p.attemptId, student))!.showKey).toBe(true);
});
test("results open by themselves once the whole class has submitted, and not before", async () => {
  await Exam.updateOne({ _id: examId }, { answerVisibility: "after-close", endDate: new Date(Date.now() + 1e7) });
  await Batch.updateOne({ _id: (await Exam.findById(examId).lean())!.batches![0] }, { $push: { students: outsider2.id } });
  const one = await openAttempt(examId, student, A), two = await openAttempt(examId, outsider2, B), status = async () => (await Exam.findById(examId).lean())!.status;
  await finalize(one.attemptId, "student"); expect(await status()).toBe("published"); expect((await attemptForPage(one.attemptId, student))!.showKey).toBe(false);
  await finalize(two.attemptId, "student"); expect(await status()).toBe("expired"); expect((await attemptForPage(one.attemptId, student))!.showKey).toBe(true);
});
test("after the closing time, answers wait for whoever began late and is still writing", async () => {
  await Exam.updateOne({ _id: examId }, { answerVisibility: "after-close", endDate: new Date(Date.now() + 1e7) });
  await Batch.updateOne({ _id: (await Exam.findById(examId).lean())!.batches![0] }, { $push: { students: { $each: [outsider2.id, new Types.ObjectId()] } } });
  const one = await openAttempt(examId, student, A), late = await openAttempt(examId, outsider2, B), shown = async () => (await attemptForPage(one.attemptId, student))!.showKey;
  await finalize(one.attemptId, "student"); await Exam.updateOne({ _id: examId }, { endDate: new Date(Date.now() - 1000) });
  expect(await shown()).toBe(false); expect((await attemptForPage(one.attemptId, teacher))!.showKey).toBe(true);
  await Exam.updateOne({ _id: examId }, { answersOpen: true }); expect(await shown()).toBe(true); // a teacher opened the results
  await Exam.updateOne({ _id: examId }, { answersOpen: false }); await finalize(late.attemptId, "student"); expect(await shown()).toBe(true);
});
test("a practice quiz with retakes never closes by itself", async () => {
  await Exam.updateOne({ _id: examId }, { answerVisibility: "after-close", maxAttempts: 0 });
  const p = await openAttempt(examId, student, A); await finalize(p.attemptId, "student");
  expect((await Exam.findById(examId).lean())!.status).toBe("published");
});
test("the monitor shows alerts, and the leaderboard only covers the viewer's classes", async () => {
  await mongoose.connection.db!.collection("users").insertOne({ _id: new Types.ObjectId(student.id), name: "Asha", email: "asha@example.com" }).catch(() => {});
  const p = await openAttempt(examId, student, A);
  await pulse(p.attemptId, student, { ...idle, deviceId: A, answers: [{ questionId: qid[0]!, selected: "B" }], signals: [{ type: "tab_hidden", agoMs: 0, durationMs: 0, detail: "" }, { type: "returned", agoMs: 0, durationMs: 90_000, detail: "" }, { type: "paste", agoMs: 0, durationMs: 0, detail: "x" }] });
  const row = (await monitorSnapshot((await Exam.findById(examId).lean())!)).rows[0]!;
  expect([row.name, row.state, row.answered, row.band]).toEqual(["Asha", "online", 1, "medium"]);
  await finalize(p.attemptId, "student");
  // An exam alone puts nobody on the board: it stands beside the points.
  expect((await leaderboard(student, undefined, "all")).rows).toEqual([]);
  await Post.create({ author: student.id, text: "Today I learnt about loops" } as object);
  const board = await leaderboard(student, undefined, "week");
  expect(board.rows).toMatchObject([{ name: "Asha", points: 5, community: 5, questions: 0 }]); expect(board.rows[0]!.exams).toBeGreaterThanOrEqual(1); expect(JSON.stringify(board)).not.toContain("@");
  expect((await leaderboard(outsider, undefined, "all")).rows).toEqual([]);
});

test("closing finished exams never touches a result, however old", async () => {
  const p = await openAttempt(examId, student, A);
  await submit(p.attemptId, student, { ...idle, deviceId: A, answers: [{ questionId: qid[0]!, selected: "B" }] });
  await Exam.updateOne({ _id: examId }, { startDate: new Date(Date.now() - 400 * 86_400_000), endDate: null });
  expect((await closeFinishedExams()).closed).toBeGreaterThan(0);
  await closeFinishedExams();
  expect((await Exam.findById(examId).lean())!.status).toBe("expired");
  expect((await read(p.attemptId))!.score).toBe(2);
  expect(await Question.countDocuments({ examId })).toBe(2);
});
