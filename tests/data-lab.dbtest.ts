import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { JS_TASKS } from "@/lib/data-lab/js-tasks";
import { REACT_TASKS } from "@/lib/data-lab/react-tasks";
import { SQL_TASKS } from "@/lib/data-lab/sql-tasks";
import { Attempt, DataLab, Exam, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { judgeDataWork, saveDataWork } from "@/server/actions/data-lab";
import { battleData, checkCount, dataPaths, goalOf, openDataTask, webPath } from "@/server/data-lab";
import { manage } from "@/server/manage";
import { workOf } from "@/server/points";
import { JS_ANSWERS } from "./js-answers";
import { REACT_ANSWERS } from "./react-answers";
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
const js = (id: string, code = JS_ANSWERS[id]!) => judgeDataWork({ id, code, checks: Array(checkCount(JS_TASKS.find((t) => t.id === id)!)).fill(true) });
test("JavaScript has a road, points and levels of its own", async () => {
  expect(await js("js-hello")).toMatchObject({ ok: true, data: { solved: true, first: true, earned: 10, next: { id: "js-box" } } });
  expect(await openDataTask(me, "javascript", "js-if")).toBe("closed"); expect(await openDataTask(me, "javascript", "js-if", true)).toMatchObject({ room: { kind: "js" } });
  for (const t of JS_TASKS.filter((x) => x.level === 1).slice(1, 4)) await js(t.id);
  expect(await openDataTask(me, "javascript", "js-if")).toMatchObject({ info: { track: "javascript", level: { number: 2 } } });
  expect(await webPath("javascript", me)).toMatchObject({ solved: 4, points: 40, total: JS_TASKS.length }); expect((await dataPaths(me)).solved).toBe(0);
  expect((await workOf([me.id])).get(me.id)!.solved.map((x) => [x.branch, x.points])).toEqual(Array(4).fill(["js", 10]));
  expect(await DataLab.findById(`${me.id}:js-hello`).lean()).toMatchObject({ track: "javascript" }); expect(battleData("js-hello")).toBeNull(); expect(battleData("db-use")).not.toBeNull();
});
test("the server looks for what the code has to contain, even when a browser says it is right", async () => {
  const id = JS_TASKS.find((t) => t.level === 1 && t.checks.some((c) => c.uses))!.id;
  expect(await js(id, "console.log('nothing of it') // " + JS_ANSWERS[id]!.replace(/\n/g, " "))).toMatchObject({ ok: false }); expect(await js(id)).toMatchObject({ ok: true, data: { solved: true } });
});
const react = (id: string, code = REACT_ANSWERS[id]!) => judgeDataWork({ id, code, checks: Array(checkCount(REACT_TASKS.find((t) => t.id === id)!)).fill(true) });
test("React has a road of its own, with a picture of every finished app", async () => {
  expect(await react("react-hello")).toMatchObject({ ok: true, data: { solved: true, earned: 10 } });
  const room = await openDataTask(me, "react", "react-parent"); expect(room).toMatchObject({ info: { track: "react", level: { number: 1, last: false } }, room: { kind: "react", goal: goalOf("react-parent")!.html } });
  expect(await openDataTask(me, "react", "react-app-todo")).toBe("closed"); expect(await openDataTask(me, "javascript", "react-hello")).toBeNull();
  expect(await webPath("react", me)).toMatchObject({ solved: 1, points: 10, total: REACT_TASKS.length }); expect((await webPath("javascript", me)).solved).toBe(0); expect((await dataPaths(me)).solved).toBe(0);
  expect((await workOf([me.id])).get(me.id)!.solved.map((x) => [x.branch, x.points])).toEqual([["react", 10]]); expect(battleData("react-hello")).toBeNull();
  expect(REACT_TASKS.filter((t) => !goalOf(t.id))).toEqual([]);
});
test("the server reads JSX before it looks for what a React answer has to contain", async () => {
  await DataLab.collection.insertOne({ _id: `${me.id}:react-app-xo`, user: me.id, track: "react", task: "react-app-xo", best: 100, tries: 1, solvedAt: new Date() } as never);
  expect(await react("react-context", REACT_ANSWERS["react-context"]!.replaceAll("useContext(", "read("))).toMatchObject({ ok: false }); expect(await react("react-context")).toMatchObject({ ok: true, data: { solved: true, earned: 25 } });
});
test("JavaScript and data are counted apart for the people who manage", async () => {
  await js("js-hello"); await solve("db-use"); const boss = await make("admin");
  const [a, b] = [await manage(boss, "javascript"), await manage(boss, "data")];
  expect(a.units).toHaveLength(12); expect(a.total).toBe(JS_TASKS.length); expect(a.units[0]!.name).toBe("Level 1"); expect(b.units[0]!.name).toContain("SQL"); expect(b.total + a.total).toBeGreaterThan(b.total);
});
