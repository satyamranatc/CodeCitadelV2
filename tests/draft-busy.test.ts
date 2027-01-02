import { afterEach, beforeEach, expect, test, vi } from "vitest";
vi.mock("@/server/ai-memory", () => ({ count: async () => {}, recall: async () => null, remember: async () => {}, keyOf: () => "k" }));
import { forgetFull, generateQuestions } from "@/lib/ai";

const q = (n: number) => ({ question: `What does line ${n} print?`, options: ["A", "B", "C", "D"].map((id) => ({ id, text: id + n })), correctAnswer: "A", explanation: "" });
const answer = () => Response.json({ choices: [{ message: { content: JSON.stringify({ mcq: [q(1), q(2)], coding: [] }) } }] });
const full = (sec: number) => new Response("{}", { status: 429, headers: { "retry-after": String(sec) } });
const draft = () => generateQuestions({ topic: "Loops", mcqCount: 2, codeCount: 0, difficulty: "easy" });
beforeEach(() => { vi.useFakeTimers(); forgetFull(); vi.spyOn(console, "warn").mockImplementation(() => {}); vi.stubEnv("GROQ_API_KEY", "k1"); vi.stubEnv("GROQ_API_KEY_BACKUP", ""); vi.stubEnv("GROQ_API_KEY_2", ""); vi.stubEnv("GEMINI_API_KEY", ""); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("drafting waits a few seconds when every model is full, instead of giving up", async () => {
  const start = Date.now(), fetch = vi.fn(async () => (Date.now() - start < 9000 ? full(10) : answer()));
  vi.stubGlobal("fetch", fetch);
  const made = draft().then((r) => r.mcq.length, (e: Error) => e.message);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(await made).toBe(2);
  expect(fetch).toHaveBeenCalledTimes(4);
});
test("when the day's share is used up, it says so at once", async () => {
  const start = Date.now(), fetch = vi.fn(async () => full(3600));
  vi.stubGlobal("fetch", fetch);
  await expect(draft()).rejects.toThrow("needs a rest");
  expect(Date.now() - start).toBeLessThan(1000);
  expect(fetch).toHaveBeenCalledTimes(3);
});
