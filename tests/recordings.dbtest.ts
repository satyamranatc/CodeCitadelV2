import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import type { PlanView } from "@/lib/app-api";
import { Batch, ClassPlan, Register, User, Watch } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { createClass } from "@/server/actions/classes";
import { addRecording, markDay, recordingReport, removeDay, removeRecording, startPlan } from "@/server/actions/plan";
import { registerId } from "@/server/attendance";
import { planView } from "@/server/plan";
import { lecturesFor } from "@/server/lectures";
import { addWatch } from "@/server/recordings";
import { dayKey } from "@/lib/format";

let me: ReadyUser;
const pushed: { title: string }[] = []; let youtube = 200;
vi.mock("@/server/push", () => ({ push: (_: unknown, p: { title: string }) => void pushed.push(p), sendPush: async () => {} }));
vi.stubGlobal("fetch", async () => new Response("{}", { status: youtube }));
// The class count is remembered for a few seconds. Here every look should be a fresh one.
vi.mock("@/lib/cached", () => ({ cached: (_: string, __: number, load: () => unknown) => load() }));
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requireUser: async (...r: Role[]) => { if (r.length && !r.includes(me.role)) throw new AuthError("no"); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
const ok = <T,>(r: { ok: boolean; data?: T }) => { expect(r).toMatchObject({ ok: true }); return r.data!; };
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const LINK = "https://youtu.be/dQw4w9WgXcQ?si=x";
async function taught() {
  const [admin, teacher, other, asha, ravi] = await Promise.all([make("admin", "Office"), make("teacher", "Kavita"), make("teacher", "Other"), make("student", "Asha"), make("student", "Ravi")]);
  me = admin; const { id } = ok(await createClass({ name: "Py", teacherId: teacher.id })); await Batch.updateOne({ _id: id }, { students: [asha.id, ravi.id] });
  const v = ok(await startPlan({ id, key: "python" })) as PlanView; pushed.length = 0;
  return { id, admin, teacher, other, asha, ravi, a: v.days[0]!.id, b: v.days[1]!.id, students: [asha.id, ravi.id].map((x) => new Types.ObjectId(x)) };
}

test("only the class's own teacher or the admin adds a recording, once, to a class that was taught", async () => {
  const { id, admin, teacher, other, asha, a, b } = await taught(), add = (day: string, link = LINK) => addRecording({ id, day, link });
  me = teacher; expect((await add(a)).ok).toBe(false); ok(await markDay({ id, day: a, state: "done" }));
  for (const p of [other, asha]) { me = p; expect((await add(a)).ok).toBe(false); }
  me = teacher; expect((await add(a, "https://example.com/v=dQw4w9WgXcQ")).ok).toBe(false);
  youtube = 403; expect(await add(a)).toMatchObject({ ok: false, message: expect.stringContaining("Unlisted") }); youtube = 200; expect(pushed).toEqual([]);
  const twice = await Promise.all([add(a), add(a)]); expect(twice.filter((r) => r.ok).length).toBe(1); expect(pushed.length).toBe(1);
  const v = await planView(id, [], teacher, true); expect(v!.days[0]!.videos).toMatchObject([{ video: "dQw4w9WgXcQ", name: "Class recording" }]);
  for (const n of [1, 2, 3, 4]) ok(await add(a, `https://youtu.be/abcdefghij${n}`)); expect(await add(a, "https://youtu.be/abcdefghij9")).toMatchObject({ ok: false, message: expect.stringContaining("at most 5") });
  me = admin; ok(await markDay({ id, day: b, state: "done" })); ok(await add(b));
});

test("watching counts what played, stays private, and the teacher sees who was absent and still has to watch", async () => {
  const { id, admin, teacher, other, asha, ravi, a, students } = await taught();
  me = teacher; ok(await markDay({ id, day: a, state: "done" })); const rec = (ok(await addRecording({ id, day: a, link: LINK })) as PlanView).days[0]!.videos[0]!.id;
  await Register.create({ _id: registerId(id, dayKey(new Date())), held: true, by: teacher.id, marks: [{ student: asha.id, mark: "absent" }, { student: ravi.id, mark: "present" }] } as object);
  const play = (who: ReadyUser, pieces: number[], place = 0) => addWatch(id, rec, who.id, { pieces, length: 995, place });
  await Promise.all([play(asha, [0, 1]), play(asha, [1, 2])]); // two first reports at once
  expect(await play(asha, [2, 99, 500], 990)).toEqual({ percent: 4 }); // jumping to the end is not watching, and pieces past the end don't count
  expect(await play(ravi, Array.from({ length: 50 }, (_, i) => i))).toEqual({ percent: 50 }); expect(await play(ravi, Array.from({ length: 45 }, (_, i) => i + 50))).toEqual({ percent: 95 });
  const hers = (await planView(id, students, asha, false))!.days[0]!; expect(hers).toMatchObject({ missed: true, videos: [{ percent: 4, place: 0, watched: 0, opened: 0 }] });
  await play(asha, [2], 300); expect((await planView(id, students, asha, false))!.days[0]!.videos[0]!.place).toBe(300);
  expect((await planView(id, students, ravi, false))!.days[0]!).toMatchObject({ missed: false, videos: [{ percent: 95 }] });
  expect((await planView(id, students, teacher, true))!.days[0]!.videos[0]).toMatchObject({ watched: 1, opened: 2, percent: 0 });
  me = teacher; expect(ok(await recordingReport({ id, recording: rec }))).toMatchObject([{ name: "Asha", absent: true, percent: 4 }, { name: "Ravi", absent: false, percent: 95 }]);
  for (const p of [other, asha]) { me = p; expect((await recordingReport({ id, recording: rec })).ok).toBe(false); expect((await removeRecording({ id, day: a, recording: rec })).ok).toBe(false); }
  me = teacher; ok(await removeRecording({ id, day: a, recording: rec })); expect(await Watch.countDocuments()).toBe(0); await expect(play(asha, [3])).rejects.toThrow("removed");
  const again = (ok(await addRecording({ id, day: a, link: LINK })) as PlanView).days[0]!.videos[0]!.id; await addWatch(id, again, asha.id, { pieces: [1], length: 100, place: 1 });
  me = admin; ok(await removeDay({ id, day: a })); expect(await Watch.countDocuments()).toBe(0);
});

test("a syllabus saved before recordings existed still opens", async () => {
  const { id, teacher, asha, students } = await taught(); expect((await ClassPlan.findById(id).lean())!.days[0]!.videos).toBeUndefined();
  for (const [p, staff] of [[teacher, true], [asha, false]] as const) expect((await planView(id, students, p, staff))!.days.every((d) => d.videos.length === 0 && !d.missed)).toBe(true);
});

test("the Lectures tab shows recordings and lectures of somebody's own classes only, with their own progress", async () => {
  const { id, admin, teacher, other, asha, ravi, a } = await taught(), out = await make("student", "Outsider");
  me = teacher; ok(await markDay({ id, day: a, state: "done" })); const rec = (ok(await addRecording({ id, day: a, link: LINK })) as PlanView).days[0]!.videos[0]!.id;
  await Batch.updateOne({ _id: id }, { $push: { lectures: { title: "Welcome", description: "", moduleTitle: "", date: new Date("2026-01-01"), youtubeUrl: "https://example.com/film", notesUrl: "" } } });
  await Register.create({ _id: registerId(id, dayKey(new Date())), held: true, by: teacher.id, marks: [{ student: asha.id, mark: "absent" }] } as object);
  await addWatch(id, rec, asha.id, { pieces: [0, 1], length: 40, place: 20 });
  const a1 = await lecturesFor(asha); expect(a1.classes).toMatchObject([{ id, count: 2 }]); expect(a1.list).toMatchObject([{ missed: true, recording: { percent: 50 } }, { title: "Welcome", recording: null, video: "", link: "https://example.com/film" }]);
  expect((await lecturesFor(ravi)).list[0]).toMatchObject({ missed: false, recording: { percent: 0, opened: 0 } }); expect((await lecturesFor(teacher)).list[0]).toMatchObject({ size: 2, recording: { opened: 1, watched: 0 } });
  for (const who of [out, other]) expect((await lecturesFor(who)).list).toEqual([]); expect((await lecturesFor(admin)).list.filter((l) => l.classId === id).length).toBe(2);
});
