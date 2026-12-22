import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { forgetFull } from "@/lib/ai";
import { Attempt, Exam, Feedback, Member, Question } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { FeedbackDoc } from "@/lib/types";
import { openAttempt, recompute, submit } from "@/server/exams";
import { beginFeedback, feedbackFor } from "@/server/feedback";
import { reportFor } from "@/server/report";
import { attemptForPage } from "@/server/results";

const jobs: Promise<unknown>[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => { jobs.push(Promise.resolve(f())); } }));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri; process.env.GROQ_API_KEY = "test"; delete process.env.GEMINI_API_KEY;

const who = (role: ReadyUser["role"]): ReadyUser => ({ id: String(new Types.ObjectId()), name: "SECRET NAME", email: "secret@example.com", photo: "", photoHidden: false, role, approved: true, rollNumber: "", className: "" });
let student: ReadyUser, examId: string; const other = who("student"), teacher = who("teacher"), idle = { deviceId: "device-aaaa", signals: [], answers: [], current: 0 };
const good = { summary: "You know the basics of lists.", goodAt: ["You know len."], topics: [{ name: "Lists", questions: [1, 2, 3] }], mistakes: [{ question: 2, whatHappened: "Mixed up", remember: "Count from zero" }], roadmap: [{ title: "Lists", what: "Index", practice: "Print item 0", days: 2 }, { title: "Loops", what: "For", practice: "Print 1 to 5", days: 2 }], nextGoal: "Get 2 right" };
const reply = (body: unknown) => Response.json({ choices: [{ message: { content: typeof body === "string" ? body : JSON.stringify(body) } }] });
const ai = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
vi.stubGlobal("fetch", ai);
const settle = async () => { while (jobs.length) await jobs.shift(); };
const see = async (id: string, u = student) => feedbackFor((await attemptForPage(id, u))!);
const start = async (id: string) => { await beginFeedback(id, student); await settle(); };

