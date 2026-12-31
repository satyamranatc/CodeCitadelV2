import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { Announcement, Attempt, Batch, ChatMessage, Exam, Register, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { registerId } from "@/server/attendance";
import { attendanceHome, attendanceReport, examsReport, managementHome, teacherList } from "@/server/management";
import { shareResources } from "@/server/actions/share";
import { dayKey } from "@/lib/format";
import { addDays } from "@/lib/attendance";
import { readView } from "@/lib/attendance-view";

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
  expect(all).toMatchObject({ here: 4, of: 10, percent: 40, held: 4, away: 1 }); expect(all.calls.map((c) => [c.name, c.missed])).toEqual([["Asha", 3]]);
  expect(await attendanceHome(other.id)).toMatchObject({ percent: 100, calls: [], away: 0 });
  expect((await teacherList()).map((t) => t.name)).toEqual(["Kavita", "Other"]);
});

test("the attendance page counts from saved registers, and every filter narrows every number", async () => {
  await mongoose.connection.dropDatabase();
  const [kavita, other, asha, ravi, left] = await Promise.all([make("teacher", "Kavita"), make("teacher", "Other"), make("student", "Asha Rao"), make("student", "Ravi (B)"), make("student", "Left")]);
  await User.updateOne({ _id: ravi.id }, { $set: { rollNumber: "TPS102" } });
  const now = new Date(), today = dayKey(now), every = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, start: "00:00", end: "00:01" }));
  const klass = (name: string, who: ReadyUser, students: ReadyUser[], more: object = {}) => put(Batch, { name, code: name, teacherId: oid(who), students: students.map(oid), archivedAt: null, createdAt: new Date(+now - 200 * DAY), ...more });
  const [py, web, , old] = await Promise.all([klass("Py", kavita, [asha, ravi], { slots: every, createdAt: new Date(+now - 5 * DAY) }), klass("Web", other, [ravi]), klass("Empty", other, []), klass("Old", kavita, [asha], { archivedAt: now })]);
  const save = (c: Types.ObjectId, back: number, marks: [ReadyUser, string][], held = true) => Register.collection.insertOne({ _id: registerId(String(c), addDays(today, -back)), held, marks: marks.map(([w, mark]) => ({ student: oid(w), mark })) } as never);
  await Promise.all([...[1, 2, 3].map((d) => save(py, d, [[asha, "absent"], [ravi, "offline"], [left, "absent"]])), save(py, 4, [], false), save(web, 1, [[ravi, "online"]]), save(web, 40, [[ravi, "absent"]]), save(web, 100, [[ravi, "absent"]]), save(old, 1, [[asha, "absent"]])]);
  const see = (sp: Record<string, string> = {}) => attendanceReport(readView(sp, today), now), names = (d: { students: { name: string }[] }) => d.students.map((s) => s.name);

  const all = await see();
  // Marks of somebody who left still happened. The people listed are the ones in a class today. An archived class is not counted.
  expect(all).toMatchObject({ here: 4, of: 10, percent: 40, held: 4, split: { online: 1 }, change: 40, calls: 1, absent: 1, low: 1, untimed: 1 });
  expect(all.students.map((s) => [s.name, s.call, s.missed, s.attended, s.held])).toEqual([["Asha Rao", true, 3, 0, 3], ["Ravi (B)", false, 0, 4, 4]]);
  // Made five days ago: today and the first day were forgotten, and "no class" is not a forgotten day.
  expect(all.unmarked.map((c) => [c.name, c.unmarked])).toEqual([["Py", [addDays(today, -5), today]]]); expect(all.missing).toBe(2);
  expect(all.byTeacher.map((t) => [t.name, t.percent, t.held, t.unmarked])).toEqual([["Kavita", 33, 3, 2], ["Other", 100, 1, 0]]);
  expect(all.chart).toHaveLength(30); expect(all.chart.at(-2)).toMatchObject({ here: 2, of: 4 }); expect(all.chart.at(-1)!.percent).toBeNull();

  const web1 = await see({ teacher: other.id }); expect(web1).toMatchObject({ percent: 100, calls: 0, low: 0, missing: 0, teacher: { name: "Other" } }); expect(names(web1)).toEqual(["Ravi (B)"]); expect(web1.options.map((c) => c.name)).toEqual(["Empty", "Web"]);
  // A class of another teacher is ignored instead of showing an empty page.
  expect((await see({ teacher: other.id, class: String(py) })).cls).toBeNull(); expect((await see({ class: String(py) }))).toMatchObject({ cls: { name: "Py" }, held: 3, percent: 33 }); expect(await see({ teacher: "nobody", class: "x" })).toMatchObject({ percent: 40 });
  for (const q of ["ravi (", "tps102"]) { const d = await see({ q }); expect(names(d)).toEqual(["Ravi (B)"]); expect(d).toMatchObject({ here: 4, of: 4, percent: 100, calls: 0, absent: 0 }); }
  expect(await see({ q: ".*" })).toMatchObject({ students: [], of: 0, percent: null, missing: 0 });
  expect(await see({ q: "ravi", class: String(web) })).toMatchObject({ here: 1, of: 1 });

  const one = await see({ day: addDays(today, -1) }); expect(one).toMatchObject({ held: 2, here: 2, of: 4, calls: 0, absent: 1, missing: 0, change: null, chart: [] }); expect(one.students.map((s) => [s.name, s.mark])).toEqual([["Asha Rao", "absent"], ["Ravi (B)", null]]);
  expect(await see({ days: "1" })).toMatchObject({ held: 0, percent: null, missing: 1 });
  const long = await see({ days: "90" }); expect(long).toMatchObject({ held: 5, of: 11, change: null }); expect(long.chart).toHaveLength(13); expect(long.chart.reduce((n, w) => n + w.of, 0)).toBe(11); expect(long.chart[0]!.from).toBe(addDays(today, -89));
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

