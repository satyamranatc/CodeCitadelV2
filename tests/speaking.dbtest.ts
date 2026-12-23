import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test } from "vitest";
import { Speaking } from "@/lib/models";
import { answerLesson, passedOf, progressOf, promptFor, type Marked } from "@/server/speaking";
import { find } from "@/lib/speaking";

const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
beforeAll(async () => { await mongoose.connect(uri); await Speaking.deleteMany({}); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
const good: Marked = { goals: [1, 1, 1], slip: "", right: "Clear", wrong: "", nicer: "", react: "Nice", say: "", score: 8 }, id = () => String(new Types.ObjectId());
const say = (u: string, over: Partial<Marked> = {}, more: Partial<Parameters<typeof answerLesson>[1]> = {}, calls?: { n: number }) => answerLesson(u, { course: "english", id: "hello", subject: "", lang: "english", message: "i am asha", staff: false, ...more }, async () => { if (calls) calls.n++; await new Promise((r) => setTimeout(r, 30)); return { ...good, ...over }; });

test("a chapter is passed after three good answers, and opens the next one", async () => {
  const u = id(); await expect(say(u, {}, { id: "be" })).rejects.toThrow("before this one"); await expect(say(u, {}, { id: "nope" })).rejects.toThrow();
  expect((await say(u)).turn).toMatchObject({ percent: 50, done: false }); expect((await say(u)).turn).toMatchObject({ percent: 100, done: false });
  const last = (await say(u)).turn; expect(last.done).toBe(true); expect(last.reply).toContain("next chapter is open");
  const d = await progressOf(u); expect([...passedOf(d)]).toEqual(["english_hello"]); expect(d!.passed.english_hello!.score).toBe(8); expect(d!.at?.english_hello).toBeUndefined();
  expect((await say(u, {}, { id: "be" })).turn.percent).toBe(50); expect(passedOf(await progressOf(id())).size).toBe(0);
});
test("a mistake is repeated correctly without asking the AI again", async () => {
  const u = id(), calls = { n: 0 }, r = await say(u, { goals: [-1, 0, 0], wrong: "Use am.", nicer: "I am from Indore." }, {}, calls); expect(r.turn).toMatchObject({ again: "I am from Indore.", percent: 0 }); expect(r.turn.reply).toContain("Say it like this");
  expect((await say(u, {}, { message: "i from indore" }, calls)).turn.again).toBe("I am from Indore."); const ok = await say(u, {}, { message: "i am from indore" }, calls);
  expect(ok.judged).toBe(false); expect(ok.turn.again).toBe(""); expect(ok.turn.reply).toMatch(/^That’s it\./); expect(calls.n).toBe(1); expect(ok.turn.percent).toBe(0);
});
test("in Explain, a weak answer gets the same question once more, then moves on", async () => {
  const u = id(), more = { course: "explain" as const, id: "what", subject: "sql", message: "it is useful" }, weak = { goals: [0, 0, -1], wrong: "Say what it is first.", nicer: "A primary key is…" };
  const a = await say(u, weak, more), b = await say(u, weak, more), c = await say(u, {}, more); expect(a.ask).toBe(b.ask); expect(c.ask).not.toBe(b.ask); expect(a.turn.reply).toContain("same question once more"); expect(b.turn.reply).not.toContain("once more");
  expect((await progressOf(u))!.at.explain_what!.subject).toBe("sql");
});
/** Two answers that have both read the same place before either is saved, however slow the computer is. */
const together = (u: string) => {
  let here = 0, open = () => {}; const both = new Promise<void>((r) => { open = r; });
  const one = () => answerLesson(u, { course: "english", id: "hello", subject: "", lang: "english", message: "i am asha", staff: false }, async () => { if (++here === 2) open(); await both; return good; });
  return Promise.allSettled([one(), one()]);
};
test("two answers at once count once", async () => {
  const u = id(); await say(u); const r = await together(u); expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1); expect((await progressOf(u))!.at.english_hello!.n).toBe(2);
  const v = id(), first = await together(v); expect(first.filter((x) => x.status === "fulfilled")).toHaveLength(1); expect((await progressOf(v))!.at.english_hello!.n).toBe(1);
});
test("the fixed part of the prompt is the same for everyone", () => {
  const at = (course: "english" | "explain", chapter: string, message: string) => promptFor({ course, chapter: find(course, chapter)!.chapter, ask: "Q", goal: 0, lang: "english", level: 0, message });
  expect(at("english", "hello", "a").system).toBe(at("english", "past", "b").system); expect(at("explain", "what", "a").system).not.toContain("Q\n"); expect(at("english", "hello", "my words").prompt).toContain("my words");
});
