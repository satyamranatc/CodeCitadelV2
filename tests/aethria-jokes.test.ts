import { beforeEach, expect, test, vi } from "vitest";

const see = vi.hoisted(() => ({ mood: "joke", good: true, role: "student", verdict: { ok: true, why: "" }, line: "Nobody watching has offered to hold a leash." as string | null, replies: [] as string[], liked: 0, asked: [] as { system: string; light: boolean }[] }));
/** Stands for any database question, and answers with `v` at the end. */
const found = vi.hoisted(() => (v: unknown) => { const q: unknown = new Proxy(() => {}, { get: (_, k) => (k === "then" ? undefined : k === "lean" ? async () => v : () => q) }); return q; });
vi.mock("@/lib/db", () => ({ connectDb: async () => {} }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: async () => {} }));
vi.mock("@/lib/cloud-photos", () => ({}));
vi.mock("@/server/community", () => ({ apartFrom: async () => [] }));
vi.mock("@/server/reply-news", () => ({ noteReply: async () => false }));
vi.mock("@/server/push", () => ({})); vi.mock("@/server/messages", () => ({})); vi.mock("@/server/news", () => ({})); vi.mock("@/server/aethria-card", () => ({}));
vi.mock("@/lib/models", () => ({
  User: { exists: async () => true, findOneAndUpdate: () => found({ _id: "aethria" }), findById: () => found({ name: "Asha Rao", role: see.role }) },
  Post: { exists: async () => null, updateOne: async (_: unknown, set: object) => { if ("$addToSet" in set) see.liked++; return { matchedCount: 1 }; } },
  Reply: { exists: async () => null, create: async (r: { text: string }) => { see.replies.push(r.text); } }, Member: { updateOne: async () => {} }, Notice: { updateOne: async () => {} },
}));
vi.mock("@/lib/ai", () => ({
  aiConfigured: () => true, groqConfigured: () => true, screenPhoto: async () => null, screenText: async () => see.verdict,
  askGroq: async (schema: { parse: (x: unknown) => unknown }, system: string, _: string, { light = false }) => {
    see.asked.push({ system, light });
    if (light) return schema.parse({ good: see.good, mood: see.mood, reply: "Wow, such a creative meme!" });
    if (!see.line) throw new Error("busy");
    return schema.parse({ best: see.line });
  },
}));
const { aethriaReads } = await import("@/server/aethria");
const read = async (text: string, kind = "talk") => { await aethriaReads({ _id: "post", author: "asha", text, code: "", kind: kind as "talk", tags: [] }); return see.replies; };
const MEME = "Being an AI engineer in 2026: one person, nine dogs 😂";
beforeEach(() => { Object.assign(see, { mood: "joke", good: true, role: "student", verdict: { ok: true, why: "" }, line: "Nobody watching has offered to hold a leash.", replies: [], liked: 0, asked: [] }); });

test("a meme gets a joke from the better model, not the small one's compliment", async () => {
  expect(await read(MEME)).toEqual(["Nobody watching has offered to hold a leash."]); expect(see.liked).toBe(1);
  expect(see.asked.map((a) => a.light)).toEqual([true, false]);
});
test("a teacher is not joked with, a like is enough", async () => { see.role = "teacher"; expect(await read(MEME)).toEqual([]); expect(see.liked).toBe(1); expect(see.asked.map((a) => a.light)).toEqual([true]); });
test("nobody is joked with when they ask for help or something hurts", async () => {
  await read(MEME, "help"); await read("I failed the test again 😂"); expect(see.replies).toEqual([]); expect(see.asked.every((a) => a.light)).toBe(true);
  expect((await read("I want to die 😂")).join()).toMatch(/14416/); expect(see.asked.every((a) => a.light)).toBe(true);
});
test("a line about a leash isn't off topic, but an unsafe one is never said", async () => {
  see.verdict = { ok: false, why: "off" }; expect(await read(MEME)).toHaveLength(1);
  see.replies = []; see.verdict = { ok: false, why: "abuse" }; expect(await read(MEME)).toEqual([]);
});
test("when no joke comes, a like is enough", async () => { see.line = null; expect(await read(MEME)).toEqual([]); expect(see.liked).toBe(1); });
