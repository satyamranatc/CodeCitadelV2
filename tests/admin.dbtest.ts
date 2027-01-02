import mongoose, { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import SubjectPage from "@/app/(app)/admin/subjects/[id]/page";
import Subjects from "@/app/(app)/admin/subjects/page";
import { Batch, Certificate, Group, Member, Subject, User } from "@/lib/models";
import { ARCHITECT_EMAIL } from "@/lib/admins";
import { canAny, type Permission } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { Role, UserDoc } from "@/lib/types";
import { pausePosting, removeMember } from "@/server/actions/community";
import { pickRole } from "@/server/actions/account";
import { removeFromGroup } from "@/server/actions/groups";
import { createClass, deleteClasswork, deleteLecture, postAnnouncement, saveClasswork, saveLecture, updateClass } from "@/server/actions/classes";
import { addTeacher, removeTeacher, saveCertificate, setCertificateStatus, setUserRole } from "@/server/actions/office";
import { subjectOf } from "@/server/classes";
import { profile } from "@/server/community";
import { reachable } from "@/server/messages";

let me: ReadyUser;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return {
    AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requirePageUser: async () => me, getUser: async () => me,
    requirePermission: async (...perms: Permission[]) => { if (!canAny(me, perms)) throw new AuthError("Not allowed."); return me; },
    requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; },
  };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const make = async (role: Role, email = `${new Types.ObjectId()}@example.com`, isApproved = true) => {
  const u = (await User.create({ name: role, email, role, isApproved } as object)) as unknown as { _id: Types.ObjectId };
  return { id: String(u._id), name: role, role } as ReadyUser;
};
const as = <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; return f(); };
let asha: ReadyUser, teacher: ReadyUser, other: ReadyUser, admin: ReadyUser;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => { [asha, teacher, other, admin] = await Promise.all([make("student"), make("teacher"), make("teacher"), make("admin")]); });
afterEach(() => vi.unstubAllEnvs());
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a certificate is issued and changed only by the admin", async () => {
  const form = { studentName: "Asha Rao", courseName: "Python", issueDate: "2026-12-01", certificateId: `T-${Date.now()}` };
  expect((await as(teacher, () => saveCertificate(form))).ok).toBe(false);
  expect((await as(admin, () => saveCertificate(form))).ok).toBe(true);
  const id = String((await Certificate.findOne({ certificateId: form.certificateId }).lean())!._id), now = async () => Certificate.findById(id).select("studentName status").lean();
  for (const u of [teacher, asha]) {
    expect((await as(u, () => saveCertificate({ ...form, id, studentName: "Someone Else" }))).ok).toBe(false);
    expect((await as(u, () => setCertificateStatus({ id, status: "revoked" }))).ok).toBe(false);
  }
  expect(await now()).toMatchObject({ studentName: "Asha Rao", status: "valid" });
  expect((await as(admin, () => setCertificateStatus({ id, status: "revoked" }))).ok).toBe(true);
  expect((await as(admin, () => setCertificateStatus({ id, status: "valid" }))).ok).toBe(true);
  expect((await as(admin, () => saveCertificate({ ...form, id, studentName: "Asha R Rao" }))).ok).toBe(true);
  expect(await now()).toMatchObject({ studentName: "Asha R Rao", status: "valid" });
  await Certificate.updateOne({ _id: id }, { issuedBy: null }); // an old one nobody's name is on
  expect((await as(teacher, () => setCertificateStatus({ id, status: "revoked" }))).ok).toBe(false);
  expect((await as(admin, () => setCertificateStatus({ id, status: "revoked" }))).ok).toBe(true);
});

