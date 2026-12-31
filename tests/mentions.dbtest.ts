import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Announcement, Attempt, Batch, Block, ChatMessage, Classwork, Comment, Course, Exam, Member, Notice, Post, Reply, User } from "@/lib/models";
import { personHref } from "@/lib/mentions";
import type { ReadyUser } from "@/lib/session";
import type { CommentDoc, NoticeDoc, PostDoc, ReplyDoc, Role } from "@/lib/types";
import { GET as called } from "@/app/api/aethria/called/route";
import { addComment, postAnnouncement } from "@/server/actions/classes";
import * as act from "@/server/actions/community";
import { sendMessage } from "@/server/actions/messages";
import { ensureAethria } from "@/server/aethria";
import { commentsFor } from "@/server/comments";
import { commentsOf, repliesTo, THREADS } from "@/server/community";
import { GET as earlier } from "@/app/api/community/comments/route";
import { suggest } from "@/server/mentions";
import { chatOf, chatRows, chatWith } from "@/server/messages";

const ai = vi.hoisted(() => ({ said: null as unknown, asked: [] as string[] }));
let me: ReadyUser, jobs: Promise<unknown>[] = [];
const pushed: { to: string[]; title: string; body: string }[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => void jobs.push(Promise.resolve().then(f)) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/cached", () => ({ cached: (_k: string, _ms: number, load: () => Promise<unknown>) => load() }));
vi.mock("@/server/aethria-card", () => ({ CARD: { width: 10, height: 10 }, drawCard: async () => Buffer.from("picture") }));
vi.mock("@/server/push", async (real) => ({ ...(await real<object>()), push: (to: unknown[] | (() => Promise<unknown[]>), p: { title: string; body: string }) => void jobs.push((async () => { pushed.push({ to: (typeof to === "function" ? await to() : to).map(String), title: p.title, body: p.body }); })()) }));
vi.mock("@/lib/ai", () => ({ aiConfigured: () => true, groqConfigured: () => true, screenText: async () => ({ ok: true, why: "" }), screenPhoto: async () => null, askGroq: async (schema: { parse: (x: unknown) => unknown }, system: string, prompt: string) => { ai.asked.push(`${system}\n${prompt}`); if (!ai.said) throw new Error("busy"); return schema.parse(ai.said); } }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", needsName: () => false, requirePageUser: who, getUser: async () => me, requireUser: who, requirePollingUser: who, requirePermission: async () => me };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const make = async (name: string, role: Role = "student") => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
/** Does it as this person, and waits for everything that happens after the answer. */
const as = async <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; const r = await f(); while (jobs.length) await Promise.all(jobs.splice(0)); return r; };
const at = (u: ReadyUser) => ({ name: u.name, href: personHref(u.id) });
const comment = async (by: ReadyUser, text: string, more: object = {}) => { const r = await as(by, () => act.replyTo({ id: post, text, ...more })); if (!r.ok) throw new Error(r.message); return (await Reply.findOne({ author: by.id }).sort({ _id: -1 }).lean<ReplyDoc>())!; };
const notices = async (to: ReadyUser) => (await Notice.find({ to: to.id }).sort({ _id: 1 }).lean<NoticeDoc[]>()).map((n) => n.kind);
let asha: ReadyUser, ravi: ReadyUser, dev: ReadyUser, teacher: ReadyUser, bot = "", post = "", room = "";
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); bot = await ensureAethria(); });
beforeEach(async () => {
  // Her account stays, because the server remembers its id. Everything else starts again.
  for (const { name } of await mongoose.connection.db!.listCollections().toArray()) await mongoose.connection.db!.collection<{ _id: Types.ObjectId }>(name).deleteMany({ _id: { $ne: new Types.ObjectId(bot) } });
  jobs = []; pushed.length = 0; ai.said = null; ai.asked = []; [asha, ravi, dev, teacher] = await Promise.all([make("Asha Verma"), make("Ravi Jain"), make("Dev Malviya"), make("Meera Shah", "teacher")]);
  post = String(((await Post.create({ author: ravi.id, text: "Closures are strange", code: "" } as object)) as unknown as PostDoc)._id);
  const _id = new Types.ObjectId(); room = String(_id);
  await Batch.collection.insertOne({ _id, name: "Python", code: room, teacherId: new Types.ObjectId(teacher.id), students: [asha, ravi].map((u) => new Types.ObjectId(u.id)), lectures: [] } as never);
  // Dev is in another class: somebody in no class at all can't comment.
  await Batch.collection.insertOne({ name: "Java", code: `${room}J`, teacherId: new Types.ObjectId(teacher.id), students: [new Types.ObjectId(dev.id)], lectures: [] } as never);
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("everyone has one reaction on a comment, can change it and take it back", async () => {
  const id = String((await comment(ravi, "Think of a backpack"))._id), react = (u: ReadyUser, kind: string | null) => as(u, () => act.reactTo({ id, kind })), now = async (u: ReadyUser) => { const r = (await repliesTo(post, u))[0]!; return [r.reacted.counts, r.reacted.mine]; };
  await react(asha, "like"); await react(dev, "haha"); await react(asha, "haha"); expect(await now(asha)).toEqual([{ haha: 2 }, "haha"]); expect(await now(ravi)).toEqual([{ haha: 2 }, null]);
  await react(asha, null); expect(await now(asha)).toEqual([{ haha: 1 }, null]); expect((await react(asha, "$bad")).ok).toBe(false);
  expect(await notices(ravi)).toEqual(["react", "react"]);
});
test("an answer stands under its comment, tells who was answered, and goes when the comment goes", async () => {
  const first = await comment(asha, "What is it for?"), answer = await comment(dev, "Keeping data private", { to: String(first._id) }), again = await comment(asha, "Thanks, clear now", { to: String(answer._id) });
  expect([String(answer.under), String(again.under), String(again.whom)]).toEqual([String(first._id), String(first._id), dev.id]);
  expect(await notices(asha)).toEqual(["reply"]); expect(await notices(dev)).toEqual(["reply"]); expect((await Post.findById(post).lean<PostDoc>())!.replies).toBe(3);
  expect((await as(dev, () => act.replyTo({ id: post, text: "Hello there", to: String(new Types.ObjectId()) }))).ok).toBe(false);
  expect((await as(dev, () => act.deleteReply({ id: String(first._id) }))).ok).toBe(false); await as(asha, () => act.deleteReply({ id: String(first._id) }));
  expect(await Reply.countDocuments({ post })).toBe(0); expect((await Post.findById(post).lean<PostDoc>())!.replies).toBe(0); expect([...(await notices(asha)), ...(await notices(dev)), ...(await notices(ravi))]).toEqual([]);
});
test("a long thread comes in parts, the newest first, and every comment is reached once", async () => {
  // 45 comments. The very first one has an answer that was written last of all.
  const tops = await Reply.insertMany(Array.from({ length: 45 }, (_, i) => ({ post, author: dev.id, text: `Comment ${i}`, reports: [] })) as object[]) as unknown as { _id: Types.ObjectId }[];
  await Reply.create({ post, author: ravi.id, text: "Late answer", under: tops[0]!._id } as object);
  const page = await commentsOf(post, asha); expect([page.list.length, page.more, page.total]).toEqual([THREADS, true, 46]); expect([page.list[0]!.text, page.list.at(-1)!.text]).toEqual(["Comment 25", "Comment 44"]);
  const ask = async (before: string) => (await as(asha, () => earlier(new Request(`http://x/api?post=${post}&before=${before}`)))).json() as Promise<typeof page>;
  const two = await ask(page.list[0]!.id), three = await ask(two.list[0]!.id); expect([two.list.length, two.more]).toEqual([THREADS, true]);
  expect(three.more).toBe(false); expect(three.list.map((r) => r.text)).toEqual([...Array.from({ length: 5 }, (_, i) => `Comment ${i}`), "Late answer"]);
  expect(new Set([...page.list, ...two.list, ...three.list].map((r) => r.id)).size).toBe(46);
  // After writing, a page gets back what it shows. The phone app sends no first comment and gets them all.
  const wrote = async (more: object) => { const r = await as(asha, () => act.replyTo({ id: post, text: "One more from me", ...more })); if (!r.ok) throw new Error(r.message); return r.data!; };
  const mine = await wrote({ from: page.list[0]!.id }); expect([mine.length, mine[0]!.text, mine.at(-1)!.text]).toEqual([THREADS + 1, "Comment 25", "One more from me"]);
  expect(await wrote({})).toHaveLength(48);
});
test("an answer to somebody who is blocked stands on its own, in parts too", async () => {
  const theirs = await comment(dev, "Something from Dev"); await comment(ravi, "An answer to Dev", { to: String(theirs._id) });
  await Block.create({ _id: `${asha.id}:${dev.id}`, by: asha.id, who: dev.id } as object);
  const page = await commentsOf(post, asha); expect(page.list.map((r) => r.text)).toEqual(["An answer to Dev"]); expect(page.total).toBe(1);
  expect((await commentsOf(post, ravi)).list.map((r) => r.text)).toEqual(["Something from Dev", "An answer to Dev"]);
});
test("nobody reads earlier comments in the middle of an exam, or of a post that is gone", async () => {
  const look = (id: string) => as(asha, () => earlier(new Request(`http://x/api?post=${id}`)));
  await comment(dev, "Hello from Dev"); expect(await (await look(post)).json()).toMatchObject({ total: 1 }); expect(await (await look(String(new Types.ObjectId()))).json()).toEqual({ list: [], more: false, total: 0 });
  const exam = (await Exam.create({ title: "T", subject: "P", class: "T", teacherId: teacher.id, duration: 30, status: "published", startDate: new Date(), kind: "exam" } as object)) as unknown as { _id: Types.ObjectId };
  await Attempt.create({ studentId: asha.id, examId: exam._id, startedAt: new Date(), totalMarks: 1, answers: [] } as object); expect((await look(post)).ok).toBe(false);
});
test("of very many comments the newest are the ones that stay", async () => {
  const start = Date.now() - 1e6, parent = new Types.ObjectId();
  await Comment.collection.insertMany(Array.from({ length: 510 }, (_, i) => ({ batch: new Types.ObjectId(room), parent, author: new Types.ObjectId(asha.id), text: `c${i}`, privateFor: null, createdAt: new Date(start + i) })) as never);
  const all = (await commentsFor([parent], { id: asha.id, canTeach: false })).get(String(parent))!; expect([all.length, all[0]!.text, all.at(-1)!.text]).toEqual([500, "c10", "c509"]);
  await Reply.collection.insertMany(Array.from({ length: 310 }, (_, i) => ({ post: new Types.ObjectId(post), author: new Types.ObjectId(dev.id), text: `r${i}`, reports: [], createdAt: new Date(start + i) })) as never);
  const app = await repliesTo(post, asha); expect([app.length, app.at(-1)!.text]).toEqual([300, "r309"]);
});
test("only links that are true are kept, whatever the browser sends", async () => {
  const hidden = (await Course.create({ title: "Secret course", slug: "secret", published: false } as object).catch(() => null)) as { _id: Types.ObjectId } | null;
  await Block.create({ _id: `${dev.id}:${asha.id}`, by: dev.id, who: asha.id } as object);
  const made = await comment(asha, "@Meera Shah @Ravi Jain @Dev Malviya @React notes @Settings @Secret course", { mentions: [at(teacher), { name: "Ravi Jain", href: personHref(teacher.id) }, at(dev), { name: "React notes", href: "/notes/react" }, { name: "Settings", href: "/logout" }, ...(hidden ? [{ name: "Secret course", href: `/learn/${String(hidden._id)}` }] : [])] });
  expect(made.mentions).toEqual([at(teacher), { name: "React notes", href: "/notes/react" }]); expect(made.text).toContain("@Ravi Jain");
  expect((await as(asha, () => act.replyTo({ id: post, text: "@x", mentions: [{ name: "x", href: "https://bad.example" }] }))).ok).toBe(false);
});
test("whoever is named hears it once, and it leaves Activity with the comment", async () => {
  const made = await comment(asha, "@Ravi Jain and @Dev Malviya, look", { mentions: [at(ravi), at(dev)] });
  // The post is Ravi's, so he already hears that somebody commented on it.
  expect(await notices(ravi)).toEqual(["reply"]); expect(await notices(dev)).toEqual(["mention"]); expect(await notices(asha)).toEqual([]);
  expect(pushed.filter((p) => p.title === "Asha Verma mentioned you").map((p) => p.to)).toEqual([[dev.id]]);
  await as(asha, () => act.deleteReply({ id: String(made._id) })); expect(await notices(dev)).toEqual([]);
});
test("the list offers people who can be written to, and in a class only its own people", async () => {
  await Member.create({ _id: asha.id, following: [dev.id] } as object).catch(() => {});
  const names = async (u: ReadyUser, typed: string, where?: string) => (await suggest(u, typed, where)).map((s) => s.name);
  expect((await names(asha, ""))[0]).toBe("Aethria AI"); expect(await names(asha, "dev")).toContain("Dev Malviya"); expect(await names(asha, "dev", room)).not.toContain("Dev Malviya"); expect(await names(asha, "ravi", room)).toContain("Ravi Jain"); expect(await names(asha, "aeth", room)).toContain("Aethria AI");
  expect(await names(dev, "ravi", room)).not.toContain("Ravi Jain"); expect(await names({ ...dev, role: "tester" as Role }, "ravi")).not.toContain("Ravi Jain"); expect(await names(asha, "react")).toContain("React notes"); expect(await names(asha, "asha")).not.toContain("Asha Verma");
  await Block.create({ _id: `${dev.id}:${asha.id}`, by: dev.id, who: asha.id } as object); expect(await names(asha, "dev")).not.toContain("Dev Malviya");
});
test("Aethria answers under anyone's post when she is called, and the page that waits for her finds out", async () => {
  ai.said = { reply: "A function with a backpack." };
  const waits = async (u: ReadyUser, where: string, id: string) => (await as(u, () => called(new Request(`http://x/api?in=${where}&id=${id}&s=5`)))).json();
  expect(await waits(asha, "post", post)).toEqual({ answered: false });
  const made = await comment(asha, "@Aethria what is a closure?"), said = (await Reply.findOne({ author: bot }).lean<ReplyDoc>())!;
  expect(made.mentions).toEqual([{ name: "Aethria", href: personHref(bot) }]); expect([said.text, String(said.under)]).toEqual(["A function with a backpack.", String(made._id)]);
  expect(await waits(asha, "post", post)).toMatchObject({ answered: true, replies: [{ text: "@Aethria what is a closure?" }, { text: "A function with a backpack." }] });
  await comment(dev, "Nice explanation, thank you"); expect(await Reply.countDocuments({ author: bot })).toBe(1);
});
test("she answers in a class she isn't in, in private only to those two, and gives a hint for homework", async () => {
  ai.said = { reply: "Bring your charger too." };
  const news = String(((await Announcement.create({ batchId: room, teacherId: teacher.id, createdBy: teacher.id, title: "Laptop", message: "Bring your laptop" } as object)) as unknown as { _id: Types.ObjectId })._id);
  expect((await as(asha, () => addComment({ id: room, parent: news, text: "@Aethria anything else? @Ravi Jain @Dev Malviya", mentions: [at(ravi), at(dev)] }))).ok).toBe(true);
  expect((await commentsFor([news], { id: ravi.id, canTeach: false })).get(news)!.map((c) => [c.author, c.text, Boolean(c.ai)])).toEqual([["Asha Verma", "@Aethria anything else? @Ravi Jain @Dev Malviya", false], ["Aethria AI", "Bring your charger too.", true]]);
  expect((await Batch.findById(room).lean<{ students: Types.ObjectId[] }>())!.students.map(String)).not.toContain(bot);
  // Dev isn't in this class, so he hears nothing of it.
  expect(pushed.filter((p) => p.title === "Asha Verma mentioned you").map((p) => p.to)).toEqual([[ravi.id]]); expect(pushed.some((p) => p.to.includes(dev.id))).toBe(false);
  const work = String(((await Classwork.collection.insertOne({ batch: new Types.ObjectId(room), createdBy: new Types.ObjectId(teacher.id), title: "Loops", instructions: "Print 1 to 10", type: "assignment", status: "published" } as never)).insertedId));
  await as(asha, () => addComment({ id: room, parent: work, text: "@Aethria give me the code", privateFor: asha.id }));
  expect(ai.asked.at(-1)).toMatch(/Never solve it/); expect(ai.asked.at(-1)).toMatch(/Meera ji teaches here/); expect(ai.asked.at(-1)).not.toMatch(/The person you write to is/); expect(ai.asked.at(-1)).toContain("Print 1 to 10");
  expect((await Comment.find({ parent: work, author: bot }).lean<CommentDoc[]>()).map((c) => String(c.privateFor))).toEqual([asha.id]);
  expect((await as(dev, () => called(new Request(`http://x/api?in=class&id=${room}&s=5`)))).ok).toBe(false);
});
test("a teacher can call her in the announcement itself, and a student in the middle of an exam can't", async () => {
  ai.said = { reply: "Six o'clock, and I'm never late." };
  expect((await as(teacher, () => postAnnouncement({ id: room, message: "Class at 6. @Aethria say hello" }))).ok).toBe(true); const news = (await Announcement.findOne({ batchId: room }).lean<{ _id: Types.ObjectId }>())!;
  expect(await Comment.countDocuments({ parent: news._id, author: bot })).toBe(1);
  expect(ai.asked.at(-1)).toMatch(/The person you write to is Meera ji/); expect((await Comment.findOne({ parent: news._id, author: bot }).lean<CommentDoc>())!.text).toBe("Namaste Meera ji. Six o'clock, and I'm never late.");
  const exam = (await Exam.create({ title: "T", subject: "P", class: "T", teacherId: teacher.id, duration: 30, status: "published", startDate: new Date(), kind: "exam" } as object)) as unknown as { _id: Types.ObjectId };
  await Attempt.create({ studentId: asha.id, examId: exam._id, startedAt: new Date(), totalMarks: 1, answers: [] } as object);
  await as(asha, () => addComment({ id: room, parent: String(news._id), text: "@Aethria what is 7 x 8?" })); expect(await Comment.countDocuments({ parent: news._id, author: bot })).toBe(1);
});
test("she joins a chat between two people when called, sees only that message, and stays out for whoever blocked her", async () => {
  ai.said = { reply: "Print the variable inside the loop." };
  const write = (text: string) => as(teacher, () => sendMessage({ id: asha.id, text })), chat = chatOf(teacher.id, asha.id);
  await write("My secret plan is a surprise test"); expect(await ChatMessage.countDocuments({ chat })).toBe(1);
  await write("@Aethria why does a loop never end?"); expect(ai.asked).toHaveLength(1); expect(ai.asked[0]).toContain("why does a loop never end?"); expect(ai.asked[0]).not.toContain("surprise test");
  for (const [u, other] of [[teacher, asha], [asha, teacher]] as const) expect((await as(u, () => chatWith(u, other.id)))!.messages.at(-1)).toMatchObject({ text: "Namaste Meera ji. Print the variable inside the loop.", guest: true, mine: false });
  expect((await as(asha, () => chatRows(asha))).map((r) => r.unread)).not.toContain(0);
  await Block.create({ _id: `${asha.id}:${bot}`, by: asha.id, who: bot } as object); await write("@Aethria are you there?"); expect(await ChatMessage.countDocuments({ chat, from: bot })).toBe(1);
});
test("after a like she asks for a comment only where one would be new, and only somebody who may write", async () => {
  const like = async (u: ReadyUser, more: object = { nudge: true }) => { const r = await as(u, () => act.likePost({ id: post, on: true, ...more })); if (!r.ok) throw new Error(r.message); return r.data ?? null; };
  expect(await like(asha)).toEqual({ ji: "" }); expect(await like(teacher)).toEqual({ ji: "Meera ji" });
  // The phone app doesn't ask, and gets the answer it always got.
  expect(await like(dev, {})).toBeNull(); expect(await like(ravi)).toBeNull(); expect((await as(asha, () => act.likePost({ id: post, on: false, nudge: true })))).not.toHaveProperty("data.ji");
  await comment(asha, "It took me a while too"); expect(await like(asha)).toBeNull();
  await Member.updateOne({ _id: dev.id }, { $set: { paused: true } }, { upsert: true }); expect(await like(dev)).toBeNull(); expect((await Post.findById(post).lean<PostDoc>())!.likes.map(String)).toContain(dev.id);
});
test("when the AI is down she says nothing, and in a crisis the helpline still comes", async () => {
  await comment(asha, "@Aethria what is a closure?"); expect(await Reply.countDocuments({ author: bot })).toBe(0);
  await comment(asha, "@Aethria I want to die"); expect((await Reply.findOne({ author: bot }).lean<ReplyDoc>())!.text).toMatch(/14416/);
});
