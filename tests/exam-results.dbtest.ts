import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { AcademicIntervention, Attempt, Batch, Exam, ExamNote, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { ExamDoc, Role } from "@/lib/types";
import { saveTeacherStudentNote, sendTeacherExamFeedback } from "@/server/actions/exam-intelligence";
import { attemptTeacherContext, examTeacherAnalytics } from "@/server/results";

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
  const exam = (back: number, more: object = {}) => put(Exam, { title: "Test", subject: "Python", teacherId: oid(kavita), status: "expired", examType: "classroom", startDate: ago(back), endDate: ago(back - 0.5), duration: 30, batches: [py], totalMarks: 10, passingMarks: 4, questions: [], ...more });
  const paper = (examId: Types.ObjectId, who: ReadyUser, percentage: number, more: object = {}) => put(Attempt, { examId, studentId: oid(who), percentage, score: percentage / 10, totalMarks: 10, status: "submitted", submittedAt: ago(1), attemptNo: 1, answers: [], ...more });
  me = kavita; return { kavita, asha, ravi, zoya, py, exam, paper };
};

test("earlier exams are the ones from before: a later one never counts, and another subject says nothing about a student", async () => {
  const { asha, exam, paper } = await setup();
  const [first, maths, now, later] = [await exam(30), await exam(25, { subject: "Maths", title: "Sums" }), await exam(20), await exam(5, { title: "Later" })];
  await Promise.all([paper(first, asha, 90), paper(maths, asha, 10), paper(now, asha, 60), paper(later, asha, 100)]);
  const look = async (id: Types.ObjectId) => (await examTeacherAnalytics((await Exam.findById(id).lean<ExamDoc>())!)).intelligence;
  const here = await look(now); expect(here.studentTrends[asha.id]).toMatchObject({ priorCount: 1, priorAvg: 90, deltaFromPriorAvg: -30, declining: true }); expect(here.history.map((h) => h.title)).toEqual(["Test", "Sums", "Test"]);
  expect((await look(first)).studentTrends).toEqual({}); expect((await look(later)).studentTrends[asha.id]).toMatchObject({ priorCount: 2, priorAvg: 75, deltaFromPriorAvg: 25 });
});

test("whoever is writing is left in peace, the paper that counts decides, and nobody has missed an exam that is still open", async () => {
  const { asha, ravi, zoya, exam, paper } = await setup(), open = await exam(0.1, { status: "published", endDate: new Date(Date.now() + DAY) }), done = await exam(9);
  const send = (id: Types.ObjectId, audience: string) => sendTeacherExamFeedback({ examId: String(id), audience, message: "A few words for you" }), last = async () => (await ExamNote.findOne().sort({ _id: -1 }).lean<{ to: unknown[] }>())!.to.map(String).sort();
  await Promise.all([paper(open, asha, 80), paper(open, ravi, 0, { status: "in-progress", submittedAt: null })]);
  expect((await send(open, "all")).ok).toBe(true); expect(await last()).toEqual([asha.id, zoya.id].sort()); expect((await send(open, "not_taken")).ok).toBe(false);
  // Asha's second try passed, and that is the one the results show.
  await Promise.all([paper(done, asha, 90, { attemptNo: 2 }), paper(done, asha, 10, { attemptNo: 1 }), paper(done, ravi, 20)]);
  expect((await send(done, "passed")).ok).toBe(true); expect(await last()).toEqual([asha.id]); expect((await send(done, "failed")).ok).toBe(true); expect(await last()).toEqual([ravi.id]); expect((await send(done, "not_taken")).ok).toBe(true); expect(await last()).toEqual([zoya.id]);
});

test("a teacher reads the notes of teachers, only The Architect also reads what the office wrote, and a note needs a student of the exam", async () => {
  const { kavita, asha, exam } = await setup(), [office, admin, stranger] = await Promise.all([make("management", "Pooja"), make("admin", "The Architect"), make("student", "Other")]), id = await exam(3), note = (who: ReadyUser) => saveTeacherStudentNote({ examId: String(id), studentId: who.id, note: "Mixes up lists and tuples" });
  await AcademicIntervention.create({ studentId: asha.id, note: "Fees are late", createdBy: office.id, createdByName: "Pooja" } as object); expect((await note(asha)).ok).toBe(true); expect((await note(stranger)).ok).toBe(false); expect(await AcademicIntervention.countDocuments()).toBe(2);
  const e = (await Exam.findById(id).lean<ExamDoc>())!, read = async (who: ReadyUser) => (await attemptTeacherContext(asha.id, e, who)).notes.map((n) => n.note).sort();
  expect(await read(kavita)).toEqual(["Mixes up lists and tuples"]); expect(await read(admin)).toEqual(["Fees are late", "Mixes up lists and tuples"]);
});
