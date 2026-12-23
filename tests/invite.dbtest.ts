import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { Batch, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, Role } from "@/lib/types";
import { joinClass, resetCode } from "@/server/actions/classes";
import { inviteFor, inviteQr, inviteUrl } from "@/server/invite";

let me: ReadyUser;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, getUser: async () => me, requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role!)) throw new AuthError("No"); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role) => { const u = (await User.create({ name: role, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name: role, role } as ReadyUser; };
const group = async (teacher: ReadyUser, code: string, more: object = {}) => String(((await Batch.create({ name: "Python, evening", code, teacherId: teacher.id, ...more } as object)) as unknown as { _id: Types.ObjectId })._id);
const members = async (id: string) => (await Batch.findById(id).lean<BatchDoc>())!.students.map(String);
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("the link shows the class first, and only the button joins", async () => {
  const teacher = await make("teacher"), asha = await make("student"), id = await group(teacher, "PYEVE7");
  expect(inviteUrl("PYEVE7")).toMatch(/\/join\/PYEVE7$/); expect(await inviteQr("PYEVE7")).toContain("<svg");
  expect(await inviteFor("pyeve7", asha)).toMatchObject({ id, name: "Python, evening", inside: false, canJoin: true, teacher: { name: "teacher" } });
  expect(await members(id)).toEqual([]);
  me = asha; expect(await joinClass({ code: "PYEVE7" })).toMatchObject({ ok: true, data: { id } });
  expect(await members(id)).toEqual([asha.id]); expect(await inviteFor("PYEVE7", asha)).toMatchObject({ inside: true });
});
test("a new code ends the old link, and an archived class has none", async () => {
  const teacher = await make("teacher"), ravi = await make("student"), id = await group(teacher, "OLDXY2"); await group(teacher, "GONEX2", { archivedAt: new Date() });
  me = teacher; expect(await resetCode({ id })).toMatchObject({ ok: true });
  for (const bad of ["OLDXY2", "GONEX2", "", "a/b", "$ne"]) expect(await inviteFor(bad, ravi), bad).toBeNull();
  me = ravi; expect(await joinClass({ code: "OLDXY2" })).toMatchObject({ ok: false });
  expect(await inviteFor((await Batch.findById(id).lean<BatchDoc>())!.code, ravi)).toMatchObject({ id });
});
test("staff see that it isn't for them, the class's own teacher goes in, and nobody can guess on and on", async () => {
  const teacher = await make("teacher"), other = await make("teacher"), guest = await make("fellowship"), id = await group(teacher, "STAFF2");
  expect(await inviteFor("STAFF2", teacher)).toMatchObject({ inside: true }); for (const u of [other, guest]) { expect(await inviteFor("STAFF2", u)).toMatchObject({ inside: false, canJoin: false }); me = u; expect(await joinClass({ code: "STAFF2" })).toMatchObject({ ok: false }); }
  expect(await members(id)).toEqual([]);
  const curious = await make("student"); for (let i = 0; i < 30; i++) await inviteFor(`GUESS${i}`, curious); await expect(inviteFor("STAFF2", curious)).rejects.toThrow("Too many tries");
});
