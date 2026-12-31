import mongoose, { Types } from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { askAt, weekdayOf, type Mark } from "@/lib/attendance";
import { dayKey } from "@/lib/format";
import { Attempt, AutoRoll, Batch, Exam, LiveSession, Register, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { LiveSessionDoc, RegisterDoc, Role } from "@/lib/types";
import { clearAttendance, markNoClass, saveAttendance, saveTimings, setAutoRoll } from "@/server/actions/attendance";
import { askAttendance, endLive, joinLive, markMyAttendance, startLive, stopAttendance } from "@/server/actions/live";
import { registerId } from "@/server/attendance";
import { autoRollToday, forgetRolls, planToday, rollsDue, stepRoll, wokenRoll } from "@/server/auto-roll";
import { liveState } from "@/server/live";
import { rollsFor } from "@/server/roll";

// Before anything is loaded: the models take the clock they find, and it must be this one.
vi.hoisted(() => { vi.useFakeTimers({ toFake: ["Date"] }); });
let me: ReadyUser; const told: { to: string[]; title: string; body: string }[] = [], sent: { roll?: string; delay: number }[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@vercel/queue", () => ({ send: async (_t: string, m: { roll?: string }, o: { delaySeconds: number }) => void sent.push({ ...m, delay: o.delaySeconds }) }));
vi.mock("@/lib/cached", () => ({ cached: (_k: string, _ms: number, load: () => unknown) => load() }));
vi.mock("@/server/push", () => ({ push: (to: unknown[], p: { title: string; body: string }) => void told.push({ to: to.map(String), ...p }) }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", requireUser: who, requirePollingUser: who, requirePageUser: who };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const day = dayKey(new Date()), clock = (t: string) => vi.setSystemTime(new Date(`${day}T${t}:00+05:30`));
const make = async (name: string, role: Role = "student") => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
const as = async <T,>(who: ReadyUser, f: () => Promise<T>) => { me = who; return f(); };
let kavita: ReadyUser, all: ReadyUser[], id: string;
const slot = (start: string, end: string) => ({ day: weekdayOf(day), start, end });
const register = () => Register.findById(registerId(id, day)).lean<RegisterDoc>(), marks = async () => { const r = await register(); return Object.fromEntries((r?.marks ?? []).map((m) => [all.find((s) => s.id === String(m.student))!.name, m.mark])) as Record<string, Mark>; };
const tap = (who: ReadyUser) => as(who, () => markMyAttendance({ id })), asks = async () => (await Promise.all(all.map(async (s) => ((await rollsFor(s)).asks.length ? [s.name] : [])))).flat();
const live = () => as(kavita, () => startLive({ id })), about = (words: string) => told.filter((t) => t.title.includes(words));
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => {
  clock("10:00"); await mongoose.connection.dropDatabase(); told.length = 0; sent.length = 0;
  kavita = await make("Kavita", "teacher"); all = await Promise.all(["Asha", "Ravi", "Neha", "Zoya"].map((n) => make(n)));
  id = String(((await Batch.create({ name: "Python", code: "PY1234", teacherId: kavita.id, students: all.map((s) => s.id), slots: [slot("10:00", "11:30")] } as object)) as unknown as { _id: Types.ObjectId })._id);
});
afterEach(() => { vi.unstubAllEnvs(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a live class asks after ten minutes, closes after ten more, and marks the rest absent", async () => {
  const [asha, ravi, neha, zoya] = all as [ReadyUser, ReadyUser, ReadyUser, ReadyUser];
  await live(); await as(asha, () => joinLive({ id })); told.length = 0;
  await LiveSession.updateOne({ batch: id }, { emptyAt: new Date(`${day}T12:00:00+05:30`) }); // the teacher has it open all the time
  const desk = async () => { const s = await liveState(id, kavita.id, true); if (!s.live) throw new Error("live"); return s; };
  expect((await desk()).rollDue).toBe(+new Date(`${day}T10:10:00+05:30`));
  clock("10:09"); await rollsDue(); expect(await asks()).toEqual([]);
  clock("10:10"); await rollsDue();
  // Asha is in the live class, so she is marked already and nothing pops up for her.
  expect(await asks()).toEqual(["Ravi", "Neha", "Zoya"]); expect(about("Mark your attendance")).toEqual([expect.objectContaining({ to: [ravi.id, neha.id, zoya.id], body: expect.stringContaining("10:20") })]);
  expect((await desk()).roll).toMatchObject({ open: true, until: +new Date(`${day}T10:20:00+05:30`), byItself: false }); expect((await desk()).rollDue).toBeNull();
  expect(await tap(ravi)).toMatchObject({ ok: true, data: { how: "offline" } });
  clock("10:19"); await rollsDue(); expect(await marks()).toEqual({ Asha: "online", Ravi: "offline" });
  clock("10:20"); await rollsDue(); expect(await marks()).toEqual({ Asha: "online", Ravi: "offline", Neha: "absent", Zoya: "absent" });
  expect(await asks()).toEqual([]); expect((await tap(neha)).ok).toBe(false); expect((await desk()).roll).toMatchObject({ open: false, byItself: true });
  expect(about("Attendance is done")).toEqual([expect.objectContaining({ to: [kavita.id], body: expect.stringContaining("2 here, 2 absent") })]); expect(about("marked absent")[0]!.to).toEqual([neha.id, zoya.id]);
  // Coming late, online: it puts itself right. In the room, the teacher asks again.
  clock("10:40"); await as(neha, () => joinLive({ id })); expect((await marks()).Neha).toBe("online");
  expect((await as(kavita, () => askAttendance({ id }))).ok).toBe(true); expect((await tap(zoya)).ok).toBe(true); expect((await marks()).Zoya).toBe("offline");
  clock("11:20"); await rollsDue(); expect((await desk()).roll).toMatchObject({ open: true }); // asked by hand, it stays until the teacher stops
});
test("a class in the room asks by the timetable, with no live class at all", async () => {
  const [asha, ravi, neha] = all as [ReadyUser, ReadyUser, ReadyUser];
  clock("06:00"); await planToday(); await planToday(); expect(await AutoRoll.countDocuments()).toBe(1);
  expect(await autoRollToday((await Batch.findById(id).lean())!)).toMatchObject({ state: "waiting", at: +new Date(`${day}T10:10:00+05:30`) });
  clock("10:05"); await rollsDue(); expect((await tap(asha)).ok).toBe(false); expect(await register()).toBeNull();
  clock("10:10"); await rollsDue(); expect(await asks()).toEqual(["Asha", "Ravi", "Neha", "Zoya"]); expect(about("Attendance is open")[0]!.to).toEqual([kavita.id]);
  const first = await tap(asha); expect(first).toMatchObject({ ok: true, data: { how: "offline" } }); expect(await tap(asha)).toEqual(first); await tap(ravi);
  expect(await asks()).toEqual(["Neha", "Zoya"]); expect(await autoRollToday((await Batch.findById(id).lean())!)).toMatchObject({ state: "open", marked: 2, of: 4 });
  // The teacher sees that Neha isn't there. She can't tap herself in.
  await as(kavita, () => saveAttendance({ id, day, marks: [{ student: neha.id, mark: "absent" }] })); expect((await tap(neha)).ok).toBe(false);
  clock("10:21"); await rollsDue(); expect(await marks()).toEqual({ Asha: "offline", Ravi: "offline", Neha: "absent", Zoya: "absent" });
});
test("on a holiday nobody is marked absent, not even when one person taps", async () => {
  clock("06:00"); await planToday(); clock("10:10"); await rollsDue(); await tap(all[0]!); clock("10:20"); await rollsDue();
  expect(await marks()).toEqual({ Asha: "offline" }); expect(about("Was there a class")).toHaveLength(1); expect(about("marked absent")).toEqual([]);
});
test("No class today, attendance taken by hand, and the switch each stop it, and No class can be taken back", async () => {
  clock("06:00"); await planToday(); await as(kavita, () => markNoClass({ id, day, note: "Holi" }));
  clock("10:10"); await rollsDue(); expect(await asks()).toEqual([]); expect(told).toEqual([]);
  clock("06:30"); await as(kavita, () => clearAttendance({ id, day })); clock("10:10"); await rollsDue(); expect(await asks()).toHaveLength(4);
  // Halfway through the teacher says that there is no class after all.
  await as(kavita, () => markNoClass({ id, day, note: "" })); expect(await asks()).toEqual([]); clock("10:20"); await rollsDue(); expect((await register())!.held).toBe(false);
  await AutoRoll.deleteMany({}); await Register.deleteMany({}); told.length = 0; clock("06:00"); await planToday();
  clock("10:02"); await as(kavita, () => saveAttendance({ id, day, marks: all.map((s) => ({ student: s.id, mark: "offline" })) })); clock("10:10"); await rollsDue(); expect(told).toEqual([]);
  await AutoRoll.deleteMany({}); await Register.deleteMany({}); clock("06:00"); await planToday(); await as(kavita, () => setAutoRoll({ id, on: false })); expect(await AutoRoll.countDocuments()).toBe(0);
  clock("10:00"); await live(); clock("10:12"); await rollsDue(); expect(await asks()).toEqual([]); expect(await AutoRoll.countDocuments()).toBe(0);
  expect((await as(all[0]!, () => setAutoRoll({ id, on: true }))).ok).toBe(false);
});
test("a class that goes live late is asked again, and one that goes live early waits for the timetable", async () => {
  clock("06:00"); await planToday(); clock("10:10"); await rollsDue(); await tap(all[0]!);
  clock("10:15"); await live(); expect(await asks()).toEqual([]); clock("10:21"); await rollsDue(); expect(await marks()).toEqual({ Asha: "offline" });
  clock("10:25"); await rollsDue(); expect(await asks()).toEqual(["Ravi", "Neha", "Zoya"]);
  expect(askAt([slot("10:00", "11:00")], new Date(`${day}T09:45:00+05:30`))).toEqual(new Date(`${day}T10:10:00+05:30`));
  expect(askAt([slot("10:00", "11:00")], new Date(`${day}T08:00:00+05:30`))).toEqual(new Date(`${day}T08:10:00+05:30`)); expect(askAt(undefined, new Date(0))).toEqual(new Date(600_000));
});
test("stopping attendance mid-class waits, and ending the class marks remaining unmarked students absent automatically", async () => {
  await live(); clock("10:10"); await rollsDue(); await tap(all[0]!); await as(kavita, () => stopAttendance({ id })); clock("10:20"); await rollsDue();
  // While the class is still live, stopping the prompt mid-class does not mark anyone absent yet.
  expect(await marks()).toEqual({ Asha: "offline" });
  // Once the class ends, students who were neither online nor tapped attendance are automatically marked absent.
  await as(kavita, () => endLive({ id }));
  expect(await marks()).toEqual({ Asha: "offline", Ravi: "absent", Neha: "absent", Zoya: "absent" });
});
test("whoever is writing an exam is neither asked nor marked absent", async () => {
  const exam = (await Exam.create({ title: "T", teacherId: kavita.id, class: "T", subject: "S", duration: 60, startDate: new Date(), status: "published", examType: "classroom", batches: [id], totalMarks: 5, questionCount: 1 } as object)) as unknown as { _id: Types.ObjectId };
  await live(); clock("10:10"); await rollsDue(); await tap(all[0]!);
  await Attempt.create({ studentId: all[1]!.id, examId: exam._id, status: "in-progress", startTime: new Date(), expiresAt: new Date(Date.now() + 3_600_000), totalMarks: 5 } as object); expect(await asks()).toEqual(["Neha", "Zoya"]);
  clock("10:20"); await rollsDue(); expect(await marks()).toEqual({ Asha: "offline", Neha: "absent", Zoya: "absent" }); expect(about("Attendance is done")[0]!.body).toContain("writing an exam");
});
test("many servers at once ask once, and a tap in the last second wins", async () => {
  await live(); const _id = registerId(id, day); told.length = 0; clock("10:10"); await Promise.all(Array.from({ length: 12 }, () => stepRoll(_id))); expect(about("Mark your attendance")).toHaveLength(1); await tap(all[0]!);
  clock("10:20"); me = all[1]!; await Promise.all([...Array.from({ length: 8 }, () => stepRoll(_id)), markMyAttendance({ id })]);
  const m = await marks(), r = (await register())!; expect(r.marks).toHaveLength(new Set(r.marks.map((x) => String(x.student))).size); expect(about("Attendance is done").length + about("Was there").length).toBe(1);
  const tapped = (await LiveSession.findOne({ batch: id }).lean<LiveSessionDoc>())!.roll!.marks.some((x) => String(x.student) === all[1]!.id); if (tapped) expect(m.Ravi).toBe("offline");
});
test("the queue is asked to come back at the right moment, and coming early changes nothing", async () => {
  vi.stubEnv("VERCEL", "1"); clock("06:00"); await as(kavita, () => saveTimings({ id, slots: [slot("10:00", "11:00"), slot("17:00", "18:00")] })); const _id = registerId(id, day);
  expect(sent).toEqual([{ roll: _id, delay: 4 * 3600 + 600 }]); await wokenRoll(_id); expect(await asks()).toEqual([]);
  clock("10:10"); await wokenRoll(_id); expect(sent.at(-1)).toEqual({ roll: _id, delay: 600 }); expect(await asks()).toHaveLength(4);
  await forgetRolls(); expect(await AutoRoll.countDocuments()).toBe(1); await AutoRoll.updateOne({ _id }, { at: new Date(Date.now() - 9 * 86_400_000) }); await forgetRolls(); expect(await AutoRoll.countDocuments()).toBe(0);
});
