import { createECDH } from "node:crypto";
import mongoose, { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { POST } from "@/app/api/notifications/route";
import { hashOf } from "@/lib/app-token";
import { Announcement, AppSession, Attempt, Batch, Block, Browser, Classwork, Device, Exam, Post, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import type { WebNote } from "@/lib/web-push";
import { addComment, postAnnouncement } from "@/server/actions/classes";
import { createPost, follow, likePost, replyTo, repost } from "@/server/actions/community";
import { sendMessage } from "@/server/actions/messages";
import { sendPush } from "@/server/push";

let me: ReadyUser, jobs: Promise<unknown>[] = [], told: (WebNote & { to: string })[] = [], gone: string[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => void jobs.push(Promise.resolve().then(f)) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/ai", async (real) => ({ ...(await real<object>()), aiConfigured: () => false }));
vi.mock("@/server/moderate", async (real) => ({ ...(await real<object>()), checkPost: async () => {} }));
vi.mock("@/server/aethria", () => ({ aethriaReads: async () => {}, aethriaPosts: async () => {}, aethriaAnswersReply: async () => {}, aethriaAnswersChat: async () => {}, ensureAethria: async () => "0".repeat(24) }));
vi.mock("@/lib/web-push", async (real) => ({ ...(await real<object>()), tellBrowser: async (address: string, _keys: unknown, note: WebNote) => { if (gone.includes(address)) return "gone"; told.push({ ...note, to: address.split("/").at(-1)! }); return "sent"; } }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", needsName: () => false, requirePageUser: who, getUser: async () => me, requireUser: who, requirePollingUser: who, requirePermission: who };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (name: string, role: Role = "student") => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
const address = (n: string) => `https://fcm.googleapis.com/fcm/send/${n}`, keys = () => { const c = createECDH("prime256v1"); c.generateKeys(); return { p256dh: c.getPublicKey("base64url"), auth: Buffer.alloc(16, 1).toString("base64url") }; };
const turn = async (u: ReadyUser, body: object, from = "same-origin") => { me = u; return (await POST(new Request("https://site.example/api/notifications", { method: "POST", headers: { "sec-fetch-site": from }, body: JSON.stringify(body) }))).status; };
const settle = async () => { while (jobs.length) await Promise.all(jobs.splice(0)); };
const news = async (u: ReadyUser, f: () => Promise<{ ok: boolean }>) => { told = []; me = u; expect(await f()).toMatchObject({ ok: true }); await settle(); return told.map((t) => [t.to, t.title, t.body, t.href]); };
let asha: ReadyUser, ravi: ReadyUser, teacher: ReadyUser, batch: string;
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => {
  vi.stubEnv("AUTH0_SECRET", "a-secret-only-for-tests"); vi.stubEnv("RESEND_API_KEY", ""); await mongoose.connection.dropDatabase(); jobs = []; told = []; gone = [];
  [asha, ravi, teacher] = await Promise.all([make("Asha Rao"), make("Ravi Das"), make("Kavita Joshi", "teacher")]); const id = new Types.ObjectId(); batch = String(id);
  await Batch.collection.insertOne({ _id: id, name: "Python", code: batch, teacherId: new Types.ObjectId(teacher.id), students: [asha, ravi].map((s) => new Types.ObjectId(s.id)), lectures: [] } as never);
  for (const [u, n] of [[asha, "asha"], [ravi, "ravi"], [teacher, "kavita"]] as const) expect(await turn(u, { on: true, endpoint: address(n), keys: keys() })).toBe(200);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a browser belongs to whoever turned it on last, and only they can turn it off", async () => {
  await turn(ravi, { on: true, endpoint: address("asha"), keys: keys() }); await sendPush([asha.id], { title: "a", body: "b", href: "/", channel: "reminders" }); expect(told).toEqual([]);
  await turn(asha, { on: false, endpoint: address("asha") }); expect(await Browser.countDocuments({ user: ravi.id })).toBe(2); await turn(ravi, { on: false, endpoint: address("asha") }); expect(await Browser.countDocuments({ user: ravi.id })).toBe(1);
  for (const bad of [{ on: true, endpoint: "https://evil.com/x", keys: keys() }, { on: true, endpoint: address("x"), keys: { p256dh: "x", auth: "y" } }, { on: true, endpoint: address("x") }]) expect(await turn(asha, bad)).toBe(400);
  expect(await turn(asha, { on: true, endpoint: address("x"), keys: keys() }, "cross-site")).toBe(403);
  for (let i = 0; i < 12; i++) await turn(asha, { on: true, endpoint: address(`many${i}`), keys: keys() }); expect(await Browser.countDocuments({ user: asha.id })).toBe(10);
});
test("one that is gone, unused for three months, or in an exam hears nothing", async () => {
  const say = async () => { told = []; await sendPush([asha.id, ravi.id], { title: "a", body: "b", href: "/", channel: "reminders" }); return told.map((t) => t.to).sort(); };
  expect(await say()).toEqual(["asha", "ravi"]); await Browser.updateOne({ _id: address("asha") }, { seenAt: new Date(Date.now() - 91 * 86_400_000) }); expect(await say()).toEqual(["ravi"]);
  const exam = (await Exam.create({ title: "E", subject: "S", duration: 60, startDate: new Date(), teacherId: teacher.id, status: "published", batches: [batch], class: "x" } as object)) as unknown as { _id: Types.ObjectId };
  await Attempt.create({ examId: exam._id, studentId: ravi.id, status: "in-progress", startedAt: new Date(), answers: [] } as object); expect(await say()).toEqual([]); await Attempt.deleteMany({});
  gone = [address("ravi")]; expect(await say()).toEqual([]); expect(await Browser.exists({ _id: address("ravi") })).toBeNull();
});
test("class news and messages reach the browser too, and a message never says what was written", async () => {
  expect((await news(teacher, () => postAnnouncement({ id: batch, message: "No class tomorrow" }))).sort()).toEqual(["asha", "ravi"].map((n) => [n, "Python", "No class tomorrow", `/classes/${batch}`]));
  expect(await news(teacher, () => sendMessage({ id: asha.id, text: "Your secret marks" }))).toEqual([["asha", "Kavita Joshi", "Sent you a message", `/messages/${teacher.id}`]]);
});
test("likes, reposts, replies and follows reach whose they are, once, and nobody they keep apart from", async () => {
  const post = String(((await Post.create({ author: asha.id, text: "My first page is live" } as object)) as unknown as { _id: Types.ObjectId })._id), href = `/community/${post}`, other = await make("Dev Shah");
  expect(await news(ravi, () => likePost({ id: post, on: true }))).toEqual([["asha", "Ravi Das liked your post", "My first page is live", href]]); expect(told[0]).toMatchObject({ card: true, quiet: true, tag: `like:${post}` });
  await news(ravi, () => likePost({ id: post, on: false })); expect(await news(ravi, () => likePost({ id: post, on: true }))).toEqual([]); expect(await news(asha, () => likePost({ id: post, on: true }))).toEqual([]);
  // Many likes on one post are one notification an hour. All of them are under Activity.
  expect(await news(other, () => likePost({ id: post, on: true }))).toEqual([]);
  expect(await news(ravi, () => repost({ id: post, on: true }))).toEqual([["asha", "Ravi Das reposted your post", "My first page is live", href]]);
  expect(await news(ravi, () => follow({ id: asha.id, on: true }))).toEqual([["asha", "Ravi Das follows you", "See their profile, or follow them back.", `/community/people/${ravi.id}`]]);
  expect(await news(ravi, () => replyTo({ id: post, text: "So good!" }))).toEqual([["asha", "Ravi Das replied to your post", "So good!", href]]);
  await Block.create({ _id: `${asha.id}:${other.id}`, by: asha.id, who: other.id } as object); expect(await news(other, () => likePost({ id: post, on: true }))).toEqual([]);
});
test("a class comment reaches the teacher and those who wrote there, a private one only the other of the two", async () => {
  const said = String(((await Announcement.create({ title: "Hi", message: "Hi", batchId: batch, createdBy: teacher.id, targetRole: "student" } as object)) as unknown as { _id: Types.ObjectId })._id);
  const work = String(((await Classwork.create({ batch, type: "assignment", title: "Loops", status: "published", createdBy: teacher.id } as object)) as unknown as { _id: Types.ObjectId })._id), at = `/classes/${batch}/classwork/${work}`;
  const write = (u: ReadyUser, parent: string, privateFor?: string) => news(u, () => addComment({ id: batch, parent, text: "My marks are secret", ...(privateFor && { privateFor }) }));
  expect(await write(asha, said)).toEqual([["kavita", "Asha Rao commented", "Python", `/classes/${batch}`]]);
  expect((await write(ravi, said)).map((n) => n[0]).sort()).toEqual(["asha", "kavita"]); expect((await write(teacher, said)).map((n) => n[0]).sort()).toEqual(["asha", "ravi"]);
  expect(await write(ravi, work, ravi.id)).toEqual([["kavita", "Ravi Das commented", "Loops", `${at}?student=${ravi.id}`]]); expect(await write(teacher, work, ravi.id)).toEqual([["ravi", "Kavita Joshi commented", "Loops", at]]);
  // What was said in private doesn't make someone part of the open talk.
  expect((await write(asha, work)).map((n) => n[0])).toEqual(["kavita"]); await Batch.updateOne({ _id: batch }, { $pull: { students: asha.id } } as object); expect(await write(teacher, work)).toEqual([]); expect(await write(teacher, work, asha.id)).toEqual([]);
});
test("a teacher's first post of the day reaches every student, by email only without the phone app", async () => {
  vi.stubEnv("RESEND_API_KEY", "test"); const mails: string[] = [];
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => { if (String(url).includes("resend")) { mails.push(...[JSON.parse(init.body)].flat().map((m: { to: string[] }) => m.to[0]!)); return Response.json({}); } return Response.json({ data: [{ status: "ok", id: "r" }] }); });
  await AppSession.create({ _id: hashOf("k"), user: asha.id, verified: true, kind: "token", challenge: "", expiresAt: new Date(Date.now() + 60_000) } as object); await Device.create({ _id: "ExponentPushToken[a]", user: asha.id, session: hashOf("k"), seenAt: new Date() } as object);
  const r = (await User.findById(ravi.id).lean<{ email: string }>())!.email, sent = await news(teacher, () => createPost({ text: "Read this before Monday" }));
  expect(sent.map((n) => [n[0], n[1], n[2]]).sort()).toEqual([["asha", "Kavita Joshi shared something", "Read this before Monday"], ["ravi", "Kavita Joshi shared something", "Read this before Monday"]]); expect(mails).toEqual([r]);
  expect(await news(teacher, () => createPost({ text: "And one more thing" }))).toEqual([]); expect(await news(ravi, () => createPost({ text: "I made a page today" }))).toEqual([]); expect(mails).toEqual([r]);
});
