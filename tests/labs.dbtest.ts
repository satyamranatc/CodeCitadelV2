import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { dayKey } from "@/lib/format";
import { Attempt, Batch, ClassPlan, Exam, Lab, LabDay, Post, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { deleteLab, saveLab } from "@/server/actions/labs";
import { addTime, labDays, labFor, labStudents, labTask, labTasks, labWork } from "@/server/labs";

let me: ReadyUser;
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => ({ AuthError: class extends Error {}, requirePageUser: async () => me, requireUser: async () => me }));
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });
const id = () => String(new Types.ObjectId()), code = (id: string, content = "print(1)") => ({ id, title: "Loops", lang: "python", task: "", files: [{ name: "main.py", content }] });

const share = (u: ReadyUser) => Post.create({ author: u.id, text: "Today I learnt how loops work" } as object);

test("programs belong to one person", async () => {
  const [asha, ravi] = await Promise.all([make("student", "Asha"), make("student", "Ravi")]), a = id();
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 8 * 86_400_000 }); // the free week is over
  me = asha; expect(await saveLab(code(a))).toMatchObject({ ok: false, message: expect.stringContaining("community") }); vi.useRealTimers();
  await Promise.all([share(asha), share(ravi)]);
  me = asha; expect((await saveLab(code(a))).ok).toBe(true); expect((await saveLab(code(a, "print(2)"))).ok).toBe(true);
  expect(await Lab.countDocuments()).toBe(1);
  expect((await labFor(asha, a))!.files).toEqual([{ name: "main.py", content: "print(2)" }]);
  expect(await labFor(ravi, a)).toBeNull(); expect(await labFor(ravi, `${asha.id}:${a}`)).toBeNull();
  me = ravi; await deleteLab({ id: a }); expect(await labWork(ravi)).toEqual([]); expect(await labWork(asha)).toHaveLength(1);
  expect((await saveLab({ ...code(id()), lang: "cobol" })).ok).toBe(false);
  expect((await saveLab(code(id(), "x".repeat(200_001)))).ok).toBe(false);
  me = asha; await deleteLab({ id: a }); expect(await labWork(asha)).toEqual([]);
});

test("only time that really passed is counted", async () => {
  const asha = await make("student", "Asha"), a = id(), t = { lang: "python", seconds: 30, runs: 2, ok: 1, lines: 4, id: a };
  me = asha; await share(asha); await saveLab(code(a));
  expect((await addTime(asha, t)).today).toBe(30);
  // A second report straight away, from another tab or a made-up request, adds next to nothing.
  expect((await addTime(asha, { ...t, seconds: 3600, lines: 2000 })).today).toBeLessThan(36);
  await LabDay.updateOne({ _id: `${asha.id}:${dayKey(new Date())}` }, { $set: { at: new Date(Date.now() - 60_000) } });
  const { today } = await addTime(asha, { ...t, lang: "java" }); expect(today).toBeGreaterThanOrEqual(60); expect(today).toBeLessThan(67);
  const [d] = await labDays(asha.id); expect(d!.runs).toBe(6); expect(d!.lines).toBeLessThan(15); expect(d!.langs.java).toBe(30); expect(d!.langs.python! + 30).toBe(today);
  expect((await labWork(asha))[0]).toMatchObject({ seconds: today, runs: 6 });
});

test("teachers see their own students' practice, and class tasks open only for members", async () => {
  const [teacher, other, asha, ravi] = await Promise.all([make("teacher", "Kavita"), make("teacher", "Other"), make("student", "Asha"), make("student", "Ravi")]);
  const batch = (await Batch.create({ name: "Py", code: "ABC123", teacherId: teacher.id, students: [asha.id] } as object)) as unknown as { _id: Types.ObjectId };
  const day = (title: string, state: string, order: number) => ({ order, title, practice: `Do ${title}`, state, startedAt: state === "todo" ? null : new Date() });
  await ClassPlan.create({ _id: batch._id, key: "python", name: "Python", days: [day("one", "done", 1), day("two", "now", 2), day("three", "todo", 3)] } as object);
  await addTime(asha, { lang: "python", seconds: 80, runs: 1, ok: 1, lines: 3 }); await addTime(ravi, { lang: "python", seconds: 80, runs: 1, ok: 1, lines: 3 });
  expect(await labStudents(teacher)).toMatchObject([{ name: "Asha", seconds: 80, days: 1, lang: "python", last: dayKey(new Date()) }]);
  expect(await labStudents(other)).toEqual([]);
  const tasks = await labTasks(asha); expect(tasks.map((t) => t.title)).toEqual(["two", "one"]); expect(await labTasks(ravi)).toEqual([]);
  expect(await labTask(asha, String(batch._id), tasks[0]!.day)).toEqual({ title: "two", text: "Do two", lang: "python" }); expect(await labTask(ravi, String(batch._id), tasks[0]!.day)).toBeNull();
});

test("nothing can be saved while an exam is running", async () => {
  const asha = await make("student", "Asha"), exam = (await Exam.create({ title: "T", teacherId: asha.id, class: "x", subject: "x", duration: 30, status: "published", startDate: new Date(), endDate: new Date(Date.now() + 3600_000) } as object)) as unknown as { _id: Types.ObjectId };
  await Attempt.create({ examId: exam._id, studentId: asha.id, status: "in-progress", startedAt: new Date() } as object);
  me = asha; expect(await saveLab(code(id()))).toMatchObject({ ok: false, message: expect.stringContaining("exam") });
});
