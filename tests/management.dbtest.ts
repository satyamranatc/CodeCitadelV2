import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { Attempt, Batch, Exam, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { managementHome } from "@/server/management";

vi.mock("@/lib/cached", () => ({ cached: (_: string, __: number, load: () => unknown) => load() }));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as unknown as ReadyUser; };
const DAY = 86_400_000, put = async (m: typeof Exam | typeof Attempt | typeof Batch, doc: object) => { const _id = new Types.ObjectId(); await m.collection.insertOne({ _id, ...doc } as never); return _id; }, oid = (u: ReadyUser) => new Types.ObjectId(u.id);

test("management sees each teacher's own numbers, and only students who really need a hand", async () => {
  const [boss, kavita, other, asha, ravi] = await Promise.all([make("management", "Pooja"), make("teacher", "Kavita"), make("teacher", "Other"), make("student", "Asha"), make("student", "Ravi")]);
  await Promise.all([put(Batch, { name: "Py", code: "AAAAAA", teacherId: oid(kavita), students: [oid(asha), oid(ravi)], archivedAt: null, lectures: [{ title: "One" }] }), put(Batch, { name: "Web", code: "BBBBBB", teacherId: oid(other), students: [oid(ravi)], archivedAt: null })]);
  const exam = (who: ReadyUser, more: object = {}) => put(Exam, { title: "Test", subject: "Python", teacherId: oid(who), status: "published", startDate: new Date(Date.now() - DAY), endDate: null, duration: 30, ...more });
  const [one, two, his, self, draft] = await Promise.all([exam(kavita), exam(kavita), exam(other), exam(kavita, { selfPractice: true }), exam(kavita, { status: "draft" })]);
  const paper = (examId: Types.ObjectId, who: ReadyUser, percentage: number, more: object = {}) => put(Attempt, { examId, studentId: oid(who), percentage, status: "submitted", submittedAt: new Date(), answers: [], ...more });
  await Promise.all([paper(one, asha, 20), paper(two, asha, 30), paper(one, ravi, 90), paper(two, ravi, 80, { submittedAt: new Date(Date.now() - 40 * DAY) }), paper(his, ravi, 10), paper(self, ravi, 5), paper(draft, ravi, 0, { status: "in-progress" })]);

  const all = await managementHome(boss, "");
  expect(all).toMatchObject({ one: null, classes: 2, students: 2, papers: 4, average: 38, low: [{ name: "Asha", average: 25, exams: 2 }] });
  expect(all.teachers.map((t) => [t.name, t.students, t.exams, t.papers, t.average])).toEqual([["Kavita", 2, 2, 3, 47], ["Other", 1, 1, 1, 10]]);
  expect(all.bands.map((b) => b.count)).toEqual([1, 0, 3]); expect(all.days.at(-1)!.count).toBe(4);
  const his1 = await managementHome(boss, other.id); expect(his1).toMatchObject({ one: { name: "Other" }, classes: 1, students: 1, papers: 1, average: 10, low: [] }); expect(his1.quiet.map((r) => r.name)).toEqual(["Ravi"]);
  expect((await managementHome(boss, "nobody")).one).toBeNull();
});
