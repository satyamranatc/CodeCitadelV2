import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { forgetFull } from "@/lib/ai";
import { AethriaNote, Attempt, Batch, Block, Chat, ChatMessage, Course, CourseProgress, Exam, Feedback, Member, Question, RateLimit, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import { ensureAethria } from "@/server/aethria";
import { cheerCourse, cheerPath } from "@/server/aethria-notes";
import { openAttempt, submit } from "@/server/exams";
import { beginFeedback, finishExam, reportRecent } from "@/server/feedback";
import { chatOf, chatRows, chatWith } from "@/server/messages";
import { Journey, journeyId, pathOf } from "@/server/path";
import { chaptersOf, levelKey } from "@/lib/path/rules";

const jobs: Promise<unknown>[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => { jobs.push(Promise.resolve(f())); } }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/server/aethria-card", () => ({ CARD: { width: 10, height: 10 }, drawCard: async () => Buffer.from("picture") }));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri; process.env.GROQ_API_KEY = "test"; delete process.env.GEMINI_API_KEY;
const good = { summary: "You know the basics of lists.", goodAt: ["You know len."], topics: [{ name: "Lists", questions: [1, 2] }], mistakes: [{ question: 2, whatHappened: "Mixed up", remember: "Count from zero" }], roadmap: [{ title: "Lists", what: "Index", practice: "Print item 0", days: 2 }, { title: "Loops", what: "For", practice: "Print 1 to 5", days: 2 }], nextGoal: "Get 2 right" };
const ai = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(); vi.stubGlobal("fetch", ai);
const works = async () => Response.json({ choices: [{ message: { content: JSON.stringify(good) } }] }), settle = async () => { while (jobs.length) await jobs.shift(); };
const teacher = String(new Types.ObjectId()), idle = { deviceId: "device-aaaa", signals: [], answers: [], current: 0 };
const make = async (role = "student") => { const u = (await User.create({ name: "Asha Rao", email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }, id = String(u._id); await Member.create({ _id: id, following: [teacher] } as object); if (role === "student") await Batch.collection.insertOne({ name: "Python", code: id, students: [u._id] } as never); return { id, name: "Asha Rao", role } as ReadyUser; };
let asha: ReadyUser, bot = "";
const told = async (u = asha) => (await ChatMessage.find({ chat: chatOf(u.id, bot), from: bot }).sort({ _id: 1 }).lean<{ text: string }[]>()).map((m) => m.text);
async function exam(over: object = {}) {
  const e = await Exam.create({ title: "Lists test", teacherId: teacher, class: "T", subject: "Python", duration: 10, startDate: new Date(Date.now() - 60_000), status: "published", examType: "open", maxAttempts: 1, passingMarks: 1, answerVisibility: "after-submit", ...over } as object) as unknown as { _id: Types.ObjectId };
  await Question.insertMany([1, 2].map((n) => ({ examId: e._id, question: `Q${n}`, options: [{ id: "A", text: "no" }, { id: "B", text: "KEYTEXT" }], correctAnswer: "B", marks: 1, createdAt: new Date(n) })) as object[]); return String(e._id);
}
async function take(examId: string, u = asha) { const q = await Question.findOne({ examId }).sort({ createdAt: 1 }).lean<{ _id: Types.ObjectId }>(), p = await openAttempt(examId, u, idle.deviceId); await submit(p.attemptId, u, { ...idle, answers: [{ questionId: String(q!._id), selected: "B" }] }); return p.attemptId; }
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); bot = await ensureAethria(); });
beforeEach(async () => { forgetFull(); await Promise.all([RateLimit, Attempt, Exam, Feedback, AethriaNote].map((m) => (m as typeof Exam).deleteMany({}))); asha = await make(); ai.mockReset(); ai.mockImplementation(works); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("after an exam the student gets the result, the report and the plan, once", async () => {
  const id = await take(await exam()); await Promise.all([finishExam(id), finishExam(id)]); await beginFeedback(id, asha); await settle(); await finishExam(id);
  const all = await told(); expect(all).toHaveLength(3); expect(all[0]).toMatch(/1 of 2 marks \(50%\) in|with 1 of 2 marks \(50%\)/); expect(all[1]).toMatch(/Lists: 1 of 2 right/); expect(all[2]).toMatch(/Print item 0/);
  expect((await chatRows(asha))[0]).toMatchObject({ unread: 3, isNew: false }); expect(await chatWith(asha, bot)).toMatchObject({ shut: "", asking: false, ai: true }); expect(ai).toHaveBeenCalledTimes(1);
});
test("nothing is told before the exam closes, then everybody hears", async () => {
  const examId = await exam({ answerVisibility: "after-close" }), ravi = await make(), id = await take(examId); await take(examId, ravi); await finishExam(id); await settle();
  expect(await told()).toEqual([]); expect(ai).not.toHaveBeenCalled();
  await Exam.updateOne({ _id: examId }, { status: "expired" }); expect(await reportRecent({ exam: examId, until: Date.now() + 20_000 })).toBe(2); expect(await told()).toHaveLength(3); expect(await told(ravi)).toHaveLength(3);
});
test("hidden answers stay out of it, practice quizzes are quiet, and staff get nothing", async () => {
  const id = await take(await exam({ maxAttempts: 3 })); await finishExam(id); expect((await told()).join()).not.toMatch(/KEYTEXT|Question 2/); expect(await told()).toHaveLength(3);
  const other = await make(); await finishExam(await take(await exam({ selfPractice: true }), other)); expect(await told(other)).toEqual([]);
  const t = await make("teacher"); await cheerCourse(t.id, String(new Types.ObjectId())); expect(await told(t)).toEqual([]);
});
test("while the AI is busy nothing is sent, and half a day later the marks come without a report", async () => {
  ai.mockImplementation(async () => new Response("broken", { status: 500 })); const id = await take(await exam()); await finishExam(id); expect(await told()).toEqual([]);
  await Attempt.updateOne({ _id: id }, { submittedAt: new Date(Date.now() - 13 * 3600_000) }); await reportRecent({ until: Date.now() + 20_000 }); const all = await told(); expect(all).toHaveLength(1); expect(all[0]).toMatch(/1 right/);
});
test("someone who blocked Aethria, or was removed, is left alone", async () => {
  await Block.create({ _id: `${asha.id}:${bot}`, by: asha.id, who: bot } as object); await finishExam(await take(await exam())); expect(await told()).toEqual([]);
  const gone = await make(); await Member.updateOne({ _id: gone.id }, { removed: true }); await finishExam(await take(await exam(), gone)); expect(await Chat.countDocuments({ people: gone.id })).toBe(0);
});
test("a finished course is cheered once, with the weakest chapter and what comes next", async () => {
  const p = pathOf("git")!, weak = chaptersOf(p)[2]!.c, done = Object.fromEntries([...chaptersOf(p).map(({ c }) => [c.slug, 1]), ...p.levels.map((_, i) => [levelKey(i), 1]), [weak.slug, 0.6]]);
  await Journey.create({ _id: journeyId(asha.id, p.id), done, tries: {}, at: new Date() }); await Promise.all([cheerPath(asha.id, p), cheerPath(asha.id, p)]);
  const all = await told(); expect(all).toHaveLength(2); expect(all[0]).toContain(p.name); expect(all[1]).toContain(weak.title); expect(all[1]).toMatch(/Then try/);
  const c = await Course.create({ title: "SQL videos", topic: "SQL", published: true, author: teacher, lessons: [{ id: "aaaa", title: "One" }] } as object) as unknown as { _id: Types.ObjectId }; await CourseProgress.create({ _id: `${c._id}:${asha.id}`, course: c._id, user: asha.id, done: ["aaaa"], doneAt: new Date() } as object);
  await cheerCourse(asha.id, String(c._id)); expect((await told()).at(-2)).toMatch(/finished SQL videos/);
});
