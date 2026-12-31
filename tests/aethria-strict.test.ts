import { beforeEach, expect, test, vi } from "vitest";
import { tidy } from "@/lib/aethria";
import { flatBlock, hasCode } from "@/lib/code-in-post";

type Check = { verdict: string; reply: string; input?: string };
const see = vi.hoisted(() => ({ said: { good: true, mood: "cheer", reply: "Nice code! Remember to handle 0 and 1." }, check: { verdict: "right", reply: "It stops at the square root, which is enough." } as Check | null, holds: true, firm: { bad: true, reply: "This says nothing. Write what you built and show it." }, role: "student", full: [] as string[], replies: [] as string[], liked: 0, jobs: [] as string[] }));
const found = vi.hoisted(() => (v: unknown) => { const q: unknown = new Proxy(() => {}, { get: (_, k) => (k === "then" ? undefined : k === "lean" ? async () => v : () => q) }); return q; });
vi.mock("@/lib/db", () => ({ connectDb: async () => {} }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: async (name: string) => { if (see.full.includes(name)) throw new Error("full"); } }));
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
  aiConfigured: () => true, groqConfigured: () => true, screenPhoto: async () => null, screenText: async () => ({ ok: true, why: "" }),
  askGroq: async (schema: { parse: (x: unknown) => unknown }, system: string, _: string, { light = false }) => {
    const job = light ? "read" : /"holds"/.test(system) ? "second look" : /"verdict"/.test(system) ? "check" : /"bad"/.test(system) ? "firm" : "joke"; see.jobs.push(job);
    const answer = { read: see.said, check: see.check, "second look": { walk: "", holds: see.holds }, firm: see.firm, joke: { best: "The loop has filed a complaint." } }[job]; if (!answer) throw new Error("busy");
    return schema.parse(answer);
  },
}));
const { aethriaReads } = await import("@/server/aethria");
const PRIME = `n = int(input("Number: "))\n\nfor i in range(2, int(n ** 0.5) + 1):\n    if n % i == 0:\n        print("Not prime, because", i, "divides it")\n        break\nelse:\n    print("Prime" if n > 1 else "Not prime")`;
const read = async (text: string, { kind = "win", code = "" } = {}) => { await aethriaReads({ _id: "post", author: "asha", text, code, kind: kind as "win", tags: [] }); return see.replies; };
beforeEach(() => { Object.assign(see, { said: { good: true, mood: "cheer", reply: "Nice code! Remember to handle 0 and 1." }, check: { verdict: "right", reply: "It stops at the square root, which is enough." }, holds: true, firm: { bad: true, reply: "This says nothing. Write what you built and show it." }, role: "student", full: [], replies: [], liked: 0, jobs: [] }); });

test("code is found in the code box and among the words, and plain talk isn’t code", () => {
  for (const t of [PRIME, "for (let i = 0; i < 3; i++) {\n  console.log(i);\n}", "```\nx\n```", "a = 5\nb = 6\nprint(a + b)", "<div class=\"card\">\n<p>Hello</p>\n</div>"]) expect(hasCode(t), t).toBe(true);
  for (const t of ["Today I learnt loops, and they finally make sense.", "My plan:\n- Python\n- SQL", "I scored 45 = my best so far", "Which laptop is good for coding?"]) expect(hasCode(t), t).toBe(false);
  expect(hasCode("See this", "print(1 + 1)")).toBe(true);
});
test("a block with nothing moved in under it is noticed, and good code or another language isn’t", () => {
  expect(flatBlock(PRIME)).toBeNull(); expect(flatBlock(PRIME.replace(/^ +/gm, ""))).toBe("for i in range(2, int(n ** 0.5) + 1):");
  expect(flatBlock("if (x) {\nfoo();\n}")).toBeNull(); expect(flatBlock("for x in a: print(x)\nprint(1)")).toBeNull(); expect(flatBlock("while True:\n\tprint(1)")).toBeNull();
});
test("the small model’s word on code is never used", async () => { expect(await read(PRIME)).toEqual(["It stops at the square root, which is enough."]); expect(see.jobs).toEqual(["read", "check"]); expect(see.liked).toBe(1); });
test("wrong code is corrected and not liked, also when she has talked enough today", async () => {
  see.check = { verdict: "wrong", reply: "This is wrong: for 1 it prints Prime. Use `n ** 0.5` and check `n > 1`." }; see.full = ["aethria-reply"];
  expect(await read(PRIME)).toEqual(["This is wrong: for 1 it prints Prime. Use `n ** 0.5` and check `n > 1`."]); expect(see.jobs).toEqual(["read", "check", "second look"]); expect(see.liked).toBe(0);
  see.replies = []; await read(PRIME, { kind: "help" }); expect(see.liked).toBe(1);
});
test("when a second look doesn’t agree, or no check came, she says nothing about the code", async () => {
  see.check = { verdict: "wrong", reply: "This is wrong: 0 and 1 print Prime." }; see.holds = false; expect(await read(PRIME)).toEqual([]);
  // Nobody asks whether -5 is a prime.
  see.holds = true; see.jobs = []; see.check.input = "outside"; expect(await read(PRIME)).toEqual([]); expect(see.jobs).toEqual(["read", "check"]); expect(see.liked).toBe(2);
  see.check = null; expect(await read(PRIME)).toEqual([]); see.check = { verdict: "unsure", reply: "Maybe." }; expect(await read(PRIME)).toEqual([]);
});
test("a teacher’s code is never checked in public, and a meme isn’t homework", async () => {
  see.role = "teacher"; see.said.mood = "none"; await read(PRIME); expect(see.jobs).toEqual(["read"]);
  see.role = "student"; see.said.mood = "joke"; expect(await read("while alive:\n    eat()\n    x = code()")).toEqual(["The loop has filed a complaint."]);
});
test("a bad post is told so, twice a day at most, and only when the better model agrees", async () => {
  see.said = { good: false, mood: "strict", reply: "" }; expect(await read("I am the best coder of this institute", { kind: "talk" })).toEqual(["This says nothing. Write what you built and show it."]); expect(see.liked).toBe(0);
  see.replies = []; see.firm.bad = false; expect(await read("My first post, learning HTML", { kind: "talk" })).toEqual([]);
  see.firm.bad = true; see.full = ["aethria-strict"]; expect(await read("I am the best coder of this institute", { kind: "talk" })).toEqual([]);
  see.full = []; expect(await read("why is it not working", { kind: "help" })).toEqual([]); see.role = "teacher"; expect(await read("Class at five today", { kind: "talk" })).toEqual([]);
});
test("tidying leaves code between backticks as it is", () => { expect(tidy("**Wrong.** Write `int(n ** 0.5) + 1`, not `n  **  2`.", 300)).toBe("Wrong. Write `int(n ** 0.5) + 1`, not `n  **  2`."); });
