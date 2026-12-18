import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import type { PlanView } from "@/lib/app-api";
import { Batch, ClassPlan, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { ExamDoc, Role } from "@/lib/types";
import { createClass } from "@/server/actions/classes";
import { answerDay, markDay, moveDay, removeDay, removePlan, saveDay, startPlan } from "@/server/actions/plan";
import { teacherFor } from "@/server/feedback";
import { planView } from "@/server/plan";

let me: ReadyUser;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requireUser: async (...r: Role[]) => { if (r.length && !r.includes(me.role)) throw new AuthError("no"); return me; } };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role, name: string) => { const u = (await User.create({ name, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name, role } as ReadyUser; };
const ok = <T,>(r: { ok: boolean; data?: T }) => { expect(r).toMatchObject({ ok: true }); return r.data!; };
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("a syllabus is added later, taught live, answered by students and edited by the admin only", async () => {
  const [admin, teacher, other, asha, ravi] = await Promise.all([make("admin", "Office"), make("teacher", "Kavita"), make("teacher", "Other"), make("student", "Asha"), make("student", "Ravi")]);
  me = admin;
  const { id } = ok(await createClass({ name: "Py", teacherId: teacher.id }));
  await Batch.updateOne({ _id: id }, { students: [asha.id, ravi.id] });
  me = other; expect((await startPlan({ id, key: "python" })).ok).toBe(false);
  me = asha; expect((await startPlan({ id, key: "python" })).ok).toBe(false);
  me = teacher; expect((await startPlan({ id, key: "python" })).ok).toBe(false); // only the admin writes it
  me = admin;
  let v = ok(await startPlan({ id, key: "python" })) as PlanView;
  expect(v.days.length).toBeGreaterThan(50);
  expect((await startPlan({ id, key: "java" })).ok).toBe(false);
  const [a, b, c] = v.days.map((d) => d.id) as [string, string, string];
  me = asha; expect((await answerDay({ id, day: a, mark: "clear" })).ok).toBe(false); // not taught yet
  me = teacher; ok(await markDay({ id, day: a, state: "now" })); v = ok(await markDay({ id, day: b, state: "now" })) as PlanView;
  expect(v.days.slice(0, 3).map((d) => d.state)).toEqual(["done", "now", "todo"]);
  me = asha; ok(await answerDay({ id, day: a, mark: "clear" })); const mine = ok(await answerDay({ id, day: a, mark: "stuck" })) as PlanView;
  expect(mine.days[0]).toMatchObject({ mark: "stuck", stuck: [], clear: 0 }); expect(mine.students).toEqual([]);
  me = ravi; expect(JSON.stringify(ok(await answerDay({ id, day: b, mark: "clear" })))).not.toContain("Asha");
  me = teacher; expect((await planView(id, [], admin, true))!.canEdit).toBe(true); expect((await planView(id, [], teacher, true))!.canEdit).toBe(false);
  for (const r of [moveDay({ id, day: a, by: 1 }), saveDay({ id, after: a, title: "Extra" }), removeDay({ id, day: a }), removePlan({ id })]) expect((await r).ok).toBe(false);
  me = admin; v = ok(await moveDay({ id, day: a, by: 1 })) as PlanView;
  expect(v.days.slice(0, 2).map((d) => d.id)).toEqual([b, a]); expect(v.days[1]!.stuck).toEqual(["Asha"]);
  v = ok(await saveDay({ id, after: a, title: "Extra practice", points: ["One", ""] })) as PlanView;
  expect(v.days[2]).toMatchObject({ title: "Extra practice", points: ["One"] }); expect(v.days[3]!.id).toBe(c);
  v = ok(await removeDay({ id, day: v.days[2]!.id })) as PlanView; expect(v.days[2]!.id).toBe(c);
  await ClassPlan.updateOne({ _id: id, "days._id": b }, { $set: { "days.$.startedAt": new Date(Date.now() - 5 * 3600_000) } });
  expect((await planView(id, [], teacher, true))!.days[0]!.state).toBe("done"); // nobody pressed finish
});

test("a class can start with a syllabus, and feedback names the right teacher", async () => {
  const [admin, kavita, maker, asha, alone] = await Promise.all([make("admin", "Office"), make("teacher", "Kavita"), make("teacher", "Maker"), make("student", "Asha"), make("student", "Alone")]);
  me = admin;
  const { id } = ok(await createClass({ name: "Web", teacherId: kavita.id, subjectId: "plan:web" }));
  expect((await planView(id, [], kavita, true))!.name).toBe("Web development");
  await Batch.updateOne({ _id: id }, { students: [asha.id] });
  const exam = { teacherId: new Types.ObjectId(maker.id), batches: [], subject: "x" } as unknown as ExamDoc;
  expect(await teacherFor(exam, asha.id)).toBe("Kavita");
  expect(await teacherFor(exam, alone.id)).toBe("Maker");
});
