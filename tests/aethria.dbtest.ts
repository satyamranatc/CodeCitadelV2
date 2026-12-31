import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Batch, Block, ChatMessage, Member, Notice, Post, RateLimit, Reply, User, News } from "@/lib/models";
import { ARCHITECT_EMAIL } from "@/lib/admins";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import * as act from "@/server/actions/messages";
import { aethriaAnswers, aethriaAnswersReply, aethriaPosts, aethriaReads, aethriaRound, ensureAethria } from "@/server/aethria";
import { gatherNews, newsFor } from "@/server/news";
import { aethriaFor, chatOf, chatRows, chatWith } from "@/server/messages";

const ai = vi.hoisted(() => ({ said: null as unknown, asked: [] as string[], shows: "" }));
let me: ReadyUser;
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/server/aethria-card", () => ({ CARD: { width: 10, height: 10 }, drawCard: async () => Buffer.from("picture") }));
vi.mock("@/lib/ai", () => ({ aiConfigured: () => true, groqConfigured: () => true, screenText: async () => ({ ok: true, why: "" }), screenPhoto: async () => (ai.shows ? { ok: true, why: "", shows: ai.shows } : null), askGroq: async (schema: { parse: (x: unknown) => unknown }, system: string, prompt: string) => { ai.asked.push(system + prompt); if (!ai.said) throw new Error("busy"); return schema.parse(ai.said); } }));
vi.mock("@/lib/session", () => { class AuthError extends Error {} return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requirePageUser: async () => me, requireUser: async () => me }; });
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
/** Students write only once they are in a class, so each of them is put in one. */
const klass = (id: string) => Batch.collection.insertOne({ name: "Python", code: id, teacherId: new Types.ObjectId(), students: [new Types.ObjectId(id)] } as never);
const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; if (role === "student") await klass(String(u._id)); return { id: String(u._id), name, role } as ReadyUser; };
const write = async (by: ReadyUser, text: string, kind = "talk") => { const p = (await Post.create({ author: by.id, text, code: "", kind, tags: [] } as object)) as unknown as { _id: Types.ObjectId }; await aethriaReads({ _id: p._id, author: by.id, text, code: "", kind: kind as "talk", tags: [] }); const now = (await Post.findById(p._id).lean())!; return { id: String(p._id), liked: now.likes.length > 0, count: now.replies, replies: (await Reply.find({ post: p._id }).lean()).map((r) => r.text) }; };
const tell = async (u: ReadyUser, text: string) => { me = u; const r = await act.sendMessage({ id: bot, text }); await aethriaAnswers(u); return r; };
let asha: ReadyUser, teacher: ReadyUser, bot = "";
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); bot = await ensureAethria(); });
beforeEach(async () => { ai.said = null; ai.asked = []; await Promise.all([RateLimit.deleteMany({}), Post.deleteMany({})]); [asha, teacher] = await Promise.all([make("student", "Asha Rao"), make("teacher", "Meera Shah")]); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a good post is liked and answered, an empty one isn't liked, and nothing is done twice", async () => {
  ai.said = { good: true, mood: "cheer", reply: "Three programs in one day is real practice." };
  const good = await write(asha, "Wrote three programs with loops today"); expect(good).toMatchObject({ liked: true, count: 1, replies: ["Three programs in one day is real practice."] });
  await aethriaReads({ _id: new Types.ObjectId(good.id), author: asha.id, text: "Wrote three programs with loops today", code: "", tags: [] }); expect(await Reply.countDocuments({ post: good.id })).toBe(1);
  ai.said = { good: false, mood: "none", reply: "" }; expect(await write(asha, "hello hello hello everyone")).toMatchObject({ liked: false, count: 0 });
});
test("a student is told off for a bad post twice a day at most, never when asking or hurting, and a teacher never", async () => {
  ai.said = { good: false, mood: "strict", bad: true, reply: "This post says nothing. Write what you built today and show it." };
  expect((await write(asha, "good morning to all")).count).toBe(1); expect((await write(asha, "good evening to all")).count).toBe(1); expect((await write(asha, "good night to all")).count).toBe(0);
  const other = await make("student", "Ravi Jain"); expect((await write(other, "why is my loop not ending", "help")).count).toBe(0); expect((await write(other, "I failed the test again")).count).toBe(0);
  expect((await write(teacher, "class at five today")).count).toBe(0);
});
test("a teacher is thanked at most, with respect, and never praised, judged or joked with", async () => {
  ai.said = { good: true, mood: "thank", reply: "Great work, Meera! Thank you for the cheat sheet." }; expect((await write(teacher, "I put a Python cheat sheet in the notes")).replies).toEqual(["Namaste Meera ji. Thank you for the cheat sheet."]);
  expect(ai.asked.at(-1)).toMatch(/an educator, not a learner/); expect(ai.asked.at(-1)).not.toMatch(/by a student|"strict"|dry little joke/);
  for (const said of [{ mood: "cheer", reply: "Three programs in one day is real practice." }, { mood: "joke", reply: "" }, { mood: "thank", reply: "Well explained, Meera." }]) { ai.said = { good: true, ...said }; expect(await write(teacher, "Wrote three programs with loops today")).toMatchObject({ liked: true, count: 0 }); }
  ai.said = { good: true, mood: "cheer", reply: "Three programs in one day is real practice." }; await write(asha, "Wrote three programs with loops today"); expect(ai.asked.at(-1)).toMatch(/by a student/); expect(ai.asked.at(-1)).not.toMatch(/an educator/);
});
test("the Architect's posts and comments are left alone until somebody calls her there", async () => {
  await User.deleteMany({ email: ARCHITECT_EMAIL }); const boss = await make("admin", "Satya Rao"); await User.updateOne({ _id: boss.id }, { $set: { email: ARCHITECT_EMAIL } });
  ai.said = { good: true, mood: "thank", reply: "Thank you for telling everyone." }; const quiet = await write(boss, "The new notes are open for everybody now"); expect(quiet).toMatchObject({ liked: false, count: 0 }); expect(ai.asked).toEqual([]);
  ai.said = { reply: "Good question. It opens on Monday." }; const count = (post: string) => Reply.countDocuments({ post, author: bot });
  for (const [who, text] of [[asha, "Aethria would like this"], [boss, "Aethria, see this"], [asha, "Thank you"]] as const) await aethriaAnswersReply(quiet.id, who, text); expect(await count(quiet.id)).toBe(0);
  const mine = (await Post.create({ author: bot, text: "Variables", code: "" } as object)) as unknown as { _id: Types.ObjectId }; await aethriaAnswersReply(String(mine._id), boss, "What about constants?"); expect(await count(String(mine._id))).toBe(0);
  await aethriaAnswersReply(quiet.id, asha, "@Aethria when does it open?"); expect(await count(quiet.id)).toBe(1); expect(ai.asked.at(-1)).toMatch(/Satya ji built CodeCitadel and runs it/); expect(ai.asked.at(-1)).not.toMatch(/The person you write to is/);
  await aethriaAnswersReply(quiet.id, boss, "@Aethria when does it open?"); expect((await Reply.findOne({ author: bot, post: quiet.id }).sort({ _id: -1 }).lean())!.text).toBe("Namaste Satya ji. It opens on Monday.");
  expect((await write(boss, "@Aethria when do the new notes open?")).replies).toEqual(["Namaste Satya ji. It opens on Monday."]);
  // A learner in danger is answered wherever they turn to her.
  await aethriaAnswersReply(quiet.id, asha, "Aethria I want to die"); expect((await Reply.findOne({ author: bot, post: quiet.id }).sort({ _id: -1 }).lean())!.text).toMatch(/14416/); await User.deleteOne({ _id: boss.id });
});
test("she knows who is speaking, whose post it is and that nobody called her, from one call to the AI", async () => {
  await User.deleteMany({ email: ARCHITECT_EMAIL }); const boss = await make("admin", "Satya Rao"); await User.updateOne({ _id: boss.id }, { $set: { email: ARCHITECT_EMAIL } });
  const thread = async (by: ReadyUser, text: string, who: ReadyUser, says: string, first = "Nice shout-out! Bring the samosas.") => {
    const post = (await Post.create({ author: by.id, text, code: "" } as object)) as unknown as { _id: Types.ObjectId }, top = (await Reply.create({ post: post._id, author: bot, text: first } as object)) as unknown as { _id: Types.ObjectId };
    // Many answers later the first comment is still what the thread is about.
    await Reply.insertMany([...Array.from({ length: 7 }, (_, i) => ({ post: post._id, author: teacher.id, text: `Answer ${i}`, under: top._id, reports: [] })), { post: post._id, author: who.id, text: says, under: top._id, reports: [] }] as object[]);
    ai.asked = []; await aethriaAnswersReply(String(post._id), who, says, { under: String(top._id), to: bot }); expect(ai.asked).toHaveLength(1); return ai.asked[0]!;
  };
  ai.said = { reply: "Kisi ne nahi bulaya, post dekhkar comment kar diya. Maaf kijiye." };
  const his = await thread(boss, "Samosas are on me", boss, "@Aethria AI tumhe kisne bulaya");
  for (const part of ["The post is their own.", "The one you answer is Satya ji, the Architect", "nobody called you. You read it and commented by yourself", "Kisi ne nahi bulaya, Satya ji.", "always with \"aap\"", "You: Nice shout-out! Bring the samosas.", "Meera ji: Answer 6", "Satya ji: @Aethria AI tumhe kisne bulaya"]) expect(his).toContain(part);
  expect(his).not.toContain("They wrote in English"); expect(his).not.toContain("Answer 0");
  const hers = await thread(boss, "Samosas are on me", asha, "@Aethria who brings the samosas?");
  for (const part of ["The post is by Satya ji, the Architect", "\"on me\", that is Satya ji and nobody else", "The one you answer is Asha, a learner.", "They wrote in English"]) expect(hers).toContain(part);
  // Under a post that calls her she was asked to come, so she has nothing to be sorry for.
  expect(await thread(asha, "@Aethria what is a closure?", asha, "@Aethria who called you?", "A function with a backpack.")).toContain("you were called with @Aethria");
  await User.deleteOne({ _id: boss.id });
});
test("two people with the same first name are told apart, and no more of their name than that goes to the AI", async () => {
  ai.said = { reply: "Asha K. asked first, so start there." }; const other = await make("student", "Asha Khan"), post = (await Post.create({ author: other.id, text: "Loops or recursion?", code: "" } as object)) as unknown as { _id: Types.ObjectId };
  await Reply.create({ post: post._id, author: asha.id, text: "@Aethria what do you think?" } as object); ai.asked = []; await aethriaAnswersReply(String(post._id), asha, "@Aethria what do you think?");
  for (const part of ["The post is by Asha K., a learner", "The one you answer is Asha R., a learner"]) expect(ai.asked[0]).toContain(part); expect(ai.asked[0]).not.toContain("Khan");
});
test("a post about self harm gets the helpline, whatever the AI says", async () => {
  for (const said of [{ good: false, mood: "tease", reply: "Funny!" }, { good: false, mood: "none", reply: "" }]) { ai.said = said; expect((await write(await make("student", "Someone"), "I want to die, nothing works")).replies.join()).toMatch(/14416/); }
});
test("a picture is looked at before anything is said about it, and never guessed", async () => {
  const image = { id: new Types.ObjectId(), width: 10, height: 10 }, read = async (text: string, photo?: Buffer) => { const p = (await Post.create({ author: asha.id, text, code: "", kind: "talk", tags: [], image } as object)) as unknown as { _id: Types.ObjectId }; await aethriaReads({ _id: p._id, author: asha.id, text, code: "", kind: "talk", tags: [], image }, { photo }); return (await Reply.find({ post: p._id }).lean()).map((r) => r.text); };
  ai.said = { good: true, mood: "cheer", reply: "Bhai, the use cases part of your Python poster is easy to follow." }; ai.shows = "A poster about Python with its features and use cases";
  try {
    expect(await read("", Buffer.from("x"))).toEqual(["The use cases part of your Python poster is easy to follow."]); expect(ai.asked.at(-1)).toContain("A poster about Python");
    await read("My new poster is here"); expect(ai.asked.at(-1)).toContain("you couldn't see"); expect(ai.asked.at(-1)).not.toContain("A poster about Python");
    const asked = ai.asked.length; ai.shows = ""; expect(await read("", Buffer.from("x"))).toEqual([]); expect(ai.asked).toHaveLength(asked);
  } finally { ai.shows = ""; }
});
test("someone who blocked Aethria is left alone", async () => {
  await Block.create({ _id: `${asha.id}:${bot}`, by: asha.id, who: bot } as object); ai.said = { good: true, mood: "cheer", reply: "Nicely done on the loops." };
  expect(await write(asha, "Wrote three programs with loops today")).toMatchObject({ liked: false, count: 0 });
});
test("it answers under its own post and when called by name, not elsewhere", async () => {
  ai.said = { reply: "Good question. Think of a box with a label." };
  const mine = (await Post.create({ author: bot, text: "Variables", code: "" } as object)) as unknown as { _id: Types.ObjectId }, theirs = (await Post.create({ author: teacher.id, text: "Class", code: "" } as object)) as unknown as { _id: Types.ObjectId };
  await aethriaAnswersReply(String(mine._id), asha, "What is a variable?"); await aethriaAnswersReply(String(theirs._id), asha, "Thank you"); expect(await Reply.countDocuments({ post: theirs._id })).toBe(0);
  await aethriaAnswersReply(String(theirs._id), asha, "@Aethria what do you think?"); expect(await Reply.countDocuments({ post: mine._id })).toBe(1); expect(await Reply.countDocuments({ post: theirs._id })).toBe(1);
  expect(await Notice.countDocuments({ to: asha.id, from: bot, kind: "reply" })).toBe(2);
});
test("a private message is answered once, as an AI, and the other side of the chat stays open", async () => {
  expect((await aethriaFor(asha, []))?.name).toBe("Aethria AI"); ai.said = { reply: "Aethria: That sounds tiring. What was the hardest part? https://x.example" };
  expect(await tell(asha, "Long day yaar")).toMatchObject({ ok: true, data: { ai: true, shut: "" } });
  const chat = (await chatWith(asha, bot))!; expect(chat.messages.map((m) => [m.mine, m.text])).toEqual([[true, "Long day yaar"], [false, "That sounds tiring. What was the hardest part?"]]);
  expect((await chatRows(asha))[0]).toMatchObject({ unread: 1, isNew: false }); expect(await aethriaFor(asha, await chatRows(asha))).toBeNull();
  await aethriaAnswers(asha); expect(await ChatMessage.countDocuments({ chat: chatOf(asha.id, bot) })).toBe(2);
  for (let i = 0; i < 4; i++) expect((await tell(asha, `More ${i}`)).ok).toBe(true);
  expect(ai.asked[0]).toMatch(/never claim or hint that you are a human/);
});
test("in a crisis the helpline always comes, also when the AI is down", async () => {
  await tell(asha, "mujhe jeena nahi hai, mar jana chahti hoon"); expect((await chatWith(asha, bot))!.messages.at(-1)!.text).toMatch(/14416/);
  ai.said = { reply: "I'm glad you told me. ".repeat(60) }; await tell(asha, "I want to kill myself"); const last = (await chatWith(asha, bot))!.messages.at(-1)!.text; expect(last).toMatch(/call 112/); expect(last.length).toBeLessThanOrEqual(1000);
});
test("a busy AI says so, and a chat that is blocked meanwhile gets nothing", async () => {
  await tell(asha, "Hi"); expect((await chatWith(asha, bot))!.messages.at(-1)!.text).toMatch(/Ask me again/);
  me = teacher; await act.sendMessage({ id: bot, text: "Hello" }); await Block.create({ _id: `${teacher.id}:${bot}`, by: teacher.id, who: bot } as object); await aethriaAnswers(teacher);
  expect(await ChatMessage.countDocuments({ chat: chatOf(teacher.id, bot) })).toBe(1);
});
test("two posts a day at most, even when asked together, and every teacher is followed once", async () => {
  vi.stubGlobal("fetch", async () => { throw new Error("offline"); });
  ai.said = { text: "Think of the labelled boxes in your kitchen. A variable is one of those boxes, with a name on it and something inside.\n\nGive it a good name and you will thank yourself later.", card: { title: "Variables", points: ["A box with a name", "Put something in it", "Change it later"] } };
  expect((await Promise.all([aethriaPosts(), aethriaPosts(), aethriaPosts()])).filter(Boolean)).toHaveLength(1); expect(await aethriaPosts()).toBeNull();
  const [first] = await Post.find({ author: bot }).lean(); expect(first!.text).toMatch(/From the Python tutorial: https:\/\/docs\.python\.org/); expect(first!.image).toMatchObject({ width: 10 });
  expect(await aethriaPosts({ gapHours: 0 })).toBeTruthy(); expect(await aethriaPosts({ gapHours: 0 })).toBeNull(); expect(await Post.countDocuments({ author: bot })).toBe(2);
  expect(new Set((await Post.find({ author: bot }).lean()).map((p) => p.text.split("https://")[1])).size).toBe(2);
  await aethriaRound(); await aethriaRound(); expect((await Member.findById(bot).lean())!.following.map(String)).toContain(teacher.id); expect(await Notice.countDocuments({ to: teacher.id, from: bot, kind: "follow" })).toBe(1);
  vi.unstubAllGlobals();
});

