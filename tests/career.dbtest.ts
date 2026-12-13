import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Attempt, Exam, Interview, Resume } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";

let me: ReadyUser;
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => ({ requireUser: async () => me, requirePageUser: async () => me }));
const { careerUser, ownId } = await import("@/server/career/access");
const { answerTurn, finishInterview, interviewFor, myInterviews, startInterview } = await import("@/server/career/interviews");

const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri; process.env.GROQ_API_KEY = "test";

/** Stands in for Groq: no test ever calls the real one. */
let sent: string[] = [], reply: (prompt: string) => object | number;
const normal = (p: string) => p.includes("The interview is over") ? { summary: "Fine.", communication: 80, focus: 60, strengths: ["Clear"], improve: [{ title: "Go deeper", how: "Say why." }], practise: [{ topic: "JWT", why: "Asked often" }] }
  : p.includes("Judge only answer") ? { score: 8, good: "Clear.", missing: "Why.", better: "I would say more.", ...(p.includes("Then write question") && { next: { question: `A question number ${sent.length}?`, topic: "T", followUp: false } }) }
  : { question: "Hi, please introduce yourself.", topic: "Intro", followUp: false };
const person = (role = "student") => ({ id: String(new Types.ObjectId()), name: "Asha Rao", role }) as unknown as ReadyUser;
const said = (text: string) => ({ text, spoken: false, seconds: 0 });
const begin = (resume = "") => startInterview(me, { role: "Backend developer", focus: "mixed", level: "easy", lang: "english", length: 5, voice: "skylar", resume });

beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(() => {
  me = person(); sent = []; reply = normal;
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    const p = (JSON.parse(String(init.body)) as { messages: { content: string }[] }).messages[1]!.content; sent.push(p);
    const r = reply(p);
    return typeof r === "number" ? new Response("{}", { status: r }) : Response.json({ choices: [{ message: { content: JSON.stringify(r) } }] });
  });
});
afterAll(async () => { vi.unstubAllGlobals(); await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("an interview runs from hello to report, and hides marks until then", async () => {
  const id = await begin();
  for (let n = 0; n < 5; n++) {
    const room = await answerTurn(me, id, n, said(n === 2 ? "" : `Answer ${n}`));
    expect(room.turns).toHaveLength(Math.min(5, n + 2));
    expect(JSON.stringify(room)).not.toMatch(/score|better|missing/);
  }
  await finishInterview(me, id);
  const d = (await interviewFor(me, id))!;
  expect(d.turns.map((t) => t.score)).toEqual([8, 8, 0, 8, 8]); // "I don't know" is always 0, whatever the AI says
  expect(d).toMatchObject({ status: "done", about: "", report: { scores: { knowledge: 64, communication: 80, focus: 60 }, overall: 67 } });
  expect(await myInterviews(me)).toMatchObject([{ id, done: true, overall: 67 }]);
});

test("only the first answer to a question counts, even when it is sent twice at once", async () => {
  const id = await begin();
  await Promise.all([answerTurn(me, id, 0, said("First")), answerTurn(me, id, 0, said("Second"))]);
  await answerTurn(me, id, 0, said("Third"));
  const d = (await interviewFor(me, id))!;
  expect(d.turns).toHaveLength(2);
  expect(d.turns[0]!.answer).not.toBe("Third");
});

test("a busy AI doesn't lose the answer, and sending again goes on from there", async () => {
  const id = await begin();
  reply = () => 400;
  await expect(answerTurn(me, id, 0, said("Kept"))).rejects.toThrow();
  expect((await interviewFor(me, id))!.turns).toMatchObject([{ answer: "Kept", score: null }]);
  reply = normal;
  const room = await answerTurn(me, id, 0, said(""));
  expect([room.turns.length, room.turns[0]!.answer, room.waiting]).toEqual([2, "Kept", false]);
});

test("nobody reaches someone else's interview or resume", async () => {
  const id = await begin(), file = String(new Types.ObjectId());
  await Resume.create({ _id: ownId(me, file), file: "a.pdf", role: "X", text: "Reach me on asha@example.com", report: {} } as object);
  await begin(file);
  expect(sent.at(-1)).toContain("[email]"); expect(sent.at(-1)).not.toContain("asha@example.com");
  me = person();
  expect([await interviewFor(me, id), await myInterviews(me)]).toEqual([null, []]);
  await expect(answerTurn(me, id, 0, said("hi"))).rejects.toThrow("removed");
  await expect(begin(file)).rejects.toThrow("removed");
  expect(await Interview.countDocuments({ _id: new RegExp(`^${me.id}:`) })).toBe(0);
});

test("career is closed to a student while an exam runs, and open to staff", async () => {
  await expect(careerUser()).resolves.toBe(me);
  const exam = (await Exam.create({ title: "T", subject: "P", class: "T", teacherId: new Types.ObjectId(), duration: 30, status: "published", startDate: new Date(), kind: "exam" } as object)) as unknown as { _id: Types.ObjectId };
  await Attempt.collection.insertOne({ examId: exam._id, studentId: new Types.ObjectId(me.id), status: "in-progress", startedAt: new Date() });
  await expect(careerUser()).rejects.toThrow("until your exam ends");
  me = { ...me, role: "teacher" } as ReadyUser;
  await expect(careerUser()).resolves.toBe(me);
});
