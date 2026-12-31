import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Attempt, Batch, Block, Exam, Member, Notice, StudentPraise, User } from "@/lib/models";
import { CHEERS_KEPT, CHEERS_SHOWN } from "@/lib/praise";
import type { ReadyUser } from "@/lib/session";
import type { Role, StudentPraiseDoc } from "@/lib/types";
import { cheerPraise, likePraise, praiseStudent } from "@/server/actions/praise";
import { eraseStudent } from "@/server/erase";
import { activePraisesForClass, activePraisesForHome } from "@/server/praise";

let me: ReadyUser;
vi.mock("next/server", async (real) => ({ ...(await real<object>()), after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {}, updateTag: () => {} }));
vi.mock("@/server/push", () => ({ push: () => {} }));
vi.mock("@/lib/db", () => ({ connectDb: async () => mongoose }));
vi.mock("@/lib/cached", () => ({ cached: (_: string, __: number, load: () => unknown) => load() }));
vi.mock("@/lib/session", async (real) => {
  const there = await real<typeof import("@/lib/session")>();
  return { ...there, requireUser: async (...allowed: Role[]) => { if (allowed.length && !allowed.includes(me.role)) throw new there.ForbiddenError("Not allowed"); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => { await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as unknown as ReadyUser; };
const DAY = 86_400_000, oid = (u: ReadyUser) => new Types.ObjectId(u.id), ago = (d: number) => new Date(Date.now() - d * DAY);
const put = async (m: { collection: { insertOne: (d: never) => Promise<unknown> } }, doc: object) => { const _id = new Types.ObjectId(); await m.collection.insertOne({ _id, ...doc } as never); return _id; };

const setup = async () => {
  const [kavita, asha, ravi, zoya] = await Promise.all([make("teacher", "Kavita"), make("student", "Asha"), make("student", "Ravi"), make("student", "Zoya")]);
  const py = await put(Batch, { name: "Py", code: "AAAAAA", teacherId: oid(kavita), students: [asha, ravi, zoya].map(oid), archivedAt: null });
  me = kavita; const praise = async (who: ReadyUser, comment = "") => { const r = await praiseStudent({ classId: String(py), studentId: who.id, comment }); if (!r.ok) throw new Error(r.message); return (r.data as { id: string }).id; };
  return { kavita, asha, ravi, zoya, py, praise };
};
const saved = (id: string) => StudentPraise.findById(id).lean<StudentPraiseDoc>();

test("praising the same student again starts the 24 hours anew instead of adding a second shoutout", async () => {
  const { asha, praise } = await setup(), id = await praise(asha, "Clean loops");
  await StudentPraise.collection.updateOne({ _id: new Types.ObjectId(id) }, { $set: { createdAt: ago(0.9), expiresAt: new Date(Date.now() + 3_600_000) } });
  expect(await praise(asha, "And clean functions")).toBe(id); expect(await StudentPraise.countDocuments()).toBe(1);
  const now = (await saved(id))!; expect(now.comment).toBe("And clean functions"); expect(Date.now() - +new Date(now.createdAt)).toBeLessThan(60_000); expect(+new Date(now.expiresAt) - Date.now()).toBeGreaterThan(23 * 3_600_000);
});

test("a like is on or off, however often it is tapped, and only people of the class can give one", async () => {
  const { asha, ravi, praise } = await setup(), id = await praise(asha), stranger = await make("student", "Other");
  me = ravi; await likePraise({ praiseId: id, on: true }); await likePraise({ praiseId: id, on: true }); expect((await saved(id))!.likes!.map(String)).toEqual([ravi.id]); expect(await Notice.countDocuments({ kind: "praise_like" })).toBe(1);
  await likePraise({ praiseId: id, on: false }); await likePraise({ praiseId: id, on: false }); expect((await saved(id))!.likes).toEqual([]); expect(await Notice.countDocuments({ kind: "praise_like" })).toBe(0);
  me = stranger; expect((await likePraise({ praiseId: id, on: true })).ok).toBe(false); expect((await saved(id))!.likes).toEqual([]);
});

test("cheers are for others: not on your own, not when a teacher has paused you, not between blocked people, and never without end", async () => {
  const { asha, ravi, zoya, kavita, py, praise } = await setup(), id = await praise(asha), cheer = (text = "Well done") => cheerPraise({ praiseId: id, text });
  me = asha; expect((await cheer()).ok).toBe(false);
  await Member.collection.insertOne({ _id: oid(ravi), paused: true } as never); me = ravi; expect((await cheer()).ok).toBe(false); await Member.collection.updateOne({ _id: oid(ravi) } as never, { $set: { paused: false } });
  await StudentPraise.collection.updateOne({ _id: new Types.ObjectId(id) }, { $set: { cheers: Array.from({ length: CHEERS_KEPT }, (_, i) => ({ from: oid(kavita), text: `${i}`, at: ago(0.5) })) } });
  expect((await cheer("The newest")).ok).toBe(true); const kept = (await saved(id))!.cheers!; expect(kept).toHaveLength(CHEERS_KEPT); expect(kept[0]!.text).toBe("1"); expect(kept.at(-1)!.text).toBe("The newest");
  const seen = async (who: ReadyUser) => (await activePraisesForClass(String(py), who))[0]!; expect((await seen(asha)).cheers).toHaveLength(CHEERS_SHOWN); expect((await seen(asha)).cheerCount).toBe(CHEERS_KEPT); expect((await seen(asha)).cheers[0]?.text).toBe("The newest");
  // Zoya has blocked Ravi, so Ravi's words don't reach Zoya. The teacher still reads them.
  await Block.collection.insertOne({ _id: `${zoya.id}:${ravi.id}`, by: oid(zoya), who: oid(ravi) } as never);
  expect(JSON.stringify(await seen(zoya))).not.toContain("The newest"); expect(JSON.stringify(await seen(kavita))).toContain("The newest");
  await Block.collection.insertOne({ _id: `${asha.id}:${ravi.id}`, by: oid(asha), who: oid(ravi) } as never); expect((await cheer("Once more")).ok).toBe(false);
});

test("the marks decide the order but only a teacher reads them, your own comes first on Home, and who left the class is gone", async () => {
  const { kavita, asha, ravi, zoya, py, praise } = await setup(); for (const who of [asha, ravi, zoya]) await praise(who);
  const exam = await put(Exam, { title: "Test", subject: "Python", teacherId: oid(kavita), status: "expired", examType: "classroom", startDate: ago(3), endDate: ago(2), duration: 30, batches: [py], totalMarks: 10 });
  for (const [who, p] of [[asha, 40], [ravi, 90], [zoya, 70]] as const) await put(Attempt, { examId: exam, studentId: oid(who), percentage: p, score: p / 10, totalMarks: 10, status: "submitted", submittedAt: ago(2), attemptNo: 1, answers: [] });
  const names = (l: { studentName: string }[]) => l.map((p) => p.studentName), forTeacher = await activePraisesForClass(String(py), kavita);
  expect(names(forTeacher)).toEqual(["Ravi", "Zoya", "Asha"]); expect(forTeacher.map((p) => p.examAvgPercent)).toEqual([90, 70, 40]);
  const home = await activePraisesForHome(asha, [String(py)]); expect(names(home)).toEqual(["Asha", "Ravi", "Zoya"]); expect(home.every((p) => p.examAvgPercent === null && p.examBestPercent === null && p.examCount === 0)).toBe(true);
  await Batch.collection.updateOne({ _id: py }, { $pull: { students: oid(zoya) } } as never); expect(names(await activePraisesForClass(String(py), kavita))).toEqual(["Ravi", "Asha"]);
  expect(await activePraisesForHome(await make("student", "Other"), [])).toEqual([]);
});

test("an account that is deleted takes its shoutouts, likes and cheers along", async () => {
  const { asha, ravi, praise } = await setup(), admin = await make("admin", "The Architect"), [his, hers] = [await praise(ravi), await praise(asha)];
  me = ravi; await likePraise({ praiseId: hers, on: true }); await cheerPraise({ praiseId: hers, text: "Great" });
  await eraseStudent(ravi.id, admin.id); expect(await saved(his)).toBeNull(); const left = (await saved(hers))!; expect(left.likes).toEqual([]); expect(left.cheers).toEqual([]);
});
