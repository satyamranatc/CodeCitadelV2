import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { Announcement, Attempt, Batch, ChatMessage, Exam, Register, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { registerId } from "@/server/attendance";
import { attendanceHome, managementHome, teacherList } from "@/server/management";
import { shareResources } from "@/server/actions/share";
import { dayKey } from "@/lib/format";
import { addDays } from "@/lib/attendance";

const session = vi.hoisted(() => ({ user: null as unknown }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {} }));
vi.mock("next/server", async (real) => ({ ...(await real<object>()), after: () => {} }));
vi.mock("@/server/push", () => ({ push: () => {} }));
vi.mock("@/lib/session", async (real) => {
  const { can } = await import("@/lib/rbac"), { AuthError } = await real<typeof import("@/lib/session")>();
  return { ...(await real<object>()), requireUser: async () => session.user, requirePermission: async (...perms: never[]) => { if (!perms.some((p) => can(session.user as never, p))) throw new AuthError("Not allowed"); return session.user; } };
});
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

test("attendance is added up for each teacher, and only students who are still in the class get a call", async () => {
  await mongoose.connection.dropDatabase();
  const [kavita, other, asha, ravi, left] = await Promise.all([make("teacher", "Kavita"), make("teacher", "Other"), make("student", "Asha"), make("student", "Ravi"), make("student", "Left")]);
  const [py, web] = await Promise.all([put(Batch, { name: "Py", code: "AAAAAA", teacherId: oid(kavita), students: [oid(asha), oid(ravi)], archivedAt: null }), put(Batch, { name: "Web", code: "BBBBBB", teacherId: oid(other), students: [oid(ravi)], archivedAt: null })]);
  const now = dayKey(new Date()), save = (c: Types.ObjectId, back: number, marks: [ReadyUser, string][], held = true) => Register.collection.insertOne({ _id: registerId(String(c), addDays(now, -back)), held, marks: marks.map(([w, mark]) => ({ student: oid(w), mark })) } as never);
  await Promise.all([0, 1, 2].map((d) => save(py, d, [[asha, "absent"], [ravi, "offline"], [left, "absent"]])));
  await Promise.all([save(web, 0, [[ravi, "online"]]), save(web, 3, [], false), save(py, 45, [[ravi, "absent"]])]);
  const all = await attendanceHome();
  expect(all).toMatchObject({ here: 4, of: 10, percent: 40, held: 4 }); expect(all.calls.map((c) => [c.name, c.missed])).toEqual([["Asha", 3]]);
  expect(all.byTeacher.map((t) => [t.name, t.percent, t.held])).toEqual([["Kavita", 33, 3], ["Other", 100, 1]]); expect(all.days.at(-1)).toMatchObject({ here: 2, of: 4 });
  expect(await attendanceHome(other.id)).toMatchObject({ percent: 100, calls: [], byClass: [{ name: "Web", percent: 100 }] });
  expect((await teacherList()).map((t) => t.name)).toEqual(["Kavita", "Other"]);
});

test("management shares by message or on a class stream, and nobody can send a false name or an unsafe link", async () => {
  await mongoose.connection.dropDatabase();
  const [boss, kavita, asha] = await Promise.all([make("management", "Pooja"), make("teacher", "Kavita"), make("student", "Asha")]), py = await put(Batch, { name: "Py", code: "AAAAAA", teacherId: oid(kavita), students: [oid(asha)], archivedAt: null });
  session.user = boss;
  expect(await shareResources({ students: [asha.id], items: ["/notes/python"], note: "Read this first" })).toMatchObject({ ok: true, message: "Sent to 1 student" });
  const sent = await ChatMessage.find().lean<{ text: string }[]>(); expect(sent).toHaveLength(1); expect(sent[0]!.text).toMatch(/^Read this first\n\nPython notes\nhttps?:\/\/.+\/notes\/python$/);
  expect(await shareResources({ classId: String(py), items: ["/problems"] })).toMatchObject({ ok: true }); expect(await Announcement.countDocuments({ batchId: py, createdBy: boss.id })).toBe(1);
  for (const bad of [{ students: [asha.id], items: ["https://evil.example"] }, { students: [asha.id], link: "http://plain.example" }, { students: [asha.id], link: "javascript:alert(1)" }, { students: [asha.id] }, { items: ["/problems"] }, { students: [asha.id], classId: String(py), items: ["/problems"] }]) expect((await shareResources(bad)).ok).toBe(false);
  session.user = asha; expect((await shareResources({ students: [boss.id], items: ["/problems"] })).ok).toBe(false);
  session.user = kavita; expect((await shareResources({ students: [asha.id], items: ["/problems"] })).ok).toBe(false);
  expect(await ChatMessage.countDocuments()).toBe(1);
});