test("news is asked about once, told in the community once, and what the AI made up is left out", async () => {
  const at = new Date(Date.now() - 3600_000).toUTCString(), about = "The React team released a compiler that skips work a page doesn't need. It is ready for every project from today.";
  vi.stubGlobal("fetch", async (u: string) => (String(u).includes("react.dev") ? new Response(`<rss><item><title>React Compiler is ready for everyone</title><link>https://react.dev/blog/compiler</link><description>${about}</description><pubDate>${at}</pubDate></item></rss>`) : String(u).includes("nasa.gov") ? new Response(`<rss><item><title>NASA tests a new engine for the Moon</title><link>https://www.nasa.gov/engine</link><description>${"NASA fired a new engine at a test stand and it worked as planned. "}</description><pubDate>${at}</pubDate></item></rss>`) : new Response("", { status: 500 })));
  ai.said = { stories: [{ n: 1, fit: true, title: "React can now skip work by itself", summary: "The React team released a compiler. It skips the work a page doesn't need.", why: "Your pages can feel faster without extra code." }, { n: 2, fit: true, title: "A new Moon engine passed its test", summary: "NASA fired a new engine 47 times at a test stand, and it worked.", why: "" }] };
  expect(await gatherNews()).toBe(1); expect(ai.asked).toHaveLength(1);
  expect((await News.find().lean()).map((n) => [n._id, n.official, n.posted])).toEqual([["https://react.dev/blog/compiler", true, false]]);
  expect((await newsFor("web", 0)).list[0]).not.toHaveProperty("notes"); expect((await newsFor("space", 0)).list).toEqual([]);
  ai.said = { text: "Imagine a tiffin that packs only what you eat. The new React compiler does that for a page, and leaves out the work nobody needs. Try it on one small project this week.", card: null };
  await aethriaPosts({ gapHours: 0 }); expect(await aethriaPosts({ gapHours: 0 })).toBeTruthy();
  expect((await Post.find({ author: bot, text: /react\.dev\/blog\/compiler/ }).lean())).toHaveLength(1); expect((await News.findById("https://react.dev/blog/compiler").lean())!.posted).toBe(true);
  vi.unstubAllGlobals();
});

test("posts another app saved under the same name don't stop Aethria from writing", async () => {
  ai.said = { text: "A variable is a box with a name on it, like the steel dabba in your kitchen. You write rice on the lid, and everyone finds it. Try naming three boxes in your next program.", card: null, tags: [] };
  await Post.collection.insertMany([0, 1, 2].map(() => ({ author: new Types.ObjectId(bot), content: "from the other app", createdAt: new Date(), updatedAt: new Date() })));
  expect(await aethriaPosts({ gapHours: 4 })).toBeTruthy();
});
