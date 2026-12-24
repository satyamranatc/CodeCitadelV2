import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Attempt, Batch, Exam, Lab, LiveActivity, LiveMessage, LiveResponse, LiveSession, MonitorEvent, Question, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AttemptDoc } from "@/lib/types";
import { openAttempt, pulse } from "@/server/exams";
import { endSession, touch, viewLive, type LiveData } from "@/server/live";
import type { Signal } from "@/lib/live-sync";
import { poke, pushCode, pushSignal, watchLive } from "@/server/live-hub";
import { saveSignal, signalsFor, signalsSince } from "@/server/live-peers";
import type { LiveCodes } from "@/server/live-lab";
import { monitorSnapshot } from "@/server/monitor";

vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

let student: { _id: Types.ObjectId }, teacher: Types.ObjectId, batch: { _id: Types.ObjectId };
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => {
  teacher = new Types.ObjectId();
  student = (await User.create({ name: "Asha", email: `${new Types.ObjectId()}@example.com`, role: "student" } as object)) as unknown as { _id: Types.ObjectId };
  batch = (await Batch.create({ name: "T", code: String(Math.random()).slice(2, 8), teacherId: teacher, students: [student._id] } as object)) as unknown as { _id: Types.ObjectId };
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("watchers hear about changes once, never see the key early, and are told when class ends", async () => {
  const session = (await LiveSession.create({ batch: batch._id, teacher } as object)) as unknown as { _id: Types.ObjectId };
  const activity = (await LiveActivity.create({ session: session._id, batch: batch._id, type: "mcq", question: "1+1", options: [{ id: "A", text: "1" }, { id: "B", text: "2" }], correctAnswer: "B" } as object)) as unknown as { _id: Types.ObjectId };
  const heard: (LiveData | null)[] = [], id = String(batch._id), me = String(student._id);
  const leave = watchLive(id, (d) => heard.push(d));
  await vi.waitFor(() => expect(heard).toHaveLength(1), 3000);

  await LiveResponse.create({ activity: activity._id, session: session._id, batch: batch._id, student: student._id, selectedOption: "B", isCorrect: true, marksEarned: 1 } as object);
  await touch(session._id);
  await vi.waitFor(() => expect(heard).toHaveLength(2), 5000);
  const mine = viewLive(heard[1]!, me, false), other = viewLive(heard[1]!, String(new Types.ObjectId()), false), staff = viewLive(heard[1]!, String(teacher), true);
  if (!mine.live || !other.live || !staff.live) throw new Error("should be live");
  expect(mine.activities[0]).toMatchObject({ correctAnswer: null, counts: null, responses: 0, mine: { option: "B", isCorrect: null, marks: 0 } });
  expect([other.activities[0]!.mine, other.roster, other.activities[0]!.answers]).toEqual([null, [], []]);
  expect(staff.activities[0]).toMatchObject({ correctAnswer: "B", responses: 1, answers: [{ name: "Asha", option: "B" }] });

  await endSession(session._id, "manual");
  await vi.waitFor(() => expect(heard.at(-1)).toBeNull(), 5000);
  leave();
}, 20_000);

test("several answers save together, and the monitor picks up new activity", async () => {
  const exam = (await Exam.create({ title: "T", teacherId: teacher, class: "T", subject: "S", duration: 10, startDate: new Date(Date.now() - 60_000), status: "published", batches: [batch._id], monitoring: "standard", totalMarks: 2 } as object)) as unknown as { _id: Types.ObjectId };
  const qs = await Question.insertMany([
    { examId: exam._id, question: "a", options: [{ id: "A", text: "1" }], correctAnswer: "A", marks: 1 },
    { examId: exam._id, question: "b", questionType: "practical", marks: 1 },
    { examId: exam._id, question: "c", questionType: "practical", marks: 1 },
  ] as object[]);
  const user = { id: String(student._id), name: "Asha", email: "", photo: "", role: "student", approved: true, rollNumber: "", className: "" } as ReadyUser;
  const p = await openAttempt(String(exam._id), user, "device-1234"), send = (answers: object[], signals: object[] = []) =>
    pulse(p.attemptId, user, { deviceId: "device-1234", current: 1, answers: answers as never, signals: signals as never });
  const [a, b, c] = qs.map((q) => String(q._id));
  await send([{ questionId: a, selected: "A", marked: true }, { questionId: b, code: "print(1)" }, { questionId: c, code: "  " }, { questionId: String(new Types.ObjectId()), selected: "A" }]);
  const saved = (await Attempt.findById(p.attemptId).lean<AttemptDoc>())!;
  expect(saved.answers.map((x) => [x.selectedAnswer, x.submittedCode, x.markedForReview])).toEqual([["A", null, true], [null, "print(1)", false], [null, "  ", false]]);

  const doc = (await Exam.findById(exam._id).lean())!, look = async () => (await monitorSnapshot(doc as never)).rows[0]!;
  expect(await look()).toMatchObject({ name: "Asha", answered: 2, total: 3, state: "online", pending: false, events: [] });
  await send([], [{ type: "paste", agoMs: 0, durationMs: 0, detail: "" }]);
  expect((await look()).events).toHaveLength(1);
  expect((await look()).events).toHaveLength(1);
  expect(await MonitorEvent.countDocuments({ examId: exam._id })).toBe(1);
});

test("in the class lab, students see only the teacher's code and the teacher sees everyone's", async () => {
  const id = String(batch._id), me = String(student._id), boss = String(teacher), key = String(new Types.ObjectId());
  const session = (await LiveSession.create({ batch: batch._id, teacher, lab: { key, lang: "python", openedAt: new Date(), by: boss } } as object)) as unknown as { _id: Types.ObjectId };
  const save = (who: string, content: string) => Lab.updateOne({ _id: `${who}:${key}` }, { $set: { lang: "python", files: [{ name: "main.py", content }] } }, { upsert: true });
  await save(me, "old work");
  const pupil: LiveCodes[] = [], staff: LiveCodes[] = [], said = (l: LiveCodes[]) => l.flatMap((c) => c.codes.map((x) => `${x.user === boss ? "teacher" : "student"}: ${x.files[0]!.content}`));
  // The student is first, so only the teacher's code has been read when the teacher arrives.
  const leave = [watchLive(id, () => {}, { all: false, tell: (c) => pupil.push(c) })];
  await new Promise((r) => setTimeout(r, 300));
  leave.push(watchLive(id, () => {}, { all: true, tell: (c) => staff.push(c) }));
  await vi.waitFor(() => expect(said(staff)).toEqual(["student: old work"]), 5000);

  // Saved by another server instance: found by looking. Saved by this one: handed over without a look, once.
  await save(boss, "a = 1");
  await vi.waitFor(() => expect(said(pupil)).toEqual(["teacher: a = 1"]), 5000);
  const at = Date.now() + 1;
  pushCode(id, key, { user: me, files: [{ name: "main.py", content: "new work" }], out: "", at });
  pushCode(id, key, { user: me, files: [{ name: "main.py", content: "new work" }], out: "", at });
  pushCode(id, String(new Types.ObjectId()), { user: boss, files: [{ name: "main.py", content: "another lab" }], out: "", at });
  expect(said(staff)).toEqual(["student: old work", "teacher: a = 1", "student: new work"]);
  expect(said(pupil)).toEqual(["teacher: a = 1"]);
  leave.forEach((l) => l());
  await endSession(session._id, "manual");
}, 20_000);

test("chat reaches the class in order, and belongs to one live class", async () => {
  const session = (await LiveSession.create({ batch: batch._id, teacher } as object)) as unknown as { _id: Types.ObjectId }, id = String(batch._id), me = String(student._id);
  const say = (s: unknown, by: unknown, text: string, at: number) => LiveMessage.create({ _id: `${s}:${new Types.ObjectId()}`, by, name: "N", staff: false, text, at: new Date(at) } as object);
  const heard: (LiveData | null)[] = [], leave = watchLive(id, (d) => heard.push(d));
  await vi.waitFor(() => expect(heard).toHaveLength(1), 3000);
  await say(session._id, teacher, "second", 2000); await say(session._id, student._id, "first", 1000); await say(new Types.ObjectId(), teacher, "another class", 1500);
  await touch(session._id); poke(id);
  await vi.waitFor(() => expect(heard).toHaveLength(2), 5000);
  const view = viewLive(heard[1]!, me, false);
  expect(view.live && view.messages.map((m) => [m.text, m.mine])).toEqual([["first", true], ["second", false]]);
  leave(); await endSession(session._id, "manual");
}, 20_000);

test("introductions reach only the tab they are for, and go when the class ends", async () => {
  const session = (await LiveSession.create({ batch: batch._id, teacher } as object)) as unknown as { _id: Types.ObjectId }, id = String(batch._id);
  const boss = `${teacher}.teachertab`, kid = `${student._id}.studenttab`, got: Record<string, Signal[]> = { boss: [], kid: [], other: [] };
  const hear = (who: string, peer: string, all = false) => watchLive(id, () => {}, { all, tell: () => {}, peer, meet: (s) => got[who]!.push(s) });
  const leave = [hear("boss", boss, true), hear("other", `${new Types.ObjectId()}.othertab`)];
  const pass = (s: Omit<Signal, "at">) => { const x = { ...s, at: Date.now() }; pushSignal(id, x); return saveSignal(session._id, x); };
  await pass({ from: boss, to: "*", kind: "host", sdp: "" });
  leave.push(hear("kid", kid)); // arrives later, and is still told whose screen is the teacher's
  expect(got.kid!.map((s) => s.kind)).toEqual(["host"]);
  // From another server: only saved, and found by looking. Never delivered twice.
  await saveSignal(session._id, { from: kid, to: boss, kind: "offer", sdp: "v=0", at: Date.now() });
  await vi.waitFor(() => expect(got.boss!.map((s) => [s.kind, s.from])).toEqual([["offer", kid]]), 5000);
  await pass({ from: boss, to: kid, kind: "answer", sdp: "v=0" });
  await new Promise((r) => setTimeout(r, 1500));
  expect([got.boss!.length, got.kid!.map((s) => s.kind), got.other!.map((s) => s.kind)]).toEqual([1, ["host", "answer"], ["host"]]);
  leave.forEach((l) => l());
  await endSession(session._id, "manual");
  expect(await signalsSince(session._id, 0)).toEqual([]);
}, 20_000);

test("two introductions saved in the wrong order both arrive, and a tab with a silent stream can ask for its own", async () => {
  const session = (await LiveSession.create({ batch: batch._id, teacher } as object)) as unknown as { _id: Types.ObjectId }, id = String(batch._id);
  const boss = `${teacher}.v-teachertab`, a = `${new Types.ObjectId()}.v-studentaa`, b = `${new Types.ObjectId()}.v-studentbb`, got: string[] = [];
  const leave = watchLive(id, () => {}, { all: false, tell: () => {}, peer: boss, meet: (s) => got.push(s.from) }), at = Date.now();
  await saveSignal(session._id, { from: boss, to: "*", kind: "host", sdp: "", at: at - 1000 });
  await saveSignal(session._id, { from: b, to: boss, kind: "offer", sdp: "v=0", at });
  await vi.waitFor(() => expect(got).toEqual([b]), 5000);
  // Asked for a moment earlier, but slower to be saved. It used to be lost, and that student waited for the next try.
  await saveSignal(session._id, { from: a, to: boss, kind: "offer", sdp: "v=0", at: at - 40 });
  await vi.waitFor(() => expect(got).toEqual([b, a]), 5000);
  await saveSignal(session._id, { from: boss, to: a, kind: "answer", sdp: "v=0", at: Date.now(), re: "try1" });
  expect((await signalsFor(session._id, a)).map((s) => [s.kind, s.re])).toEqual([["host", undefined], ["answer", "try1"]]);
  expect((await signalsFor(session._id, b)).map((s) => s.kind)).toEqual(["host"]);
  expect((await signalsFor(session._id, boss)).map((s) => s.from)).toEqual([a, b]);
  leave(); await endSession(session._id, "manual");
}, 20_000);
