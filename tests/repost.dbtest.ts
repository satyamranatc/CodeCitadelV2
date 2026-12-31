import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Batch, Block, CallbackRequest, Notice, Post, User } from "@/lib/models";
import { can, isStaffRole, type Permission } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import * as act from "@/server/actions/community";
import * as office from "@/server/actions/office";
import { feed, onePost } from "@/server/community";
import { eraseStudent } from "@/server/erase";

let me: ReadyUser;
vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {} }));
vi.mock("@/lib/ai", () => ({ aiConfigured: () => false, screenText: async () => null, screenPhoto: async () => null }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: async () => {}, clientIp: async () => "127.0.0.1" }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  class ForbiddenError extends AuthError {}
  return {
    AuthError, ForbiddenError, isStaff: (u: ReadyUser) => isStaffRole(u.role), requirePageUser: async () => me, requirePollingUser: async () => me,
    requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; },
    requirePermission: async (...p: Permission[]) => { if (!p.some((x) => can(me as never, x))) throw new AuthError("Not allowed."); return me; },
  };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

/** Students write only once they are in a class, so each of them is put in one. */
const klass = (id: string) => Batch.collection.insertOne({ name: "Python", code: id, teacherId: new Types.ObjectId(), students: [new Types.ObjectId(id)] } as never);
const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; if (role === "student") await klass(String(u._id)); return { id: String(u._id), name, role } as ReadyUser; };
const as = <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; return f(); };
const write = async (u: ReadyUser, text: string, extra: object = {}) => { const r = await as(u, () => act.createPost({ text, ...extra })); if (!r.ok) throw new Error(r.message); return r.data!; };
const pass = (u: ReadyUser, id: string, on = true) => as(u, () => act.repost({ id, on }));
const count = async (id: string) => (await Post.findById(id).lean())?.reposts ?? 0;
let asha: ReadyUser, ravi: ReadyUser, neha: ReadyUser, manager: ReadyUser, teacher: ReadyUser;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); await Notice.init(); });
beforeEach(async () => { await Promise.all([Post, Notice, Block, CallbackRequest].map((m) => (m as typeof Post).deleteMany({}))); [asha, ravi, neha, manager, teacher] = await Promise.all([make("student", "Asha"), make("student", "Ravi"), make("student", "Neha"), make("management", "Pooja"), make("teacher", "Rahul")]); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a repost shows the post again with who passed it on, counts once, and can be taken back", async () => {
  const p = await write(asha, "I built a small calculator with HTML and JavaScript today");
  for (let i = 0; i < 2; i++) expect((await pass(ravi, p.id)).ok).toBe(true);
  expect(await count(p.id)).toBe(1);
  expect(await Notice.countDocuments({ to: asha.id, kind: "repost" })).toBe(1);
  const profile = await feed(neha, { by: ravi.id });
  expect(profile.posts).toHaveLength(1);
  expect(profile.posts[0]).toMatchObject({ plain: true, author: { name: "Ravi" }, repost: { id: p.id, author: { name: "Asha" }, reposts: 1 } });
  expect((await onePost(p.id, ravi))!.reposted).toBe(true); expect((await onePost(p.id, neha))!.reposted).toBe(false);
  // The whole feed shows it once, not once for each person.
  expect((await feed(neha, {})).posts).toHaveLength(1);
  expect((await pass(ravi, p.id, false)).ok).toBe(true); expect((await pass(ravi, p.id, false)).ok).toBe(true);
  expect(await count(p.id)).toBe(0); expect(await Post.countDocuments()).toBe(1);
});
test("passing on a repost credits the writer, and a quote carries the post under its own words", async () => {
  const p = await write(asha, "Loops became easy after I drew them on paper first"); await pass(ravi, p.id);
  const plain = (await Post.findOne({ plain: true }).lean())!;
  expect((await pass(neha, String(plain._id))).ok).toBe(true); expect(await count(p.id)).toBe(2);
  expect((await as(neha, () => act.createPost({ text: "", quote: p.id }))).ok).toBe(false);
  const q = await write(neha, "This helped me too, try it with nested loops", { quote: p.id });
  expect(q).toMatchObject({ text: "This helped me too, try it with nested loops", repost: { id: p.id } });
  await as(asha, () => act.deletePost({ id: p.id }));
  expect(await Post.countDocuments({ plain: true })).toBe(0);
  expect(await onePost(q.id, ravi)).toMatchObject({ gone: true, text: q.text });
});
test("someone you blocked never comes back through a friend's repost, and the phone app gets no empty posts", async () => {
  const p = await write(asha, "Here is how I remember the order of CSS rules"); await pass(ravi, p.id);
  await Block.create({ _id: `${neha.id}:${asha.id}`, by: neha.id, who: asha.id });
  expect((await feed(neha, {})).posts).toHaveLength(0); expect((await pass(neha, p.id)).ok).toBe(false);
  expect((await feed(ravi, {}, false)).posts.every((x) => x.text)).toBe(true);
});
test("deleting an account takes its reposts out of the counts", async () => {
  const p = await write(asha, "My first Python project is a quiz for my little brother"); await pass(ravi, p.id); await pass(neha, p.id);
  const own = await write(ravi, "I finished the whole JavaScript syllabus this week"); await pass(neha, own.id);
  await eraseStudent(ravi.id, manager.id);
  expect(await count(p.id)).toBe(1); expect(await Post.countDocuments({ repost: own.id })).toBe(0);
});