test("the admin makes a class for a teacher, who runs it but can't add notes or a syllabus", async () => {
  expect((await as(teacher, () => createClass({ name: "Mine" }))).ok).toBe(false);
  expect((await as(admin, () => createClass({ name: "Py", teacherId: asha.id }))).ok).toBe(false); // a student can't be given a class
  const waiting = await make("teacher", undefined, false); expect((await as(admin, () => createClass({ name: "Py", teacherId: waiting.id }))).ok).toBe(false);
  const made = await as(admin, () => createClass({ name: "Py", teacherId: teacher.id })), id = made.ok ? made.data!.id : "", saved = async () => (await Batch.findById(id).lean())!;
  expect(String((await saved()).teacherId)).toBe(teacher.id);
  const work = { id, title: "T", links: [], status: "published" };
  expect(await as(teacher, () => saveClasswork({ ...work, type: "assignment" }))).toMatchObject({ ok: true });
  expect(await as(teacher, () => saveClasswork({ ...work, type: "material" }))).toMatchObject({ ok: false, message: expect.stringContaining("Only the admin") });
  const notes = await as(admin, () => saveClasswork({ ...work, type: "material" })), classworkId = notes.ok ? notes.data!.id : "";
  expect((await as(teacher, () => saveClasswork({ ...work, classworkId, type: "assignment" }))).ok).toBe(false); expect((await as(teacher, () => deleteClasswork({ id, classworkId }))).ok).toBe(false);
  expect((await as(other, () => saveLecture({ id, title: "L" }))).ok).toBe(false); expect((await as(teacher, () => saveLecture({ id, title: "L" }))).ok).toBe(true);
  const lectureId = String((await saved()).lectures[0]!._id); expect((await as(other, () => deleteLecture({ id, lectureId }))).ok).toBe(false);
  expect((await as(teacher, () => postAnnouncement({ id, message: "Hi" }))).ok).toBe(true);
  // A teacher's form can rename the class, but never hand it over or change its subject.
  const subject = new Types.ObjectId(); await Batch.updateOne({ _id: id }, { subjectId: subject });
  expect((await as(teacher, () => updateClass({ id, name: "Python", teacherId: other.id, studentsCanComment: true }))).ok).toBe(true);
  expect(await saved()).toMatchObject({ name: "Python" }); expect(String((await saved()).teacherId)).toBe(teacher.id); expect(String((await saved()).subjectId)).toBe(String(subject));
  expect((await as(admin, () => updateClass({ id, name: "Python", teacherId: other.id, studentsCanComment: true }))).ok).toBe(true);
  expect(String((await saved()).teacherId)).toBe(other.id); expect((await as(teacher, () => postAnnouncement({ id, message: "Hi" }))).ok).toBe(false);
});

test("there is one Architect, whatever role is saved, and a stray admin row is only a teacher", async () => {
  const email = `${new Types.ObjectId()}@example.com`, boss = await make("student", email), waiting = await make("teacher", undefined, false), stray = await make("admin");
  const group = String((await Group.create({ name: "Everyone", about: "", owner: asha.id, members: [boss.id, asha.id] } as object) as unknown as { _id: Types.ObjectId })._id);
  expect(await profile(boss.id, teacher)).toMatchObject({ role: "student", canModerate: true, canRemove: true });
  await User.updateOne({ _id: boss.id }, { email: ARCHITECT_EMAIL });
  const seen = await profile(boss.id, teacher);
  expect(seen).toMatchObject({ role: "admin", canModerate: false, canRemove: false }); expect(JSON.stringify(seen)).not.toContain(ARCHITECT_EMAIL);
  for (const f of [() => pausePosting({ id: boss.id, on: true }), () => removeMember({ id: boss.id, on: true }), () => removeFromGroup({ groupId: group, userId: boss.id })]) expect((await as(teacher, f)).ok).toBe(false);
  expect(await Member.countDocuments({ _id: boss.id })).toBe(0); expect(await Group.countDocuments({ _id: group, members: boss.id })).toBe(1);
  expect((await as(teacher, () => removeMember({ id: asha.id, on: true }))).ok).toBe(true); // a real student still can be
  expect(await profile(stray.id, asha)).toMatchObject({ role: "teacher" }); await User.deleteOne({ _id: boss.id });
  expect(await profile(waiting.id, asha)).toBeNull(); expect(await reachable(waiting.id)).toBeNull();
});

