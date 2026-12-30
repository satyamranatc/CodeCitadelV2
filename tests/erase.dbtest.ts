import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import * as M from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { askDeletion, keepAccount } from "@/server/actions/account";
import { finishDeletion } from "@/server/actions/office";
import { eraseStudent } from "@/server/erase";

let me: ReadyUser, cloudDown = false;
const dropped: string[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/cloud-photos", () => ({ cloudPhotos: () => true, photoUrl: () => "", putPhoto: async () => {}, dropMedia: async ({ id }: { id: unknown }) => { if (cloudDown) throw new Error("down"); dropped.push(String(id)); } }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", getUser: async () => me, requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("No"); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const oid = () => new Types.ObjectId();
const make = async (role: Role) => { const u = (await M.User.create({ name: role, email: `${oid()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name: role, role } as ReadyUser; };
/** Saved without the model's own checks: only where the person's id sits matters here. */
const put = (m: { collection: { insertOne: (d: object) => Promise<unknown> } }, d: object) => m.collection.insertOne(d);
/** Every document in the whole database that names this person anywhere. */
const traces = async (id: string) => {
  const db = mongoose.connection.db!, found: string[] = [];
  for (const { name } of await db.listCollections().toArray()) for (const d of await db.collection(name).find().toArray()) if (JSON.stringify(d).includes(id)) found.push(name);
  return found;
};
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => { await mongoose.connection.dropDatabase(); cloudDown = false; dropped.length = 0; });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

async function fill(s: string, friend: string, teacher: string) {
  const S = new Types.ObjectId(s), F = new Types.ObjectId(friend), T = new Types.ObjectId(teacher), mine = oid(), theirs = oid(), photo = oid(), chat = [s, friend].sort().join(":");
  for (const m of [M.Lab, M.LabDay, M.ReadDay, M.Resume, M.Interview]) { await put(m, { _id: `${s}:a` }); await put(m, { _id: `${friend}:a` }); }
  await put(M.Speaking, { _id: s }); await put(M.Speaking, { _id: friend }); await put(M.TelegramLink, { _id: S }); await put(M.TelegramLink, { _id: F }); await put(M.CallNumber, { _id: S, number: "9000000001" }); await put(M.CallNumber, { _id: F, number: "9000000002" }); await put(M.Browser, { _id: "b:1", user: S }); await put(M.Browser, { _id: "b:2", user: F });
  for (const m of [M.Design, M.Solve, M.DataLab, M.Talk, M.ProjectBuild, M.CourseProgress, M.Watch]) { await put(m, { _id: `${s}:a`, user: S }); await put(m, { _id: `${friend}:a`, user: F }); }
  for (const m of [M.Attempt, M.AttemptArchive, M.MonitorEvent]) { await put(m, { studentId: S }); await put(m, { studentId: F }); }
  for (const m of [M.Feedback, M.Submission, M.LiveResponse]) { await put(m, { student: S }); await put(m, { student: F }); }
  await put(M.ExamNote, { to: [S, F], text: "well done" }); await put(M.AcademicIntervention, { studentId: S }); await put(M.AcademicIntervention, { studentId: F });
  await put(M.Comment, { author: S }); await put(M.LiveMessage, { _id: "x:1", by: S });
  await put(M.Batch, { teacherId: T, students: [S, F], studentProgress: [{ studentId: S }, { studentId: F }] });
  await put(M.Register, { marks: [{ student: S, mark: "late" }, { student: F, mark: "present" }] }); await put(M.LiveSession, { attendance: [{ student: S }, { student: F }] }); await put(M.LiveSession, { attendance: [], roll: { key: "k", marks: [{ student: S }, { student: F }], shut: [S, F] } }); await put(M.LiveSession, { attendance: [], roll: { key: "k", marks: [], shut: [S] } });
  await put(M.ClassPlan, { days: [{ clear: [S, F], stuck: [] }, { clear: [], stuck: [S] }] });
  await put(M.Post, { _id: mine, author: S, text: "mine", likes: [F] }); await put(M.Post, { _id: theirs, author: F, text: "theirs", likes: [S, T], saves: [S], reports: [S], replies: 5 });
  await put(M.Reply, { post: theirs, author: S, reports: [] }); await put(M.Reply, { post: theirs, author: S, reports: [] }); await put(M.Reply, { post: theirs, author: F, reports: [S] }); await put(M.Reply, { post: mine, author: F, reports: [] });
  // An answer to something they wrote stays for its writer, on its own.
  const said = oid(); await put(M.Reply, { _id: said, post: theirs, author: S, reports: [] }); await put(M.Reply, { post: theirs, author: T, under: said, text: "answer", reports: [] });
  // Named, answered and reacted to in what others wrote.
  const named = { mentions: [{ name: "student", href: `/community/people/${s}` }, { name: "React notes", href: "/notes/react" }] };
  await put(M.Reply, { post: oid(), author: T, whom: S, reacts: { [s]: "like", [friend]: "haha" }, ...named }); for (const m of [M.Post, M.Comment, M.ChatMessage, M.Announcement, M.PlannedPost]) await put(m, { author: T, ...named });
  await put(M.PostImage, { _id: photo, owner: S, cloud: true }); await put(M.Notice, { to: F, from: S }); await put(M.Notice, { to: S, from: F }); await put(M.Notice, { to: T, from: F, post: mine });
  await put(M.Member, { _id: S }); await put(M.Member, { _id: F, following: [S, T] });
  await put(M.Group, { name: "shared", owner: S, members: [S, F] }); await put(M.Group, { name: "alone", owner: S, members: [S] });
  await put(M.Chat, { _id: chat, people: [S, F] }); await put(M.ChatMessage, { chat, from: F }); await put(M.ChatMessage, { chat, from: S });
  await put(M.Block, { _id: `${friend}:${s}`, by: F, who: S }); await put(M.ChatReport, { _id: `z:${friend}`, by: F, author: S });
  await put(M.StaffInvite, { usedBy: S }); await put(M.StaffInvite, { email: (await M.User.findById(s).lean<{ email: string }>())!.email, usedBy: null }); await put(M.StaffInvite, { email: "somebody@example.com", usedBy: F });
  await put(M.Device, { _id: "phone", user: S }); await put(M.AppSession, { _id: "token", user: S }); await put(M.Certificate, { certificateId: "TPS-1", studentName: "student" });
  return { theirs, photo };
}

test("a deleted student leaves no trace anywhere, and nobody else loses anything", async () => {
  const s = await make("student"), friend = await make("student"), teacher = await make("teacher"), admin = await make("admin"), { theirs, photo } = await fill(s.id, friend.id, teacher.id);
  me = s; expect(await askDeletion()).toMatchObject({ ok: true });
  me = admin; expect(await finishDeletion({ id: s.id })).toEqual({ ok: true, message: "Account deleted" });
  expect((await traces(s.id)).filter((c) => c !== "ratelimits")).toEqual([]);
  expect(dropped).toEqual([String(photo)]);
  for (const m of [M.Lab, M.Resume, M.Speaking, M.Solve, M.Attempt, M.Submission, M.Feedback, M.User] as (typeof M.Solve)[]) expect(await m.countDocuments(m === (M.User as unknown) ? { _id: friend.id } : {})).toBe(1);
  expect(await M.Post.findById(theirs).lean()).toMatchObject({ replies: 2, likes: [new Types.ObjectId(teacher.id)], saves: [] });
  expect((await M.Reply.find().lean<{ mentions?: unknown[]; reacts?: object }[]>()).map((r) => [r.reacts, r.mentions?.length])).toEqual([[undefined, undefined], [undefined, undefined], [{ [friend.id]: "haha" }, 1]]);
  expect(await M.Reply.findOne({ text: "answer" }).lean()).not.toHaveProperty("under");
  expect((await M.Group.find().lean()).map((g) => [g.name, String(g.owner)])).toEqual([["shared", admin.id]]);
  expect(await M.Batch.findOne().lean()).toMatchObject({ students: [new Types.ObjectId(friend.id)] });
  expect(await M.Certificate.countDocuments()).toBe(1); expect(await M.StaffInvite.countDocuments()).toBe(1);
});

test("only someone who asked can be deleted, and only by the admin", async () => {
  const s = await make("student"), teacher = await make("teacher"), admin = await make("admin");
  me = admin; expect(await finishDeletion({ id: s.id })).toMatchObject({ ok: false }); expect(await askDeletion()).toMatchObject({ ok: false });
  me = s; await askDeletion(); expect(await finishDeletion({ id: s.id })).toMatchObject({ ok: false });
  expect(await keepAccount()).toMatchObject({ ok: true });
  me = admin; expect(await finishDeletion({ id: s.id })).toMatchObject({ ok: false });
  me = teacher; await askDeletion(); me = admin; expect(await finishDeletion({ id: teacher.id })).toMatchObject({ ok: false, message: "Make this teacher a student first, then delete the account." });
  expect(await M.User.countDocuments()).toBe(3);
});

test("nothing is touched when the photos can't be deleted, or when classes still belong to them", async () => {
  const s = await make("student"), friend = await make("student"), teacher = await make("teacher"); await fill(s.id, friend.id, teacher.id);
  const before = await traces(s.id);
  cloudDown = true; await expect(eraseStudent(s.id, teacher.id)).rejects.toThrow("Their photos"); expect(await traces(s.id)).toEqual(before);
  cloudDown = false; await expect(eraseStudent(teacher.id, s.id)).rejects.toThrow("They still own"); expect(await M.User.countDocuments()).toBe(3);
});
