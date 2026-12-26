import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { z } from "zod";
import { askGroq, forgetFull, gradeCode, reviewCode } from "@/lib/ai";
import { AiAnswer, AiUse } from "@/lib/models";
import { forgetOld, keyOf } from "@/server/ai-memory";
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const work = { question: "Print the sum of two numbers.", language: "python", code: "print(int(input()) + int(input()))", testCases: [{ input: "1\n2", output: "3" }], maxMarks: 5 } as Parameters<typeof gradeCode>[0];
let sent: { model: string; messages: { content: string }[] }[] = [], reply: (model: string) => Response;
const says = (body: object) => Response.json({ choices: [{ message: { content: JSON.stringify(body) } }], usage: { prompt_tokens: 900, completion_tokens: 100, prompt_tokens_details: { cached_tokens: 600 } } });
const right = { marksEarned: 5, feedback: "Good.", testResults: [{ actualOutput: "3", passed: true, error: null }] };
const real = globalThis.fetch, key = process.env.GROQ_API_KEY, gem = process.env.GEMINI_API_KEY;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); process.env.GROQ_API_KEY = "test"; delete process.env.GEMINI_API_KEY; globalThis.fetch = (async (_u: string, o: { body: string }) => { const b = JSON.parse(o.body); sent.push(b); return reply(b.model); }) as unknown as typeof fetch; });
beforeEach(() => { sent = []; reply = () => says(right); });
afterAll(async () => { globalThis.fetch = real; if (key) process.env.GROQ_API_KEY = key; else delete process.env.GROQ_API_KEY; if (gem) process.env.GEMINI_API_KEY = gem; await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("the same work is asked about once, and gets the same marks again", async () => {
  const a = await gradeCode(work), b = await gradeCode(work);
  expect(sent).toHaveLength(1); expect(b).toEqual(a); expect(a.marksEarned).toBe(5);
  await gradeCode({ ...work, code: `${work.code} # changed` });
  expect(sent).toHaveLength(2);
  const use = (await AiUse.find().lean())[0]!;
  expect(use).toMatchObject({ job: "Marking code", calls: 2, saved: 1, input: 1800, cached: 1200, output: 200 });
});
test("nothing is asked about an empty answer", async () => {
  const g = await gradeCode({ ...work, code: "  \n " });
  expect(sent).toHaveLength(0); expect(g).toMatchObject({ marksEarned: 0, isCorrect: false }); expect(g.testResults[0]!.passed).toBe(false);
});
test("what never changes is in the system message, so Groq can reuse it", async () => {
  const one = { title: "A", task: "Print 1", language: "Python", files: [{ name: "a.py", content: "print(1)" }], ran: "ok", out: "1" } as Parameters<typeof reviewCode>[0];
  reply = () => says({ complete: true, does: 5, careful: 1.5, neat: 1.5, good: ["Clear"], fix: null, next: "Print 2" });
  await reviewCode(one); await reviewCode({ ...one, title: "B", task: "", files: [{ name: "a.py", content: "print(2)" }] });
  expect(sent[0]!.messages[0]!.content).toBe(sent[1]!.messages[0]!.content);
});
test("answers that don't fit stop after three, and aren't remembered", async () => {
  reply = () => says({ nothing: true });
  await expect(gradeCode({ ...work, code: "print(9)" })).rejects.toThrow();
  expect(sent).toHaveLength(3);
  expect(await AiAnswer.exists({ _id: { $exists: true }, "value.nothing": true })).toBeNull();
});
test("old answers are cleared, and the markers don't change a key", async () => {
  await AiAnswer.updateMany({}, { $set: { until: new Date(0) } }); await forgetOld();
  expect(await AiAnswer.countDocuments()).toBe(0);
  expect(keyOf("j", "s", `<X_${crypto.randomUUID()}>hi`)).toBe(keyOf("j", "s", `<X_${crypto.randomUUID()}>hi`));
  expect(keyOf("j", "s", "hi")).not.toBe(keyOf("j", "s", "ho"));
});
test("a full model is left alone until it has room", async () => {
  reply = (m) => (m.includes("120b") ? new Response("{}", { status: 429, headers: { "retry-after": "60" } }) : says(right));
  await gradeCode({ ...work, code: "print(11)" }); await gradeCode({ ...work, code: "print(12)" });
  expect(sent.filter((s) => s.model.includes("120b"))).toHaveLength(1);
});
test("practice stops while there is still room to mark work, and an interview that has begun goes on", async () => {
  forgetFull(); const ok = z.object({ ok: z.boolean() }), ask = (job: string) => askGroq(ok, "s", crypto.randomUUID(), { job, budgetMs: 9000 }), left = (n: number) => (reply = () => { const r = says({ ok: true, ...right }); r.headers.set("x-ratelimit-limit-requests", "100"); r.headers.set("x-ratelimit-remaining-requests", String(n)); return r; });
  left(41); await ask("Speaking practice"); await ask("Speaking practice"); expect(new Set(sent.map((s) => s.model)).size).toBe(1);
  left(39); for (let i = 0; i < 3; i++) await ask("Speaking practice"); expect(new Set(sent.map((s) => s.model)).size).toBe(3); // each model once more, and then it knows
  sent = []; for (const job of ["Speaking practice", "Aethria in person"]) await expect(ask(job)).rejects.toThrow("a lot of people today"); expect(sent).toHaveLength(0);
  expect((await gradeCode({ ...work, code: "print(21)" })).marksEarned).toBe(5); await ask("Interview answers"); expect(sent).toHaveLength(2);
  left(80); await gradeCode({ ...work, code: "print(22)" }); sent = []; await ask("Speaking practice"); expect(sent).toHaveLength(1); forgetFull();
});