test("only the admin gives and takes back a teacher account", async () => {
  const find = (email: string) => User.findOne({ email }).lean(), email = `${new Types.ObjectId()}@example.com`, add = (e: string) => addTeacher({ email: e, invite: false });
  for (const u of [asha, teacher]) { expect((await as(u, () => add(email))).ok).toBe(false); expect((await as(u, () => removeTeacher({ id: other.id }))).ok).toBe(false); }
  expect(await find(email)).toBeNull();

  // Nobody signs in with it yet: the account waits, and forgetting it leaves nothing behind.
  expect((await as(admin, () => add(` ${email.toUpperCase()} `))).ok).toBe(true);
  const waiting = (await find(email))!;
  expect(waiting).toMatchObject({ role: "teacher", isApproved: true });
  expect((await as(admin, () => add(email))).ok).toBe(false);
  expect((await as(admin, () => removeTeacher({ id: String(waiting._id) }))).ok).toBe(true);
  expect(await find(email)).toBeNull();

  // A student who is already here changes, and changes back. Their account is never deleted.
  await User.updateOne({ _id: asha.id }, { auth0Id: `t|${asha.id}` });
  const mail = (await User.findById(asha.id).lean())!.email;
  expect((await as(admin, () => add(mail))).ok).toBe(true);
  expect(await User.findById(asha.id).lean()).toMatchObject({ role: "teacher", isApproved: true });
  expect((await as(admin, () => removeTeacher({ id: asha.id }))).ok).toBe(true);
  expect(await User.findById(asha.id).lean()).toMatchObject({ role: "student", isApproved: true });

  // An admin is never touched, and an old request can be deleted.
  const boss = ARCHITECT_EMAIL;
  const listed = await make("teacher", boss); expect((await as(admin, () => removeTeacher({ id: listed.id }))).ok).toBe(false); expect((await as(admin, () => add(boss))).ok).toBe(false);
  const asked = await make("teacher", undefined, false); expect((await as(admin, () => removeTeacher({ id: asked.id }))).ok).toBe(true);
  expect(await User.findById(asked.id).lean()).toMatchObject({ role: "student" });
});
test("The Architect can give any staff role from an account, and it opens only once the email is confirmed", async () => {
  const { toSession } = await vi.importActual<typeof import("@/lib/session")>("@/lib/session");
  const now = async () => (await User.findById(asha.id).lean<UserDoc>())!, give = (role: Role) => as(admin, () => setUserRole({ id: asha.id, role }));
  for (const u of [teacher, asha, await make("management")]) await as(u, () => setUserRole({ id: asha.id, role: "management" }).catch(() => null));
  expect((await now()).role).toBe("student");
  for (const role of ["teacher", "management", "management_plus"] as const) {
    expect(await give(role)).toMatchObject({ ok: true });
    expect(toSession(await now(), false)).toMatchObject({ role, approved: false });
    expect(toSession(await now(), true)).toMatchObject({ role, approved: true });
    // Back to learner, and nothing of it stays behind.
    await give("student");
    expect((await now()).addedAsTeacher).toBeUndefined();
    expect(toSession(await now(), false)).toMatchObject({ role: "student", approved: true });
  }
  // From one staff role straight to a bigger one is checked as well, also for an account that had none of this before.
  await User.updateOne({ _id: asha.id }, { $set: { role: "management", isApproved: true }, $unset: { addedAsTeacher: 1 } });
  await give("management_plus");
  expect(toSession(await now(), false).approved).toBe(false);
});
test("nobody can make themselves a teacher", async () => {
  const u = await make("student"); await User.updateOne({ _id: u.id }, { role: null }); me = u;
  expect((await pickRole({ role: "teacher" })).ok).toBe(false); expect((await User.findById(u.id).lean())!.role).toBeNull();
  expect((await pickRole({ role: "student" })).ok).toBe(true); expect((await User.findById(u.id).lean())!.role).toBe("student");
});

test("subjects from the original site open even when whole lists are missing", async () => {
  const ids = [new Types.ObjectId(), new Types.ObjectId()];
  await Subject.collection.insertMany([{ _id: ids[0], name: "Old, no lists" }, { _id: ids[1], name: "Old, half a list", modules: [{ _id: new Types.ObjectId(), title: "One" }], assignments: [{ code: "A1", title: "First" }] }] as never[]);
  await as(admin, () => Subjects());
  for (const id of ids) { await as(admin, () => SubjectPage({ params: Promise.resolve({ id: String(id) }), searchParams: Promise.resolve({}) })); expect(await subjectOf({ subjectId: id } as never)).toMatchObject({ name: expect.stringContaining("Old") }); }
  expect((await subjectOf({ subjectId: ids[1] } as never))!.assignments[0]).toMatchObject({ parts: [], guidelines: [] });
});
