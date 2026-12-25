import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { dayKey } from "@/lib/format";
import { Attempt, Batch, Classwork, DataLab, Design, Exam, LabDay, Post, Register, Solve, Submission, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { testsKey } from "@/lib/checks";
import { judge, saveSolve } from "@/server/actions/logic";
import { leaderboard } from "@/server/leaderboard";
import { logicStudents, logicSummary, openProblem, problemOf, workbook } from "@/server/logic";
import { Journey } from "@/server/path";
import { performanceOf } from "@/server/performance";
import { addReading } from "@/server/reading";

let me: ReadyUser;
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => ({ AuthError: class extends Error {}, requirePageUser: async () => me, requireUser: async () => me }));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
const share = (u: ReadyUser) => Post.create({ author: u.id, text: "Today I learnt how loops work" } as object);
/** What the student's browser would send after running a program that prints these outputs. */
const send = (id: string, out: (right: string, i: number) => string, lang = "python") => { const p = problemOf(id)!; return judge({ id, lang, code: "x", key: testsKey(p.tests), results: p.tests.map((t, i) => ({ out: out(t.output, i), err: "", ended: "ok" })) }); };
const ok = (right: string) => right;

test("questions are marked on the server, count once, and no level is locked", async () => {
  const asha = await make("student", "Asha"); me = asha;
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 8 * 86_400_000 }); // the free week is over
  expect(await send("0-hello-world", ok)).toMatchObject({ ok: false, message: expect.stringContaining("community") }); vi.useRealTimers(); await share(asha);
  expect(await saveSolve({ id: "0-hello-world", lang: "python", code: "print(" })).toMatchObject({ ok: true }); expect((await logicSummary(asha.id)).solved).toBe(0);
  expect((await send("0-hello-world", () => "hello"))).toMatchObject({ ok: true, data: { passed: 0, isNew: false } });
  expect((await send("0-hello-world", ok))).toMatchObject({ ok: true, data: { passed: 1, isNew: true, left: 7, next: { title: "Three lines" } } });
  expect((await send("0-hello-world", ok, "java"))).toMatchObject({ data: { isNew: false } });
  expect(await logicSummary(asha.id)).toMatchObject({ solved: 1, tries: 3, week: 1 }); expect((await Solve.findById(`${asha.id}:0-hello-world:python`).lean())!.tries).toBe(2);
  // A later, worse try never takes a solved question away.
  await send("0-hello-world", () => ""); expect((await logicSummary(asha.id)).solved).toBe(1);
  expect((await workbook(asha)).next).toMatchObject({ title: "Three lines" }); // One question solved: the next one is suggested, and a much later one is still open.
  expect(await openProblem(asha, "1-leap-year")).toMatchObject({ title: "Leap year" }); expect(await send("1-leap-year", ok)).toMatchObject({ ok: true, data: { isNew: true } });
  expect((await send("0-five-times", ok))).toMatchObject({ data: { left: 6 } }); expect(await openProblem(asha, "0-store-a-name")).toMatchObject({ title: "Store a name" });
  expect((await workbook(asha)).levels.every((l) => l.open)).toBe(true); expect(await openProblem(asha, "nope")).toBeNull();
});
test("hidden tests give nothing away", async () => {
  const kavita = await make("teacher", "Kavita"); me = kavita;
  const p = await openProblem(kavita, "1-leap-year"); expect(p).toMatchObject({ lang: "python" }); if (!p) throw new Error();
  expect(p.tests.filter((t) => t.hidden).every((t) => !t.input && !t.output)).toBe(true);
  const r = await send("1-leap-year", (t, i) => (i > 1 ? "wrong" : t)); expect(r).toMatchObject({ data: { passed: 2, total: 4 } }); expect(JSON.stringify(r)).not.toContain("1900");
  expect(await judge({ id: "1-leap-year", lang: "python", code: "", key: "old", results: [] })).toMatchObject({ ok: false });
});
test("the report, the teacher's list and the leaderboard all read the same work", async () => {
  const [kavita, other, asha] = await Promise.all([make("teacher", "Kavita"), make("teacher", "Other"), make("student", "Asha")]); me = asha; await share(asha);
  const c = (await Batch.create({ name: "Python", code: String(new Types.ObjectId()).slice(-8), teacherId: kavita.id, students: [asha.id] } as object)) as unknown as { _id: Types.ObjectId }, today = dayKey(new Date());
  const e = (await Exam.create({ title: "Basics", subject: "Python", class: "10", teacherId: kavita.id, batches: [c._id], status: "published", startDate: new Date(), totalMarks: 10, duration: 10 } as object)) as unknown as { _id: Types.ObjectId };
  await Attempt.create({ studentId: asha.id, examId: e._id, answers: [], score: 8, totalMarks: 10, percentage: 80, status: "submitted", startedAt: new Date(), submittedAt: new Date() } as object);
  await Register.create({ _id: `${c._id}:${today}`, held: true, marks: [{ student: asha.id, mark: "present" }], by: kavita.id } as object);
  await send("0-hello-world", ok); await addReading(asha.id, "python/loops", 45);
  // A second report in the same second can't add a made-up hour.
  await addReading(asha.id, "python/loops", 120);
  const p = await performanceOf(asha), of = (k: string) => p.parts.find((x) => x.key === k)!.value;
  expect([of("attendance"), of("practice"), of("study"), of("homework")]).toEqual([100, 3, 5, null]); expect(p.interviews).toBeNull(); expect(p.streak).toBe(1);
  const d = p.days.find((x) => x.day === today)!; expect(d).toMatchObject({ came: true, solved: 1, exams: 1, posts: 1 }); expect(d.read).toBeGreaterThanOrEqual(45); expect(d.read).toBeLessThan(51);
  expect(await logicStudents(kavita)).toMatchObject([{ name: "Asha", solved: 1 }]); expect(await logicStudents(other)).toEqual([]);
  // One easy question, one day in class and one post. The exam stands beside the points, not in them.
  const [row] = (await leaderboard(kavita, String(c._id), "month")).rows; expect(row).toMatchObject({ name: "Asha", points: 25, questions: 10, attendance: 10, community: 5, time: 0, practice: 1, exams: 1, average: 80 });
  expect(p.points).toMatchObject({ total: row!.points, solved: row!.solved, branches: row!.branches });
});
test("nothing a student did is left out: ended classes, the syllabus, designs, data tasks, practice exams and removed exams", async () => {
  const [kavita, ravi] = await Promise.all([make("teacher", "Kavita"), make("student", "Ravi")]), at = (days: number) => new Date(Date.now() - days * 86_400_000), key = (days: number) => dayKey(at(days));
  await User.collection.updateOne({ _id: new Types.ObjectId(ravi.id) }, { $set: { createdAt: at(90) } });
  const evaluated = { score: 70, maxScore: 100, percentage: 70, grade: "B", summary: "", partScores: [], strengths: [], improvements: [] };
  const batch = async (over: object) => (await Batch.create({ name: "B", code: String(new Types.ObjectId()).slice(-8), teacherId: kavita.id, students: [ravi.id], ...over } as object)) as unknown as { _id: Types.ObjectId };
  const old = await batch({ archivedAt: at(1) }), now = await batch({ studentProgress: [{ studentId: ravi.id, assignmentSubmissions: [{ assignmentCode: "A1", status: "graded", evaluation: evaluated, submittedAt: at(2) }, { assignmentCode: "A2", status: "pending", submittedAt: at(1) }] }] });
  const w = (await Classwork.create({ batch: old._id, createdBy: kavita.id, type: "assignment", title: "Old work", points: 10, status: "published", dueAt: at(3) } as object)) as unknown as { _id: Types.ObjectId };
  await Submission.create({ classwork: w._id, batch: old._id, student: ravi.id, status: "returned", grade: 9, turnedInAt: at(4), returnedAt: at(3) } as object);
  await Register.create({ _id: `${old._id}:${key(5)}`, held: true, marks: [{ student: ravi.id, mark: "present" }], by: kavita.id } as object);
  await Design.create({ _id: `${ravi.id}:card`, user: ravi.id, task: "card", solvedAt: at(2), at: at(2) } as object); await DataLab.create({ _id: `${ravi.id}:sum`, user: ravi.id, track: "sql", task: "sum", solvedAt: at(2), at: at(2) } as object);
  const exam = async (over: object) => (await Exam.create({ title: "E", subject: "Python", class: "x", teacherId: kavita.id, batches: [now._id], status: "published", startDate: at(9), totalMarks: 10, duration: 10, ...over } as object)) as unknown as { _id: Types.ObjectId };
  const [level, gone] = await Promise.all([exam({ selfPractice: true, examType: "open", batches: [], level: 1 }), exam({})]);
  const sat = (examId: Types.ObjectId, percentage: number) => Attempt.create({ studentId: ravi.id, examId, answers: [], score: percentage / 10, totalMarks: 10, percentage, status: "submitted", startedAt: at(2), submittedAt: at(2) } as object);
  await sat(level._id, 10); await sat(gone._id, 60); await Exam.deleteOne({ _id: gone._id }); await Attempt.updateOne({ examId: level._id }, { correctCount: 7 });
  const p = await performanceOf(ravi), of = (k: string) => p.parts.find((x) => x.key === k)!;
  expect(of("attendance").value).toBe(100);
  // 9 of 10, and 70% from the syllabus. The one still being marked isn't judged.
  expect(of("homework")).toMatchObject({ value: 80, detail: "3 of 3 turned in, 1 being marked" });
  // A design and a data task that were taken off the site since, as easy ones, and seven right answers.
  expect(of("practice")).toMatchObject({ value: Math.round((34 / 300) * 100), detail: "9 solved in 30 days" });
  expect(Object.fromEntries(p.totals.map((t) => [t.name, t.value]))).toMatchObject({ "Exams finished": "1", "Practice exams": "1", "Assignments turned in": "3", "Questions solved": "9", "Days in class": "1" });
  // The board says exactly what the report says, and keeps the average of an exam that is gone.
  const row = (await leaderboard(kavita, undefined, "all")).rows.find((r) => r.id === ravi.id)!; expect(row).toMatchObject({ points: 44, questions: 34, attendance: 10, solved: 9, exams: 1, average: 60 });
  expect({ total: row.points, branches: row.branches }).toEqual({ total: p.points.total, branches: p.points.branches });
});
test("work that was due before someone came to a class isn't held against them", async () => {
  const [kavita, zoya] = await Promise.all([make("teacher", "Kavita"), make("student", "Zoya")]), at = (days: number) => new Date(Date.now() - days * 86_400_000);
  // An account that is older than the class.
  const id = new Types.ObjectId(Math.floor(+at(100) / 1000).toString(16).padStart(8, "0") + String(new Types.ObjectId()).slice(8)); await User.collection.insertOne({ _id: id, name: "Zoya", email: `${id}@example.com`, role: "student" } as never);
  const me2 = { ...zoya, id: String(id) }, c = (await Batch.create({ name: "C", code: String(new Types.ObjectId()).slice(-8), teacherId: kavita.id, students: [id] } as object)) as unknown as { _id: Types.ObjectId };
  await Classwork.create([{ batch: c._id, createdBy: kavita.id, type: "assignment", title: "Before", status: "published", dueAt: at(20) }, { batch: c._id, createdBy: kavita.id, type: "assignment", title: "After", status: "published", dueAt: at(2) }] as object[]);
  await Register.create({ _id: `${c._id}:${dayKey(at(10))}`, held: true, marks: [{ student: id, mark: "present" }], by: kavita.id } as object);
  expect((await performanceOf(me2)).parts.find((x) => x.key === "homework")).toMatchObject({ value: 0, detail: "0 of 1 turned in" });
});
test("every kind of practice reaches the board, each question once, and the days decide what a week holds", async () => {
  const [kavita, admin, mira] = await Promise.all([make("teacher", "Kavita"), make("admin", "Boss"), make("student", "Mira")]), at = (days: number) => new Date(Date.now() - days * 86_400_000), key = (days: number) => dayKey(at(days)), id = mira.id;
  await Batch.create({ name: "D", code: String(new Types.ObjectId()).slice(-8), teacherId: kavita.id, students: [id], archivedAt: at(1) } as object);
  await Solve.create([{ _id: `${id}:1-leap-year:python`, user: id, problem: "1-leap-year", lang: "python", solvedAt: at(20), at: at(20) }, { _id: `${id}:1-leap-year:java`, user: id, problem: "1-leap-year", lang: "java", solvedAt: at(1), at: at(1) }] as object[]);
  await DataLab.create([{ _id: `${id}:q-distinct`, user: id, track: "sql", task: "q-distinct", solvedAt: at(2), at: at(2) }, { _id: `${id}:pd-head`, user: id, track: "python", task: "pd-head", solvedAt: null, at: at(2) }] as object[]);
  await Journey.create([{ _id: `${id}:dsa`, done: { stack: 1 }, days: { stack: at(15) }, at: at(1) }, { _id: `${id}:networking`, done: { "level-1": 0.9, wires: 0.7, switches: 0.4 }, at: at(3) }] as object[]);
  await LabDay.create([{ _id: `${id}:${key(2)}`, seconds: 5400 }, { _id: `${id}:${key(12)}`, seconds: 5 * 3600 }] as object[]);
  // A class that has ended, and a student who is in no other. The teacher's board is about running classes, but the student and the office still see them.
  const all = (await leaderboard(mira, undefined, "all")).rows[0]!, week = (await leaderboard(mira, undefined, "week")).rows[0]!;
  expect(Object.fromEntries(all.branches.map((b) => [b.key, [b.n, b.points]]))).toEqual({ code: [1, 10], sql: [1, 15], dsa: [1, 10], course: [2, 30] });
  expect(all).toMatchObject({ rank: 1, questions: 65, time: 35, points: 100 }); expect(week).toMatchObject({ questions: 45, time: 15, solved: 3 });
  expect((await leaderboard(kavita, undefined, "all")).rows).toEqual([]); expect((await leaderboard(admin, undefined, "all")).rows.find((r) => r.id === id)!.points).toBe(100);
  expect((await performanceOf(mira)).points).toMatchObject({ total: 100, solved: 5 });
});
