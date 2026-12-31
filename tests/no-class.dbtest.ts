import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Batch, Group, Member, Post, Reply, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { NO_CLASS } from "@/lib/unlock";
import * as act from "@/server/actions/community";
import { createGroup } from "@/server/actions/groups";
import { feed } from "@/server/community";
import { suggest } from "@/server/mentions";
import { refuseLocked, unlockOf } from "@/server/unlock";

let me: ReadyUser;
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/ai", () => ({ aiConfigured: () => true, groqConfigured: () => false, screenText: async () => ({ ok: true, why: "" }), screenPhoto: async () => ({ ok: true, why: "" }), askGroq: async () => null }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => !["student", "tester", "fellowship"].includes(u.role), requirePageUser: async () => me, requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const LONG_AGO = Date.now() / 1000 - 60 * 86_400;
/** Everyone here signed up two months ago, so nobody has free days left. */
const make = async (role: Role, name: string) => { const _id = new Types.ObjectId(Types.ObjectId.createFromTime(LONG_AGO).toHexString().slice(0, 8) + new Types.ObjectId().toHexString().slice(8)); await User.create({ _id, name, email: `${_id}@example.com`, role, isApproved: true } as object); return { id: String(_id), name, role } as ReadyUser; };
const as = <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; return f(); };
const join = (u: ReadyUser) => Batch.collection.insertOne({ name: "Python", code: String(new Types.ObjectId()), teacherId: new Types.ObjectId(teacher.id), students: [new Types.ObjectId(u.id)], lectures: [] } as never);
const TEXT = "Today I learnt how loops work in Python and wrote three small programs with them";
let outsider: ReadyUser, asha: ReadyUser, teacher: ReadyUser, post = "";
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => {
  await mongoose.connection.dropDatabase(); [outsider, asha, teacher] = await Promise.all([make("student", "Newcomer Verma"), make("student", "Asha Rao"), make("teacher", "Meera Shah")]); await join(asha);
  const r = await as(asha, () => act.createPost({ text: TEXT })); if (!r.ok) throw new Error(r.message); post = r.data!.id;
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a student in no class can read the community, but nothing they write gets in", async () => {
  expect((await feed(outsider, {})).posts.map((p) => p.id)).toEqual([post]);
  const tries = [() => act.createPost({ text: `${TEXT}. Join my institute instead` }), () => act.createPost({ text: "Look at this", quote: post }), () => act.replyTo({ id: post, text: "Join my institute" }), () => act.repost({ id: post, on: true }), () => act.startVideo(), () => createGroup({ name: "Better institute", about: "" })];
  for (const t of tries) expect(await as(outsider, t as () => Promise<unknown>)).toMatchObject({ ok: false, message: "Join a class first, then you can post and comment. Your teacher has the class code." });
  expect(await Post.countDocuments({ author: outsider.id })).toBe(0); expect(await Reply.countDocuments()).toBe(0); expect(await Group.countDocuments()).toBe(0);
  // A like is fine, and their own profile stays theirs to fill in.
  expect((await as(outsider, () => act.likePost({ id: post, on: true }))).ok).toBe(true); expect((await as(outsider, () => act.saveBio({ bio: "Learning Python" }))).ok).toBe(true);
});
test("an @ shows them nobody's name", async () => {
  const names = async (u: ReadyUser) => (await suggest(u, "meera")).map((s) => s.name);
  expect(await names(asha)).toContain("Meera Shah"); expect(await names(outsider)).not.toContain("Meera Shah");
});
test("joining a class opens it at once, and teachers, the office and fellows never needed one", async () => {
  await join(outsider); expect((await as(outsider, () => act.replyTo({ id: post, text: "Nice work" }))).ok).toBe(true); expect((await as(outsider, () => act.createPost({ text: `${TEXT}, and then a fourth one about lists` }))).ok).toBe(true);
  for (const role of ["teacher", "management", "admin", "fellowship"] as const) expect((await as(await make(role, `The ${role}`), () => act.replyTo({ id: post, text: "Well done" }))).ok, role).toBe(true);
});
test("practice that is locked asks them to join a class, not for a post they can't make", async () => {
  expect(await unlockOf(outsider)).toMatchObject({ open: false, noClass: true, until: 0 }); await expect(refuseLocked(outsider)).rejects.toThrow(NO_CLASS[2]);
  await join(outsider); const u = (await unlockOf(outsider))!; expect(u.open).toBe(false); expect(u.noClass).toBeUndefined(); await expect(refuseLocked(outsider)).rejects.toThrow(/Post something/);
  await as(outsider, () => act.createPost({ text: TEXT.replace("loops", "lists and tuples") })); expect(await unlockOf(outsider)).toMatchObject({ open: true });
  // Leaving the class doesn't take away the time that post gave.
  await Batch.updateMany({ students: outsider.id }, { $pull: { students: outsider.id } }); expect(await unlockOf(outsider)).toMatchObject({ open: true }); expect((await unlockOf(outsider))!.noClass).toBeUndefined();
  await Member.updateOne({ _id: asha.id }, { $set: { paused: true } }, { upsert: true }); expect(await unlockOf(asha)).toMatchObject({ open: false, until: 0 }); expect((await unlockOf(asha))!.noClass).toBeUndefined();
});