async function take(over: object = {}) {
  const exam = await Exam.create({ title: "T", teacherId: teacher.id, class: "T", subject: "Python", duration: 10, startDate: new Date(Date.now() - 60_000), status: "published", examType: "open", maxAttempts: 1, passingMarks: 1, answerVisibility: "after-submit", ...over } as object) as unknown as { _id: Types.ObjectId };
  examId = String(exam._id);
  const qs = await Question.insertMany([1, 2, 3].map((n) => ({ examId, question: `Q${n}`, options: [{ id: "A", text: "no" }, { id: "B", text: "KEYTEXT" }], correctAnswer: "B", marks: 1, createdAt: new Date(n) })) as object[]);
  const p = await openAttempt(examId, student, idle.deviceId);
  await submit(p.attemptId, student, { ...idle, answers: [{ questionId: String(qs[0]!._id), selected: "B" }, { questionId: String(qs[1]!._id), selected: "A" }] });
  return p.attemptId;
}
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
// An open exam is for students who follow its teacher.
beforeEach(async () => { forgetFull(); student = who("student"); await Member.create({ _id: student.id, following: [teacher.id] } as object); ai.mockReset(); ai.mockImplementation(async () => reply(good)); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("feedback is written once, saved, and shown to the student and the teacher only", async () => {
  const id = await take();
  expect((await see(id)).state).toBe("todo"); await start(id);
  const f = await see(id);
  expect(f.state).toBe("ready"); expect(f.content!.topics).toEqual([{ name: "Lists", right: 1, total: 3 }]); expect(f.content!.mistakes).toHaveLength(1);
  await start(id); expect(ai).toHaveBeenCalledTimes(1);
  expect((await see(id, teacher)).content!.summary).toBe(good.summary);
  await expect(beginFeedback(id, other)).rejects.toThrow(); await expect(beginFeedback(id, teacher)).rejects.toThrow();
  const sent = String(ai.mock.calls[0]![1].body); expect(sent).not.toContain("SECRET NAME"); expect(sent).not.toContain("secret@example.com");
});
test("two tabs at once make one request", async () => {
  const id = await take(); await Promise.all([beginFeedback(id, student), beginFeedback(id, student), beginFeedback(id, student)]); await settle();
  expect(ai).toHaveBeenCalledTimes(1); expect((await see(id)).state).toBe("ready");
});
test("a broken answer moves on to the next model", async () => {
  ai.mockImplementationOnce(async () => reply("{ not json")); const id = await take(); await start(id);
  expect(ai).toHaveBeenCalledTimes(2); expect((await see(id)).state).toBe("ready");
});
test("when the AI is down the student can try again, up to a limit", async () => {
  ai.mockImplementation(async () => new Response("broken", { status: 500 })); const id = await take(); await start(id);
  expect((await see(id)).state).toBe("failed");
  ai.mockImplementation(async () => reply(good)); await start(id); expect((await see(id)).state).toBe("ready");
  await Feedback.updateOne({ _id: id }, { status: "failed", tries: 6, startedAt: new Date(), content: null });
  await expect(beginFeedback(id, student)).rejects.toThrow("tomorrow"); expect((await see(id)).state).toBe("failed");
});
test("when the AI is full it waits, then carries on by itself", async () => {
  ai.mockImplementation(async () => new Response("full", { status: 429 })); const id = await take(); await start(id);
  expect((await see(id)).state).toBe("busy"); const asked = ai.mock.calls.length; await start(id); expect(ai).toHaveBeenCalledTimes(asked);
  await Feedback.updateOne({ _id: id }, { tries: 9, startedAt: new Date(Date.now() - 6 * 60_000) }); expect((await see(id)).state).toBe("todo");
  forgetFull(); // six minutes later there is room again
  ai.mockImplementation(async () => reply(good)); await start(id); expect((await see(id)).state).toBe("ready");
});
test("a writer that died is taken over, and its late answer is ignored", async () => {
  const id = await take(); let finish = () => {};
  ai.mockImplementationOnce(() => new Promise((ok) => { finish = () => ok(reply({ ...good, summary: "Late and old." })); }));
  await beginFeedback(id, student); await vi.waitFor(() => expect(ai).toHaveBeenCalledTimes(1)); const slow = jobs.splice(0); expect((await see(id)).state).toBe("working");
  await Feedback.updateOne({ _id: id }, { startedAt: new Date(Date.now() - 80_000) }); expect((await see(id)).state).toBe("failed");
  await start(id); finish(); await Promise.all(slow);
  expect((await see(id)).content!.summary).toBe(good.summary);
});
test("nothing is shown or written while the teacher holds the answers back", async () => {
  const id = await take({ answerVisibility: "after-close", endDate: new Date(Date.now() + 1e6) });
  expect((await see(id)).state).toBe("later"); await expect(beginFeedback(id, student)).rejects.toThrow("closes"); expect(ai).not.toHaveBeenCalled();
  await Exam.updateOne({ _id: examId }, { endDate: new Date(Date.now() - 1000) }); await start(id); expect((await see(id)).state).toBe("ready");
  await Exam.updateOne({ _id: examId }, { endDate: new Date(Date.now() + 1e6) }); expect(await see(id)).toEqual({ state: "later", content: null, at: null });
});
test("a quiz that can be retaken gets feedback without the key", async () => {
  const id = await take({ maxAttempts: 3 }); await start(id);
  expect(String(ai.mock.calls[0]![1].body)).not.toContain("KEYTEXT"); expect((await see(id)).content!.mistakes).toEqual([]);
  await openAttempt(examId, student, idle.deviceId);
  expect((await see(id)).content!.summary).toBe(good.summary); // the first attempt is now in the archive
});
test("new marks from the teacher make it write again, keeping the old one meanwhile", async () => {
  const id = await take(); await start(id);
  await Attempt.updateOne({ _id: id }, { $set: { "answers.1.marksEarned": 1, "answers.1.isCorrect": true } }); await recompute(id);
  const stale = await see(id); expect([stale.state, Boolean(stale.content)]).toEqual(["todo", true]);
  ai.mockImplementation(async () => new Response("", { status: 500 })); await start(id); expect((await see(id)).content).not.toBeNull();
  ai.mockImplementation(async () => reply(good)); await start(id); expect((await see(id)).content!.topics[0]!.right).toBe(2);
});
test("unmarked code waits, and an exam without questions has no feedback", async () => {
  const id = await take(); await Attempt.updateOne({ _id: id }, { $set: { "answers.0.needsReview": true } });
  expect((await see(id)).state).toBe("marking"); await expect(beginFeedback(id, student)).rejects.toThrow("marked");
  await Question.deleteMany({ examId }); expect((await see(id)).state).toBe("none");
});
test("the report card has history, feedback topics, and a class average only for real classes", async () => {
  const id = await take(); await start(id);
  const r = await reportFor(student);
  expect(r.rows[0]).toMatchObject({ id, subject: "Python", score: 1, total: 3, passed: true, correct: 1, wrong: 1, skipped: 1, feedback: true, classAverage: null });
  expect(r.topics.weak).toEqual([{ name: "Lists", subject: "Python", right: 1, total: 3 }]); expect((await reportFor(other)).rows).toEqual([]);
  const id2 = await take(); await Attempt.insertMany(Array.from({ length: 4 }, () => ({ studentId: new Types.ObjectId(), examId, status: "submitted", percentage: 80, startedAt: new Date() })) as object[]);
  expect((await reportFor(student)).rows.find((x) => x.id === id2)!.classAverage).toBe(71);
  await (Feedback.find({ student: student.id }).lean<FeedbackDoc[]>()).then((d) => expect(d).toHaveLength(1));
});
test("an exam left open after time ran out still reaches the report", async () => {
  const id = await take(); await Attempt.updateOne({ _id: id }, { status: "in-progress", submittedAt: null, startedAt: new Date(Date.now() - 60 * 60_000) });
  expect((await reportFor(student)).rows[0]).toMatchObject({ id, score: 1 });
});
