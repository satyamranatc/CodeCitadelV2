import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { GET as fileRoute } from "@/app/api/attendance/file/route";
import { ARCHITECT_EMAIL } from "@/lib/admins";
import { makeSheetKey } from "@/lib/app-token";
import { Batch, Register, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { createSheetKey } from "@/server/actions/account";
import { registerId } from "@/server/attendance";
import { attendanceSheets, sheetClasses } from "@/server/attendance-sheet";
import { attendanceForSheet, classesForSheet } from "@/server/sheet";

const session = vi.hoisted(() => ({ user: null as unknown }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {} }));
vi.mock("next/server", async (real) => ({ ...(await real<object>()), after: () => {} }));
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/lib/session", async (real) => {
  const actual = await real<typeof import("@/lib/session")>(), { roleAllowed } = await import("@/lib/rbac");
  return { ...actual, requireUser: async (...roles: Role[]) => { const u = session.user as ReadyUser; if (!roleAllowed(u.role, roles)) throw new actual.ForbiddenError("You don't have access to do that."); return u; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const make = async (role: Role, name: string, more: object = {}) => { const _id = new Types.ObjectId(); await User.collection.insertOne({ _id, name, email: `${_id}@example.com`, role, isApproved: true, rollNumber: `STU-${String(_id).slice(-6)}`, ...more } as never); return { id: String(_id), name, role, permissions: null } as unknown as ReadyUser; };
const oid = (u: ReadyUser) => new Types.ObjectId(u.id);
const batch = async (name: string, teacher: ReadyUser, students: ReadyUser[], more: object = {}) => { const _id = new Types.ObjectId(); await Batch.collection.insertOne({ _id, name, code: String(_id).slice(-8), teacherId: oid(teacher), students: students.map(oid), archivedAt: null, createdAt: new Date("2026-01-01"), ...more } as never); return String(_id); };
const save = (cls: string, day: string, marks: [ReadyUser, string][], more: object = {}) => Register.collection.insertOne({ _id: registerId(cls, day), held: true, kind: "class", note: "", marks: marks.map(([u, mark]) => ({ student: oid(u), mark })), ...more } as never);
const get = async (who: ReadyUser, q: string) => { session.user = who; return fileRoute(new Request(`http://localhost/api/attendance/file?${q}`)); };

let architect: ReadyUser, boss: ReadyUser, kavita: ReadyUser, mohan: ReadyUser, asha: ReadyUser, ravi: ReadyUser, left: ReadyUser, own: string, py: string, web: string;
const NOW = new Date("2026-12-20T06:00:00Z");
beforeAll(async () => { await mongoose.connect(uri); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  [architect, boss, kavita, mohan, asha, ravi, left] = await Promise.all([make("admin", "Satya Architect", { rollNumber: "STU-342695", email: ARCHITECT_EMAIL }), make("management", "Pooja"), make("teacher", "Kavita"), make("teacher", "Mohan"), make("student", "Asha"), make("student", "Ravi"), make("student", "Left")]);
  [own, py, web] = await Promise.all([batch("DevOps", architect, [asha, ravi], { slots: [{ day: 1, start: "18:30", end: "20:00" }] }), batch("Python", kavita, [asha], { slots: [{ day: 1, start: "09:00", end: "10:00" }] }), batch("Web", mohan, [ravi])]);
  await Promise.all([
    save(own, "2026-12-01", [[asha, "offline"], [left, "absent"]]), save(own, "2026-12-02", [], { held: false, note: "Holiday" }), save(own, "2026-12-31", [[ravi, "online"]], { kind: "test" }), save(own, "2026-11-30", [[asha, "absent"]]),
    save(py, "2026-12-01", [[asha, "absent"]]),
  ]);
});

test("the attendance feed opens only with The Architect's key", async () => {
  const key = await makeSheetKey(architect.id), seen = await attendanceForSheet(key, "2026-12");
  expect(seen.classes).toEqual([{ id: own, days: [
    { day: "2026-12-01", kind: "class", marks: [{ student: asha.id, mark: "offline" }, { student: left.id, mark: "absent" }] },
    { day: "2026-12-31", kind: "test", marks: [{ student: ravi.id, mark: "online" }] },
  ] }]);
  expect(JSON.stringify(seen)).not.toContain("@"); expect((await attendanceForSheet(key, "2026-11")).classes[0]!.days).toHaveLength(1);
  await expect(attendanceForSheet(key, "2026-13")).rejects.toThrow("Choose a month"); await expect(attendanceForSheet("", "2026-12")).rejects.toThrow("key");
  for (const u of [boss, kavita, mohan, asha]) await expect(attendanceForSheet(await makeSheetKey(u.id), "2026-12")).rejects.toThrow("key");
  // Another admin row is only a teacher here, and even the right account number opens nothing once the account is not The Architect's.
  const other = await make("admin", "Not the one", { rollNumber: "STU-342695" }); await expect(attendanceForSheet(await makeSheetKey(other.id), "2026-12")).rejects.toThrow("key");
  await User.updateOne({ _id: architect.id }, { email: "someone@example.com" });
  await expect(attendanceForSheet(key, "2026-12")).rejects.toThrow("key"); await expect(classesForSheet(key)).rejects.toThrow("key");
});

test("nobody but The Architect can make a key", async () => {
  for (const u of [boss, kavita, asha, { ...architect, role: "teacher" }]) { session.user = { ...u, rollNumber: "STU-342695" }; expect((await createSheetKey()).ok).toBe(false); }
  session.user = { ...architect, rollNumber: "STU-000001" }; expect((await createSheetKey()).ok).toBe(false);
  session.user = { ...architect, rollNumber: "STU-342695" }; expect(await createSheetKey()).toMatchObject({ ok: true, data: expect.any(String) });
});

test("management sees every class, a teacher their own, and a student nothing", async () => {
  const names = async (u: ReadyUser, ask = {}) => (await sheetClasses(u, ask)).map((c) => c.name).sort();
  expect(await names(boss)).toEqual(["DevOps", "Python", "Web"]); expect(await names(architect)).toHaveLength(3); expect(await names(boss, { teacher: kavita.id })).toEqual(["Python"]);
  expect(await names(kavita)).toEqual(["Python"]); expect(await names(kavita, { cls: web })).toEqual([]); expect(await names(kavita, { teacher: mohan.id })).toEqual(["Python"]); expect(await names(boss, { cls: "nonsense" })).toEqual([]);
  await expect(sheetClasses(asha)).rejects.toThrow();
});

test("a month is laid out by time, keeps who has left, and leaves out classes that had nothing in an old month", async () => {
  const [dec] = await attendanceSheets(await sheetClasses(boss), "2026-12", NOW);
  expect(dec!.classes.map((c) => [c.name, c.teacher, c.start])).toEqual([["Python", "Kavita", "09:00"], ["DevOps", "Satya Architect", "18:30"], ["Web", "Mohan", ""]]);
  const devops = dec!.classes[1]!; expect(devops.students.map((s) => [s.name, s.row[0], s.row[30], s.came, s.of])).toEqual([["Asha", "p", "-", 1, 1], ["Left", "a", "-", 0, 1], ["Ravi", "-", "o", 1, 1]]);
  expect([devops.days[0], devops.days[1], devops.days[30]]).toEqual(["c", "n", "t"]);
  expect((await attendanceSheets(await sheetClasses(boss), "2026-11", NOW))[0]!.classes.map((c) => c.name)).toEqual(["DevOps"]);
  expect((await attendanceSheets(await sheetClasses(boss, { cls: own }), null, NOW)).map((m) => m.month)).toEqual(["2026-12", "2026-11"]);
});

test("the files download for staff only, and only with their own classes", async () => {
  const csv = await get(boss, "as=csv&month=2026-12"), text = await csv.text();
  expect(csv.headers.get("content-disposition")).toBe('attachment; filename="attendance-2026-12.csv"'); expect(text).toContain("DevOps"); expect(text).toContain("Python"); expect(text).not.toContain("@");
  const his = await (await get(kavita, "as=csv&month=2026-12")).text(); expect(his).toContain("Python"); expect(his).not.toContain("DevOps");
  const xlsx = await get(architect, `as=xlsx&class=${own}`); expect(xlsx.status).toBe(200); expect(xlsx.headers.get("content-disposition")).toContain('"devops-attendance.xlsx"'); expect(Buffer.from(await xlsx.arrayBuffer()).subarray(0, 2).toString()).toBe("PK");
  expect((await get(asha, "as=xlsx&month=2026-12")).status).toBe(403);
  for (const q of ["as=xlsx", "as=csv", "as=xlsx&month=2026-99", `as=xlsx&month=2026-12&class=${own}`]) expect((await get(kavita, q)).status).toBe(400);
});
