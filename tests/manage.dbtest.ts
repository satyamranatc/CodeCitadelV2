import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { dayKey } from "@/lib/format";
import { Attempt, Batch, Classwork, Exam, LabDay, Question, ReadDay, Solve, Submission, User } from "@/lib/models";
import { canAny, type Permission } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { testFromOld } from "@/server/actions/exams";
import { logicStages } from "@/server/logic";
import { manage, manageLabs, type Area } from "@/server/manage";

let me: ReadyUser;
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requirePageUser: async () => me, getUser: async () => me, requirePermission: async (...perms: Permission[]) => { if (!canAny(me, perms)) throw new AuthError("Not allowed."); return me; }, requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role, name: string) => ({ id: String(((await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId })._id), name, role }) as ReadyUser;
let teacher: ReadyUser, other: ReadyUser, admin: ReadyUser, asha: ReadyUser, ravi: ReadyUser;
beforeAll(async () => {
  await mongoose.connect(uri); await mongoose.connection.dropDatabase();
  [teacher, other, admin, asha, ravi] = [await make("teacher", "T"), await make("teacher", "O"), await make("admin", "A"), await make("student", "Asha"), await make("student", "Ravi")];
  await Batch.create({ name: "Evening", code: "AAAAAA", teacherId: teacher.id, students: [asha.id, ravi.id] } as object);
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a teacher sees only their own students, and the admin sees everyone", async () => {
  const first = logicStages()[0]!.items.map((x) => x.id);
  await Solve.create([{ _id: "s1", user: asha.id, problem: first[0], solvedAt: new Date(), at: new Date() }, { _id: "s2", user: asha.id, problem: first[1], at: new Date() }] as object[]);
  const m = await manage(teacher, "practice");
  expect(m.rows.map((r) => [r.name, r.done, r.began])).toEqual([["Asha", 1, true], ["Ravi", 0, false]]);
  expect(m).toMatchObject({ began: 1, week: 1 }); expect(m.units[0]).toMatchObject({ inside: 1, finished: 0 });
  expect((await manage(other, "practice")).rows).toHaveLength(0); expect((await manage(admin, "practice")).rows).toHaveLength(2);
  const step = await manage(teacher, "practice", "", 0);
  expect(step.items!.slice(0, 3).map((x) => [x.done, x.stuck])).toEqual([[1, 0], [0, 1], [0, 0]]); expect(step.rows.map((r) => [r.done, r.stuck.length])).toEqual([[1, 1], [0, 0]]);
  expect((await manage(teacher, "practice", "", 1)).began).toBe(0);
  for (const area of ["design", "javascript", "react", "data", "paths", "speaking", "notes"] as Area[]) { const x = await manage(teacher, area); expect(x.rows).toHaveLength(2); expect(x.total).toBeGreaterThan(0); expect(x.units.every((u) => u.items > 0)).toBe(true); }
});

test("reading and coding reports count only the teacher's students", async () => {
  const day = dayKey(new Date());
  await ReadDay.create([{ _id: `${asha.id}:${day}`, seconds: 70, pages: { "sql/group-by": 60, "sql/first-queries": 5 }, at: new Date() }, { _id: `${asha.id}:2026-01-02`, seconds: 28, pages: { "sql/first-queries": 28 }, at: new Date("2026-01-02") }] as object[]);
  await LabDay.create({ _id: `${ravi.id}:${day}`, seconds: 300, runs: 4, ok: 3, lines: 20, langs: { python: 300 }, at: new Date() } as object);
  const work = (await Classwork.create({ batch: (await Batch.findOne().lean())!._id, author: teacher.id, createdBy: teacher.id, type: "assignment", status: "published", title: "Sum", code: { lang: "python", starter: "", tests: [{ input: "1", output: "1" }] } } as object)) as unknown as { _id: Types.ObjectId };
  await Submission.create({ classwork: work._id, batch: (await Batch.findOne().lean())!._id, student: ravi.id, status: "turned_in", check: { passed: 1, total: 1 } } as object);
  expect((await manage(teacher, "notes")).rows[0]).toMatchObject({ name: "Asha", done: 2, where: "SQL" });
  const labs = await manageLabs(teacher);
  expect(labs.rows.find((r) => r.name === "Ravi")).toMatchObject({ seconds: 300, runs: 4, lang: "python" }); expect(labs.langs).toEqual([{ key: "python", seconds: 300, people: 1 }]); expect(labs.work).toMatchObject([{ title: "Sum", in: 1, of: 2, right: 1 }]);
  expect(await manageLabs(other)).toMatchObject({ rows: [], work: [] });
});

test("a new test is made from old ones, without repeats and only from the teacher's own", async () => {
  const exam = async (u: ReadyUser, title: string, asked: string[]) => {
    const e = String(((await Exam.create({ title, subject: "Python", class: "Evening", teacherId: u.id, status: "published", startDate: new Date(), duration: 30, totalMarks: asked.length * 2, passingMarks: asked.length } as object)) as unknown as { _id: Types.ObjectId })._id);
    await Question.insertMany(asked.map((question) => ({ examId: e, question, questionType: "text", options: [{ id: "a", text: question.slice(-9) }, { id: "b", text: "no" }], correctAnswer: "a", marks: 2 }))); return e;
  };
  const one = await exam(teacher, "One", ["What does len return?", "What is a tuple?"]), two = await exam(teacher, "Two", ["What does len return?", "What is a dictionary?"]), theirs = await exam(other, "Theirs", ["What is a class?"]);
  const ask = { from: [one, two], count: 20, kind: "all", order: "mix", title: "Revision" };
  me = teacher; const r = await testFromOld(ask); expect(r.ok, JSON.stringify(r)).toBe(true);
  const id = (r as { data: { id: string } }).data.id, made = await Exam.findById(id).lean();
  expect(made).toMatchObject({ title: "Revision", status: "draft", totalMarks: 6, passingMarks: 3 }); expect(await Question.countDocuments({ examId: id })).toBe(3);
  expect((await testFromOld({ ...ask, from: [theirs] })).ok).toBe(false);
  expect((await testFromOld({ ...ask, into: id })).ok).toBe(false);
  me = asha; expect((await testFromOld(ask)).ok).toBe(false);
  // the one most got wrong comes first
  const qs = await Question.find({ examId: one }).lean(), hard = qs.find((x) => x.question.includes("tuple"))!;
  await Attempt.create({ examId: one, studentId: asha.id, status: "submitted", startedAt: new Date(), answers: qs.map((x) => ({ questionId: x._id, isCorrect: x !== hard })) } as object);
  me = teacher; const h = await testFromOld({ ...ask, count: 1, order: "hard", title: "Hard" }); expect(h.ok, JSON.stringify(h)).toBe(true);
  expect((await Question.findOne({ examId: (h as { data: { id: string } }).data.id }).lean())!.question).toBe("What is a tuple?");
});