test("exams are counted for the institute, for one teacher and for one class, and a class only counts its own students", async () => {
  await mongoose.connection.dropDatabase();
  const [kavita, other, asha, ravi] = await Promise.all([make("teacher", "Kavita"), make("teacher", "Other"), make("student", "Asha"), make("student", "Ravi")]);
  const batch = (name: string, code: string, who: ReadyUser, students: ReadyUser[]) => put(Batch, { name, code, teacherId: oid(who), students: students.map(oid), archivedAt: null });
  const [py, web, his] = await Promise.all([batch("Py", "AAAAAA", kavita, [asha]), batch("Web", "BBBBBB", kavita, [ravi]), batch("His", "CCCCCC", other, [ravi])]);
  const exam = (who: ReadyUser, batches: Types.ObjectId[]) => put(Exam, { title: "Test", subject: "Python", teacherId: oid(who), status: "published", startDate: new Date(Date.now() - DAY), endDate: null, duration: 30, batches });
  const [both, open, theirs] = await Promise.all([exam(kavita, [py, web]), exam(kavita, []), exam(other, [his])]);
  const paper = (examId: Types.ObjectId, who: ReadyUser, percentage: number, answers: object[] = []) => put(Attempt, { examId, studentId: oid(who), percentage, status: "submitted", submittedAt: new Date(), answers });
  await Promise.all([paper(both, asha, 20), paper(both, asha, 40), paper(both, ravi, 90), paper(open, asha, 30), paper(theirs, ravi, 0, [{ needsReview: true }])]);

  const all = await examsReport("", ""); expect(all).toMatchObject({ teacher: null, papers: 5, given: 3, average: 36 });
  expect(all.teachers.map((t) => [t.name, t.exams, t.papers, t.average])).toEqual([["Other", 1, 1, 0], ["Kavita", 2, 4, 45]]);
  const one = await examsReport(kavita.id, ""); expect(one.classes.map((c) => [c.name, c.exams, c.papers, c.average])).toEqual([["Py", 1, 2, 30], ["Web", 1, 1, 90]]);
  expect(one.others.map((e) => e.id)).toEqual([String(open)]); expect(one.low).toMatchObject([{ name: "Asha", average: 35, className: "Py" }]);
  // The class alone is enough to know the teacher, and Ravi's paper stays out of Asha's class.
  const cls = await examsReport("", String(py)); expect(cls).toMatchObject({ teacher: { name: "Kavita" }, papers: 2, average: 30, given: 1, students: [{ name: "Asha", taken: 1, average: 40 }] });
  // A paper that still waits for the teacher is nobody's score yet.
  expect((await examsReport(other.id, String(his))).students).toMatchObject([{ name: "Ravi", taken: 1, average: null }]);
  expect((await examsReport("nobody", "nothing")).teacher).toBeNull();
});

test("the report card opens from a profile for the student, their own teacher and the office, and for nobody else", async () => {
  await mongoose.connection.dropDatabase();
  const { reportLink } = await import("@/server/report");
  const [boss, architect, kavita, other, asha, ravi, tester] = await Promise.all([make("management", "Pooja"), make("admin", "Arch"), make("teacher", "Kavita"), make("teacher", "Other"), make("student", "Asha"), make("student", "Ravi"), make("tester", "Tess")]);
  const now = await put(Batch, { name: "Py", code: "AAAAAA", teacherId: oid(kavita), students: [oid(asha), oid(ravi)], archivedAt: null }); await put(Batch, { name: "Old", code: "CCCCCC", teacherId: oid(kavita), students: [oid(asha)], archivedAt: new Date() });
  const page = `/classes/${now}/people/${asha.id}`, seen = (who: ReadyUser, person: ReadyUser = asha, ai = false) => reportLink({ id: person.id, role: person.role, ai }, who);
  expect(await seen(asha)).toBe("/results"); expect(await seen(tester, tester)).toBe("/results");
  for (const who of [kavita, boss, architect]) expect(await seen(who)).toBe(page);
  for (const who of [ravi, other, tester]) expect(await seen(who)).toBeNull();
  // Teachers have no report card, Aethria has none, and a student without a class has no page.
  expect(await seen(kavita, kavita)).toBeNull(); expect(await seen(boss, kavita)).toBeNull(); expect(await seen(boss, asha, true)).toBeNull(); expect(await seen(boss, await make("student", "New"))).toBeNull();
});
