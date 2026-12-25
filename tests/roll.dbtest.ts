import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import type { Mark } from "@/lib/attendance";
import { dayKey } from "@/lib/format";
import { Attempt, Batch, Exam, LiveSession, Register, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { LiveSessionDoc, RegisterDoc, Role } from "@/lib/types";
import { clearAttendance, markNoClass, saveAttendance } from "@/server/actions/attendance";
import { askAttendance, endLive, joinLive, markMyAttendance, startLive, stopAttendance } from "@/server/actions/live";
import { myAttendance, registerId } from "@/server/attendance";
import { liveState, pastSessions } from "@/server/live";
import { noteVideo } from "@/server/live-video";
import { rollsFor } from "@/server/roll";

let me: ReadyUser; const told: { to: string[]; title: string; href: string; tag?: string; card?: boolean }[] = [];
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
// Each question here is a new page, so nothing is remembered from the one before.
vi.mock("@/lib/cached", () => ({ cached: (_k: string, _ms: number, load: () => unknown) => load() }));
vi.mock("@/server/push", () => ({ push: (to: unknown[], p: { title: string; href: string }) => void told.push({ to: to.map(String), ...p }) }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  const who = async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; };
  return { AuthError, ForbiddenError: class extends AuthError {}, isStaff: (u: ReadyUser) => u.role !== "student", requireUser: who, requirePollingUser: who, requirePageUser: who };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (name: string, role: Role = "student") => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
let kavita: ReadyUser, asha: ReadyUser, ravi: ReadyUser, neha: ReadyUser, id: string;
const as = async <T,>(who: ReadyUser, f: () => Promise<T>) => { me = who; return f(); };
const group = async (students: ReadyUser[]) => String(((await Batch.create({ name: "Python", code: String(new Types.ObjectId()).slice(-6), teacherId: kavita.id, students: students.map((s) => s.id) } as object)) as unknown as { _id: Types.ObjectId })._id);
const today = () => dayKey(new Date()), register = async () => (await Register.findById(registerId(id, today())).lean<RegisterDoc>()), markOf = async (s: ReadyUser) => (await register())?.marks.find((m) => String(m.student) === s.id)?.mark;
const session = async () => (await LiveSession.findOne({ batch: id, status: "live" }).lean<LiveSessionDoc>())!, seen = async (who: ReadyUser) => { const s = await liveState(id, who.id, who.id === kavita.id); if (!s.live) throw new Error("should be live"); return s; };
const ask = () => as(kavita, () => askAttendance({ id })), tap = (who: ReadyUser) => as(who, () => markMyAttendance({ id })), save = (marks: [ReadyUser, Mark][]) => as(kavita, () => saveAttendance({ id, day: today(), marks: marks.map(([s, mark]) => ({ student: s.id, mark })) }));
beforeAll(async () => { await mongoose.connect(uri); });
beforeEach(async () => {
  await mongoose.connection.dropDatabase(); told.length = 0;
  [kavita, asha, ravi, neha] = await Promise.all([make("Kavita", "teacher"), make("Asha"), make("Ravi"), make("Neha")]); id = await group([asha, ravi, neha]);
  expect((await as(kavita, () => startLive({ id }))).ok).toBe(true); told.length = 0;
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("only the class's teacher can ask, and only while it is live", async () => {
  const other = await make("Other", "teacher"), stranger = await make("Stranger");
  for (const who of [asha, other]) { expect((await as(who, () => askAttendance({ id }))).ok).toBe(false); expect((await as(who, () => stopAttendance({ id }))).ok).toBe(false); }
  expect(await tap(asha)).toMatchObject({ ok: false }); expect(await register()).toBeNull();
  expect(await ask()).toMatchObject({ ok: true }); expect(told).toEqual([expect.objectContaining({ to: [asha.id, ravi.id, neha.id], href: `/classes/${id}?attendance=1`, card: true })]);
  // A second press tells nobody again.
  await ask(); expect(told).toHaveLength(1);
  expect((await tap(stranger)).ok).toBe(false); expect((await tap(kavita)).ok).toBe(false); expect(await register()).toBeNull();
  await as(kavita, () => endLive({ id })); expect((await ask()).ok).toBe(false); expect((await tap(asha)).ok).toBe(false);
});
test("in the room or online, one tap marks each student once", async () => {
  await as(ravi, () => joinLive({ id })); await ask();
  expect([await rollsFor(asha), await rollsFor(ravi)].map((r) => r.asks.map((a) => [a.classId, a.className]))).toEqual([[[id, "Python"]], [[id, "Python"]]]);
  expect(await tap(asha)).toMatchObject({ ok: true, data: { how: "offline" } }); expect(await tap(ravi)).toMatchObject({ ok: true, data: { how: "online" } });
  expect([await markOf(asha), await markOf(ravi), await markOf(neha)]).toEqual(["offline", "online", undefined]);
  expect((await rollsFor(asha)).asks).toEqual([]); expect((await rollsFor(neha)).asks).toHaveLength(1); expect((await rollsFor(asha)).live).toBe(true);
  // What was sent first stands, with its own time.
  const first = await tap(asha); expect(await tap(asha)).toEqual(first); expect((await session()).roll!.marks).toHaveLength(2);
  expect(await myAttendance(id, asha.id)).toMatchObject({ attended: 1, held: 1 });
});
test("a whole class can tap in the same second, with no register yet", async () => {
  const many = await Promise.all(Array.from({ length: 40 }, (_, i) => make(`S${i}`))); await Batch.updateOne({ _id: id }, { students: many.map((s) => s.id) }); await ask();
  // Some of them twice, and some come into the live class at the same moment.
  me = many[0]!; const all: Promise<unknown>[] = [];
  for (const [i, s] of many.entries()) { me = s; all.push(markMyAttendance({ id })); if (i % 4 === 0) all.push(markMyAttendance({ id })); if (i % 5 === 0) all.push(joinLive({ id })); }
  for (const r of await Promise.all(all)) expect(r).toMatchObject({ ok: true });
  const r = await register(), marks = r!.marks.map((m) => String(m.student)); expect(marks).toHaveLength(40); expect(new Set(marks).size).toBe(40); expect(await Register.countDocuments()).toBe(1);
  const answered = (await session()).roll!.marks.map((m) => String(m.student)); expect(answered).toHaveLength(40); expect(new Set(answered).size).toBe(40);
});
test("a student has no way to change it, and the teacher has", async () => {
  await ask(); await tap(asha); expect((await as(asha, () => saveAttendance({ id, day: today(), marks: [{ student: asha.id, mark: "online" }] }))).ok).toBe(false); expect((await as(asha, () => clearAttendance({ id, day: today() }))).ok).toBe(false);
  // They tapped from somewhere else, and the teacher puts it right. Tapping, joining, or opening the video doesn't undo that.
  expect((await save([[asha, "absent"]])).ok).toBe(true); expect(await markOf(asha)).toBe("absent");
  await tap(asha); await as(asha, () => joinLive({ id })); await noteVideo(await session(), asha.id, "Asha", true); expect(await markOf(asha)).toBe("absent");
  // Not even when the teacher asks the others again.
  await as(kavita, () => stopAttendance({ id })); await ask(); expect((await rollsFor(asha)).asks).toEqual([]); await tap(asha); expect(await markOf(asha)).toBe("absent");
  expect((await seen(kavita)).roster.map((s) => [s.name, s.marked, s.away])).toEqual([["Asha", null, true], ["Neha", null, false], ["Ravi", null, false]]);
  expect((await save([[asha, "online"]])).ok).toBe(true); expect(await markOf(asha)).toBe("online"); expect((await seen(kavita)).roster.find((s) => s.id === asha.id)!.marked).not.toBeNull();
});
test("someone the teacher marked absent can't tap over it, until the teacher asks again", async () => {
  await ask(); await save([[ravi, "absent"]]); expect((await rollsFor(ravi)).asks).toEqual([]); expect(await tap(ravi)).toMatchObject({ ok: false, message: expect.stringContaining("Only they can change it") }); expect(await markOf(ravi)).toBe("absent");
  await as(kavita, () => stopAttendance({ id })); expect(await tap(neha)).toMatchObject({ ok: false }); told.length = 0; await tap(asha);
  // Ravi was late, and the teacher asks once more.
  await ask(); expect(told[0]!.to).toEqual([asha.id, ravi.id, neha.id]); expect((await tap(ravi)).ok).toBe(true); expect(await markOf(ravi)).toBe("offline");
});
test("asking again goes only to those who haven't answered", async () => {
  await ask(); await tap(asha); await as(kavita, () => stopAttendance({ id })); expect((await rollsFor(neha)).asks).toEqual([]); told.length = 0;
  await ask(); expect(told[0]!.to).toEqual([ravi.id, neha.id]); expect((await rollsFor(asha)).asks).toEqual([]); expect((await rollsFor(neha)).asks).toHaveLength(1); expect((await session()).roll!.marks).toHaveLength(1);
});
test("a register the teacher threw away, or a day with no class, isn't filled again by a tap", async () => {
  for (const undo of [() => clearAttendance({ id, day: today() }), () => markNoClass({ id, day: today(), note: "Holiday" })]) {
    await ask(); await tap(asha); expect((await as(kavita, undo)).ok).toBe(true); expect((await tap(ravi)).ok).toBe(false); expect((await register())?.marks ?? []).toEqual([]);
  }
  // Asked once more, everybody answers afresh.
  await ask(); expect((await tap(asha)).ok).toBe(true); expect(await register()).toMatchObject({ held: true }); expect(await markOf(asha)).toBe("offline");
});
test("a mark the teacher gave before asking is kept, and an absent one becomes present", async () => {
  await save([[asha, "online"], [ravi, "absent"], [neha, "offline"]]); await as(neha, () => joinLive({ id })); await ask();
  expect(await tap(asha)).toMatchObject({ data: { how: "online" } }); expect(await tap(ravi)).toMatchObject({ data: { how: "offline" } }); await tap(neha); expect([await markOf(asha), await markOf(ravi), await markOf(neha)]).toEqual(["online", "offline", "offline"]);
});
test("nothing comes up during an exam, or for somebody who isn't in the class", async () => {
  await ask(); const stranger = await make("Stranger"); expect(await rollsFor(stranger)).toEqual({ live: false, asks: [] }); expect(await rollsFor(kavita)).toEqual({ live: false, asks: [] });
  const exam = (await Exam.create({ title: "E", subject: "S", duration: 60, startDate: new Date(), teacherId: kavita.id, status: "published", batches: [id], class: "x" } as object)) as unknown as { _id: Types.ObjectId };
  await Attempt.create({ examId: exam._id, studentId: asha.id, status: "in-progress", startedAt: new Date(), answers: [] } as object); expect((await rollsFor(asha)).asks).toEqual([]); expect((await rollsFor(ravi)).asks).toHaveLength(1);
});
test("the teacher sees who has answered, a student sees only their own turn, and past classes count both", async () => {
  await as(ravi, () => joinLive({ id })); await ask(); await tap(asha);
  const t = await seen(kavita), a = await seen(asha), n = await seen(neha);
  expect(t.roll).toMatchObject({ open: true }); expect(t.roster.map((s) => [s.name, s.present, s.marked?.how ?? null])).toEqual([["Asha", false, "offline"], ["Neha", false, null], ["Ravi", true, null]]);
  expect([a.roll!.open, n.roll!.open, a.roster]).toEqual([false, true, []]); expect(JSON.stringify(n)).not.toContain(asha.id);
  await as(kavita, () => endLive({ id })); expect((await pastSessions(id, asha.id))[0]).toMatchObject({ attendance: 2, attended: true }); expect((await pastSessions(id, neha.id))[0]).toMatchObject({ attended: false });
});
