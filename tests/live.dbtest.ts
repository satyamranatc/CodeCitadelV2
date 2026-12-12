import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Attempt, Batch, Exam, LiveActivity, LiveResponse, LiveSession, MonitorEvent, Question, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AttemptDoc } from "@/lib/types";
import { openAttempt, pulse } from "@/server/exams";
import { endSession, touch, viewLive, type LiveData } from "@/server/live";
import { watchLive } from "@/server/live-hub";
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
  const user = { id: String(student._id), name: "Asha", email: "", image: "", role: "student", approved: true, rollNumber: "", className: "" } as ReadyUser;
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
