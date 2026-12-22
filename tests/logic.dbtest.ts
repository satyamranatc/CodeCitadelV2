import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { dayKey } from "@/lib/format";
import { Attempt, Batch, Exam, Post, Register, Solve, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { testsKey } from "@/lib/checks";
import { judge, saveSolve } from "@/server/actions/logic";
import { leaderboard } from "@/server/leaderboard";
import { logicStudents, logicSummary, openProblem, problemOf, workbook } from "@/server/logic";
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
  expect([of("exams"), of("attendance"), of("practice"), of("study"), of("homework"), of("interviews")]).toEqual([80, 100, 3, 5, null, null]); expect(p.streak).toBe(1);
  const d = p.days.find((x) => x.day === today)!; expect(d).toMatchObject({ came: true, solved: 1, exams: 1, posts: 1 }); expect(d.read).toBeGreaterThanOrEqual(45); expect(d.read).toBeLessThan(51);
  expect(await logicStudents(kavita)).toMatchObject([{ name: "Asha", solved: 1 }]); expect(await logicStudents(other)).toEqual([]);
  expect((await leaderboard(kavita, String(c._id), true)).rows).toMatchObject([{ name: "Asha", points: 9, practice: 1 }]);
});
