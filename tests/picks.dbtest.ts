import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Batch, Member, Post, PostImage, Reply, User } from "@/lib/models";
import { isStaffRole } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import * as act from "@/server/actions/community";
import { feed, onePost } from "@/server/community";

let me: ReadyUser;
const later: Promise<unknown>[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => void later.push(Promise.resolve(f())) }));
let verdict: { ok: boolean; why: string } | null = { ok: true, why: "" }, rules = "";
vi.mock("@/lib/ai", () => ({ aiConfigured: () => true, screenText: async (_: unknown, r: string) => { rules = r; return verdict; }, screenPhoto: async () => verdict }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
const read = vi.fn(async () => {}), mailed = vi.fn(async () => {});
vi.mock("@/server/aethria", () => ({ aethriaReads: () => read(), aethriaPosts: async () => {}, aethriaAnswersReply: async () => {} }));
vi.mock("@/server/email-notify", () => ({ tellTeacherPost: () => mailed(), mailReply: async () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  class ForbiddenError extends AuthError {}
  return {
    AuthError, ForbiddenError, isStaff: (u: ReadyUser) => isStaffRole(u.role), requirePageUser: async () => me, requirePollingUser: async () => me,
    requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; },
  };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

/** Students write only once they are in a class, so each of them is put in one. */
const klass = (id: string) => Batch.collection.insertOne({ name: "Python", code: id, teacherId: new Types.ObjectId(), students: [new Types.ObjectId(id)] } as never);
const make = async (role: Role) => { const u = (await User.create({ name: role, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; if (role === "student") await klass(String(u._id)); return { id: String(u._id), name: role, role } as ReadyUser; };
const as = <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; return f(); };
const book = { type: "book", title: "Automate the Boring Stuff", link: "", why: "Small programs you can use the same day." };
const share = async (u: ReadyUser, extra: object = {}) => { const r = await as(u, () => act.savePick({ ...book, ...extra })); if (!r.ok) throw new Error(r.message); return r.data!; };
let asha: ReadyUser, teacher: ReadyUser, other: ReadyUser, admin: ReadyUser, office: ReadyUser;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => { verdict = { ok: true, why: "" }; await Post.deleteMany({}); [asha, teacher, other, admin, office] = await Promise.all((["student", "teacher", "teacher", "admin", "management"] as const).map(make)); });
afterAll(async () => { await Promise.all(later); await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("only staff can recommend, and the post box can't be used to get around it", async () => {
  for (const role of ["student", "tester", "fellowship"] as const) expect((await as(await make(role), () => act.savePick(book))).ok).toBe(false);
  expect((await as(asha, () => act.createPost({ kind: "pick", text: "Read this one book, it is good", pick: book }))).ok).toBe(false);
  expect(await Post.countDocuments()).toBe(0);
  for (const u of [teacher, admin, office]) expect((await share(u)).pick).toEqual(book);
});

test("everyone in the community sees it, with its words whole for older apps", async () => {
  const p = await share(teacher, { type: "video", link: "youtu.be/dQw4w9WgXcQ" }), seen = (await onePost(p.id, asha))!;
  expect(seen).toMatchObject({ kind: "pick", canDelete: false, pick: { type: "video", link: "https://youtu.be/dQw4w9WgXcQ" } });
  expect(seen.text).toBe(`${book.title}\n${book.why}\nhttps://youtu.be/dQw4w9WgXcQ`);
  for (const q of [{ tab: "all" }, { tab: "teachers" }, { tab: "picks" }]) expect((await feed(asha, q)).posts.map((x) => x.id)).toEqual([p.id]);
});

test("a long list stays on the profile and under Recommendations, out of the main feed", async () => {
  const b = await share(teacher); await Post.updateOne({ _id: b.id }, { $set: { quiet: true } });
  const ids = async (q: object) => (await feed(asha, q)).posts.map((p) => p.id);
  for (const q of [{ tab: "picks" }, { by: teacher.id, tab: "picks" }, { by: teacher.id }]) expect(await ids(q)).toEqual([b.id]);
  for (const q of [{ tab: "all" }, { tab: "teachers" }, {}]) expect(await ids(q)).toEqual([]);
});

test("staff name their own collection, change it and clear it", async () => {
  const { profile } = await import("@/server/community"), seen = async () => (await profile(teacher.id, asha))!.picks, save = (u: ReadyUser, title: string, about = "") => as(u, () => act.savePicksHeading({ title, about }));
  expect((await save(teacher, "Beyond the Code", "Books and films.")).ok).toBe(true); expect(await seen()).toEqual({ title: "Beyond the Code", about: "Books and films." });
  expect((await save(teacher, "", "Only this")).ok).toBe(false); expect((await save(asha, "Mine")).ok).toBe(false);
  expect((await save(teacher, "")).ok).toBe(true); expect(await seen()).toBe(null);
});

test("the filter shows one kind, only recommendations, and pages without repeats", async () => {
  await as(teacher, () => act.createPost({ text: "Today we looked at #Python loops" })); const talk = (await feed(asha, { by: teacher.id })).posts[0]!.id;
  const b = await share(teacher), m = await share(other, { type: "movie", title: "The Imitation Game" });
  const ids = async (q: object) => (await feed(asha, q)).posts.map((p) => p.id);
  expect(await ids({ tab: "picks" })).toEqual([m.id, b.id]);
  expect(await ids({ tab: "picks", by: teacher.id })).toEqual([b.id]); expect(await ids({ tab: "posts", by: teacher.id })).toEqual([talk]);
  expect(await ids({ tab: "picks", type: "book" })).toEqual([b.id]);
  expect(await ids({ tab: "picks", type: "pdf" })).toEqual([]);
  expect(await ids({ tab: "picks", before: m.id })).toEqual([b.id]);
  const { GET } = await import("@/app/api/community/feed/route"), get = (q: string) => as(asha, () => GET(new Request(`http://x/api/community/feed?${q}&before=${"f".repeat(24)}`)));
  expect((await (await get("tab=picks&type=movie")).json()).posts.map((p: { id: string }) => p.id)).toEqual([m.id]);
  expect((await get("tab=picks&type=song")).status).toBe(400);
});

test("bad links, missing words and unknown kinds are refused", async () => {
  for (const bad of [{ link: "javascript:alert(1)" }, { link: "http://example.com" }, { link: "https://bank.com@evil.com" }, { type: "video" }, { type: "pdf" }, { type: "link" }, { type: "song" }, { title: "  " }, { why: "" }, { title: "x".repeat(121) }, { why: "x".repeat(281) }]) expect((await as(teacher, () => act.savePick({ ...book, ...bad }))).ok, JSON.stringify(bad)).toBe(false);
  expect(await Post.countDocuments()).toBe(0);
});

test("only its writer can change it, and likes and replies stay", async () => {
  const { id } = await share(teacher), next = { ...book, id, type: "movie", title: "Hidden Figures", link: "https://example.com/film" };
  await as(asha, () => act.likePost({ id, on: true })); await as(asha, () => act.replyTo({ id, text: "I liked this one too" }));
  for (const u of [asha, other, admin]) expect((await as(u, () => act.savePick(next))).ok).toBe(false);
  expect((await onePost(id, asha))!.pick!.title).toBe(book.title);
  const r = await as(teacher, () => act.savePick(next));
  expect(r).toMatchObject({ ok: true, data: { id, likes: 1, replies: 1, pick: { type: "movie", title: "Hidden Figures" } } });
  const plain = await as(teacher, () => act.createPost({ text: "Today we looked at #Python loops" }));
  expect((await as(teacher, () => act.savePick({ ...book, id: (plain as { data: { id: string } }).data.id }))).ok).toBe(false);
});

test("its writer or any staff member can delete it, a student can't, and a student can save and report it", async () => {
  const mine = await share(teacher), theirs = await share(other);
  expect((await as(asha, () => act.deletePost({ id: mine.id }))).ok).toBe(false);
  await as(asha, () => act.savePost({ id: mine.id, on: true })); expect((await feed(asha, { tab: "saved" })).posts.map((p) => p.id)).toEqual([mine.id]);
  await as(asha, () => act.report({ id: mine.id, what: "post" })); expect((await onePost(mine.id, teacher))!.reports).toBe(1);
  await as(asha, () => act.replyTo({ id: mine.id, text: "I liked this one too" }));
  expect((await as(teacher, () => act.deletePost({ id: mine.id }))).ok).toBe(true); expect(await Reply.countDocuments({ post: mine.id })).toBe(0);
  expect((await as(teacher, () => act.deletePost({ id: theirs.id }))).ok).toBe(true);
});

test("it is read by its own rule before it is saved, also after a change", async () => {
  const { id } = await share(teacher); expect(rules).toContain("does not have to be about technology");
  verdict = { ok: false, why: "off" }; expect(await as(teacher, () => act.savePick(book))).toMatchObject({ ok: false, message: expect.stringContaining("recommendation") });
  verdict = { ok: false, why: "sexual" }; expect((await as(teacher, () => act.savePick({ ...book, id, title: "Something else" }))).ok).toBe(false);
  expect((await onePost(id, asha))!.pick!.title).toBe(book.title);
});

test("a paused teacher can't recommend, and nobody is emailed about a movie", async () => {
  await share(teacher); await Promise.all(later); expect(read).toHaveBeenCalled(); expect(mailed).not.toHaveBeenCalled();
  await Member.updateOne({ _id: teacher.id }, { $set: { paused: true } }, { upsert: true });
  expect((await as(teacher, () => act.savePick(book))).ok).toBe(false);
});

test("a recommendation can have a picture, which stays, changes and goes when its writer says so", async () => {
  const image = { data: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString("base64"), width: 600, height: 900 };
  const p = await share(teacher, { image }), first = p.image!.id, change = (extra: object) => as(teacher, () => act.savePick({ ...book, id: p.id, ...extra }));
  expect(p.image).toMatchObject({ width: 600, height: 900 });
  expect(await change({ title: "Clean Code" })).toMatchObject({ ok: true, data: { image: { id: first } } });
  const r = await change({ image: { ...image, width: 500 } }) as { data: { image: { id: string } } };
  expect(r.data.image.id).not.toBe(first); expect(await PostImage.countDocuments({ owner: teacher.id })).toBe(1);
  expect((await feed(asha, { tab: "photos" })).posts).toEqual([]);
  verdict = { ok: false, why: "sexual" }; expect((await change({ image })).ok).toBe(false); verdict = { ok: true, why: "" };
  expect(await change({ image: null })).toMatchObject({ ok: true, data: { image: null } }); expect(await PostImage.countDocuments({ owner: teacher.id })).toBe(0);
});
