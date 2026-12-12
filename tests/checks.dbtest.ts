import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { testsKey } from "@/lib/checks";
import { Batch, Classwork, Submission, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { checkWork, recheckWork } from "@/server/actions/checks";
import { returnWork, saveClasswork } from "@/server/actions/classes";
import { labProblem } from "@/server/labs";

let me: ReadyUser;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requirePageUser: async () => me, getUser: async () => me, requireUser: async () => me };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role) => { const u = (await User.create({ name: role, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name: role, role } as ReadyUser; };
const idOf = (d: unknown) => String((d as { _id: Types.ObjectId })._id);
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });


const tests = [{ input: "1\n2", output: "3", hidden: false }, { input: "40\n2", output: "42", hidden: true }], key = testsKey(tests);
const out = (...o: string[]) => o.map((x) => ({ out: x, err: "", ended: "ok" as const }));

test("a coding problem marks itself, and a teacher's own marks stand", async () => {
  const [teacher, asha, outsider] = await Promise.all([make("teacher"), make("student"), make("student")]);
  const c = idOf(await Batch.create({ name: "A", code: "CHECK1", teacherId: teacher.id, students: [asha.id] } as object));
  const base = { id: c, type: "assignment", title: "Add", points: 10, status: "published", allowLate: false, dueAt: "" };
  me = teacher;
  expect(await saveClasswork({ ...base, code: { lang: "python", starter: "", solution: "print(42)", tests: [] } })).toMatchObject({ ok: false });
  const made = await saveClasswork({ ...base, code: { lang: "python", starter: "", solution: "SOLUTION", tests } }), w = made.ok ? made.data!.id! : "";
  const hand = (results: object[], more = {}) => checkWork({ id: c, classworkId: w, code: "print(3)", key, results, turnIn: true, ...more }), mine = () => Submission.findOne({ classwork: w, student: asha.id }).lean();

  me = outsider; expect(await labProblem(outsider, w)).toBeNull(); expect(await hand(out("3", "42"))).toMatchObject({ ok: false });
  me = asha; const seen = JSON.stringify(await labProblem(asha, w)); expect(seen).not.toContain("SOLUTION"); expect(seen).not.toContain('"42"');
  expect(await hand(out("3", "0"), { turnIn: false })).toMatchObject({ ok: true, data: { passed: 1, marks: 5 } }); expect(await mine()).toBeNull();
  const half = await hand(out("3", "0")); expect(half).toMatchObject({ ok: true, data: { passed: 1, total: 2 } }); expect(JSON.stringify(half)).not.toContain("42");
  expect(await mine()).toMatchObject({ status: "returned", grade: 5, late: false });
  expect(await hand(out("3", "42"))).toMatchObject({ ok: true }); expect(await mine()).toMatchObject({ grade: 10 });
  expect(await hand(out("3"))).toMatchObject({ ok: false }); expect(await hand(out("3", "42"), { key: "old" })).toMatchObject({ ok: false });
  expect(await recheckWork({ id: c, classworkId: w, studentId: asha.id, key, results: out("3", "42") })).toBeDefined();

  me = teacher; await returnWork({ id: c, classworkId: w, studentId: asha.id, grade: 2, feedback: "Copied" });
  await recheckWork({ id: c, classworkId: w, studentId: asha.id, key, results: out("3", "42") }); expect(await mine()).toMatchObject({ grade: 2, status: "returned" });
  me = asha; await hand(out("3", "42")); expect(await mine()).toMatchObject({ grade: 2, status: "turned_in" });

  // The phone app edits classwork without knowing about the problem. It must survive that.
  me = teacher; await saveClasswork({ ...base, classworkId: w, title: "Add two" }); expect((await Classwork.findById(w).lean())!.code!.tests).toHaveLength(2);
  await Classwork.updateOne({ _id: w }, { dueAt: new Date(Date.now() - 1000) }); me = asha; expect(await hand(out("3", "42"))).toMatchObject({ ok: false });
});