const firm = { kind: "company", name: "Meera", classOrSchool: "Bright Labs", contactNumber: "98765 43210", email: "hr@example.com", roles: "Python developer", openings: "3", message: "", status: "pending", adminNotes: "" };
test("managers write enquiries down, change, move and delete them; teachers and students can't", async () => {
  for (const u of [asha, teacher]) { expect((await as(u, () => office.saveEnquiry(firm))).ok).toBe(false); expect((await as(u, () => office.deleteEnquiry({ id: String(new Types.ObjectId()) }))).ok).toBe(false); }
  expect((await as(manager, () => office.saveEnquiry(firm))).ok).toBe(true);
  const row = (await CallbackRequest.findOne().lean())!, id = String(row._id);
  expect(row).toMatchObject({ kind: "company", classOrSchool: "Bright Labs", openings: 3, addedBy: "Pooja" });
  expect((await as(manager, () => office.saveEnquiry({ ...firm, id, openings: "", adminNotes: "Call on Monday" }))).ok).toBe(true);
  expect((await as(manager, () => office.markEnquiry({ id, status: "contacted" }))).ok).toBe(true);
  expect(await CallbackRequest.findById(id).lean()).toMatchObject({ status: "contacted", openings: null, adminNotes: "Call on Monday", addedBy: "Pooja" });
  expect((await as(asha, () => office.markEnquiry({ id, status: "resolved" }))).ok).toBe(false);
  expect((await as(manager, () => office.deleteEnquiry({ id }))).ok).toBe(true); expect(await CallbackRequest.countDocuments()).toBe(0);
  expect((await as(manager, () => office.markEnquiry({ id, status: "resolved" }))).ok).toBe(false);
});
test("the public forms save who is asking and nothing they were not asked for", async () => {
  const form = (o: object) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, String(v)); return f; };
  expect((await office.requestCallback(null, form({ ...firm, status: "resolved", adminNotes: "x", addedBy: "Pooja" }))).ok).toBe(true);
  const row = (await CallbackRequest.findOne().lean())!;
  expect(row).toMatchObject({ kind: "company", status: "pending", adminNotes: "", roles: "Python developer" }); expect(row.addedBy).toBeUndefined();
  expect((await office.requestCallback(null, form({ ...firm, roles: "" }))).ok).toBe(false);
  expect((await office.requestCallback(null, form({ name: "Asha", classOrSchool: "Class 12", contactNumber: "9876543210" }))).ok).toBe(true);
  expect(await CallbackRequest.countDocuments({ kind: "student" })).toBe(1);
});
