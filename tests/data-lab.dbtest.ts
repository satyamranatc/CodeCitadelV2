import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { SQL_TASKS } from "@/lib/data-lab/sql-tasks";
import { Attempt, DataLab, Exam, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { judgeDataWork, saveDataWork } from "@/server/actions/data-lab";
import { checkCount, dataPaths, openDataTask } from "@/server/data-lab";
import { SQL_ANSWERS } from "./lab-answers";

let me: ReadyUser;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/server/unlock", () => ({ refuseLocked: async () => {}, isLocked: async () => false }));
// React keeps one answer for the length of a page. A test is many pages.
vi.mock("react", async (real) => ({ ...(await real<typeof import("react")>()), cache: (f: unknown) => f }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role) => { const u = (await User.create({ name: role, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name: role, role } as ReadyUser; };
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => { me = await make("student"); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const level = (n: number) => SQL_TASKS.filter((t) => t.level === n), solve = (id: string) => judgeDataWork({ id, code: SQL_ANSWERS[id], checks: Array(checkCount(SQL_TASKS.find((t) => t.id === id)!)).fill(true) });
test("half right keeps its score, and solving pays once", async () => {
  expect(await judgeDataWork({ id: "db-use", code: "CREATE DATABASE school;", checks: [true, true, false] })).toMatchObject({ ok: true, data: { score: 67, solved: false, earned: 0 } });
  expect(await solve("db-use")).toMatchObject({ ok: true, data: { score: 100, solved: true, isNew: true, first: false, earned: 10, points: 10 } });
  expect(await solve("db-use")).toMatchObject({ ok: true, data: { isNew: false, earned: 0, points: 10 } });
  expect(await judgeDataWork({ id: "db-use", code: "USE nothing;", checks: [false, false, false] })).toMatchObject({ ok: true, data: { solved: false } });
  expect((await dataPaths(me)).sql).toMatchObject({ solved: 1, points: 10, first: 0 });
});
test("fewer checks than the question has can't count as solved, and an empty or untouched answer is refused", async () => {
  expect(await judgeDataWork({ id: "db-use", code: "x", checks: [true] })).toMatchObject({ ok: true, data: { solved: false, score: 33 } });
  for (const code of ["  ", SQL_TASKS[1]!.starter]) expect((await judgeDataWork({ id: "db-use", code, checks: [true, true, true] })).ok).toBe(false);
  expect((await judgeDataWork({ id: "no-such", code: "x", checks: [true] })).ok).toBe(false);
});
test("a level opens at half of the one before, for the page and for the server", async () => {
  expect((await solve("c-one")).ok).toBe(false); expect(await openDataTask(me, "sql", "c-one")).toBe("closed");
  const four = level(1).slice(0, 4); for (const t of four.slice(0, 3)) await solve(t.id);
  expect(await solve(four[3]!.id)).toMatchObject({ data: { opened: "CRUD, one by one", left: 0 } });
  expect((await solve("c-one")).ok).toBe(true); expect(await openDataTask(me, "sql", "c-one")).toMatchObject({ info: { number: 9, level: { number: 2 } } });
  me = await make("teacher"); expect(await openDataTask(me, "python", "mpl-heatmap")).toMatchObject({ info: { level: { number: 9 } } });
});
test("work is saved without counting as a try, and belongs to one person", async () => {
  await saveDataWork({ id: "db-create", code: "CREATE" });
  expect(await openDataTask(me, "sql", "db-create")).toMatchObject({ info: { code: "CREATE", review: null } });
  expect(await DataLab.findById(`${me.id}:db-create`).lean()).toMatchObject({ tries: 0, solvedAt: null });
  me = await make("student"); expect(await openDataTask(me, "sql", "db-create")).toMatchObject({ info: { code: SQL_TASKS[0]!.starter } });
});
test("practice is closed while an exam is being written", async () => {
const examId = new Types.ObjectId();
  await Exam.collection.insertOne({ _id: examId, title: "Test", duration: 60, kind: "exam" } as never);
  await Attempt.collection.insertOne({ examId, studentId: new Types.ObjectId(me.id), status: "in-progress", startedAt: new Date() } as never);
  expect(await solve("db-create")).toMatchObject({ ok: false });
});
test("someone who was already further on finds every earlier level open", async () => {
  const far = SQL_TASKS.find((t) => t.level === 4)!; await DataLab.collection.insertOne({ _id: `${me.id}:${far.id}`, user: me.id, track: "sql", task: far.id, best: 100, tries: 1, solvedAt: new Date() } as never);
  expect((await dataPaths(me)).sql.levels.map((l) => l.open)).toEqual([true, true, true, true, false, false]);
});
