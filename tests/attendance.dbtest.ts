import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { addDays, weekdayOf } from "@/lib/attendance";
import { dayKey } from "@/lib/format";
import { Batch, Register, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, Role } from "@/lib/types";
import { clearAttendance, markNoClass, saveAttendance, saveTimings } from "@/server/actions/attendance";
import { classAttendance, missing, myAttendance, registerFor, today } from "@/server/attendance";
import { listClasses } from "@/server/classes";

let me: ReadyUser;
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => ({
  AuthError: class extends Error {}, requirePageUser: async () => me,
  requireUser: async (...roles: string[]) => { if (roles.length && !roles.includes(me.role)) throw new Error("role"); return me; },
}));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
const group = async (teacher: ReadyUser, students: ReadyUser[], more = {}) => String((await Batch.create({ name: "Python", code: String(new Types.ObjectId()).slice(-6), teacherId: teacher.id, students: students.map((s) => s.id), ...more } as object) as unknown as { _id: Types.ObjectId })._id);
const doc = async (id: string) => (await Batch.findById(id).lean<BatchDoc>())!;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
const now = () => dayKey(new Date());

test("a teacher marks their own class, and nobody else can", async () => {
  const [kavita, other, asha, ravi, stranger] = await Promise.all([make("teacher", "Kavita"), make("teacher", "Other"), make("student", "Asha"), make("student", "Ravi"), make("student", "Stranger")]);
  const id = await group(kavita, [asha, ravi]), day = now(), marks = [{ student: asha.id, mark: "late" }, { student: ravi.id, mark: "absent" }, { student: stranger.id, mark: "present" }];
  vi.spyOn(console, "error").mockImplementation(() => {});
  for (const who of [other, asha]) { me = who; expect((await saveAttendance({ id, day, marks })).ok).toBe(false); expect((await saveTimings({ id, slots: [] })).ok).toBe(false); }
  expect(await Register.countDocuments()).toBe(0);
  me = kavita;
  expect((await registerFor(await doc(id), day)).students.map((s) => s.mark)).toEqual(["offline", "offline"]);
  expect(await saveAttendance({ id, day, marks })).toMatchObject({ ok: true, message: "Class attendance saved. 1 absent." });
  // The same class and day is one register, however the id is written.
  expect((await saveAttendance({ id: id.toUpperCase(), day, marks })).ok).toBe(true); expect(await Register.countDocuments()).toBe(1);
  expect((await registerFor(await doc(id), day)).students.map((s) => [s.name, s.mark])).toEqual([["Asha", "late"], ["Ravi", "absent"]]);
  expect((await saveAttendance({ id, day: addDays(day, 1), marks })).ok).toBe(false); expect((await saveAttendance({ id, day: addDays(day, -90), marks })).ok).toBe(false);
  expect(await myAttendance(id, asha.id)).toMatchObject({ held: 1, attended: 1, late: 1 }); expect(await myAttendance(id, ravi.id)).toMatchObject({ held: 1, attended: 0 });
  expect((await myAttendance(id, stranger.id)).days).toEqual([]);
});

test("joining late, leaving and holidays don't spoil the numbers", async () => {
  const [t, asha, ravi, neha] = await Promise.all([make("teacher", "T"), make("student", "Asha"), make("student", "Ravi"), make("student", "Neha")]), id = await group(t, [asha, ravi]); me = t;
  const d = (n: number) => addDays(now(), -n), all = (m: string, who: ReadyUser[]) => who.map((s) => ({ student: s.id, mark: m }));
  for (const n of [5, 4, 3]) await saveAttendance({ id, day: d(n), marks: [...all("present", [asha]), ...all("absent", [ravi])] });
  await Batch.updateOne({ _id: id }, { $push: { students: neha.id } });
  expect((await registerFor(await doc(id), d(3))).students.find((s) => s.name === "Neha")!.mark).toBeNull();
  await markNoClass({ id, day: d(2), note: "Holiday" });
  await saveAttendance({ id, day: d(1), marks: all("present", [asha, ravi, neha]) });
  const c = await classAttendance(await doc(id)), of = (n: string) => c.students.find((s) => s.name === n)!;
  expect([of("Asha").percent, of("Ravi").percent, of("Neha").percent]).toEqual([100, 25, 100]); expect(c.days.filter((x) => !x.held)).toHaveLength(1);
  expect((await myAttendance(id, neha.id)).days.map((x) => [x.held, x.mark])).toEqual([[true, "present"], [false, null]]);
  await Batch.updateOne({ _id: id }, { $pull: { students: ravi.id } });
  await saveAttendance({ id, day: d(5), marks: all("late", [asha]) });
  expect((await Register.findById(`${id}:${d(5)}`).lean())!.marks).toHaveLength(2);
  await clearAttendance({ id, day: d(5) }); expect((await classAttendance(await doc(id))).students.find((s) => s.name === "Asha")!.held).toBe(3);
});

test("today's classes, long absences and clashes", async () => {
  const [t, u, asha] = await Promise.all([make("teacher", "T"), make("teacher", "U"), make("student", "Asha")]), id = await group(t, [asha], { room: "2" }), other = await group(u, [asha], { name: "Java", room: " 2 " }), wd = weekdayOf(now());
  me = t; expect((await saveTimings({ id, slots: [{ day: wd, start: "00:00", end: "23:59" }] })).message).toBe("Timings saved");
  expect((await saveTimings({ id, slots: [{ day: wd, start: "18:00", end: "17:00" }] })).ok).toBe(false); expect((await saveTimings({ id, slots: [{ day: 9, start: "25:00", end: "26:00" }] })).ok).toBe(false);
  me = u; expect((await saveTimings({ id: other, slots: [{ day: wd, start: "10:00", end: "11:00" }] })).message).toMatch(/Python uses room/);
  const mine = await listClasses(t); expect((await today(mine)).map((x) => [x.phase, x.register])).toEqual([["now", null]]);
  expect((await today(await listClasses(asha))).map((x) => x.name)).toEqual(["Python", "Java"]);
  me = t; expect(await missing(mine)).toEqual([]);
  for (const n of [0, 1, 2]) await saveAttendance({ id, day: addDays(now(), -n), marks: [{ student: asha.id, mark: "absent" }] });
  expect((await today(mine))[0]!.register).toMatchObject({ here: 0, of: 1 }); expect(await missing(mine)).toMatchObject([{ name: "Asha", missed: 3 }]);
  await Batch.updateOne({ _id: id }, { $set: { students: [] } }); expect(await missing(mine)).toEqual([]);
});
