"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId } from "@/lib/action";
import { forStudent, gradeRows, marksFor, testsKey } from "@/lib/checks";
import { Classwork, Submission } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import type { ClassworkDoc, SubmissionDoc } from "@/lib/types";
import { classForAction } from "../classes";
import { inExam } from "../community";

const results = z.array(z.object({ out: z.string().max(8000), err: z.string().max(4000), ended: z.enum(["ok", "failed", "slow"]) })).max(12);
async function problem(classId: string, workId: string, key: string, count: number) {
  const work = await Classwork.findOne({ _id: workId, batch: classId, type: "assignment" }).lean<ClassworkDoc>();
  if (!work?.code) throw new UserError("This problem is no longer available.");
  if (testsKey(work.code.tests) !== key || work.code.tests.length !== count) throw new UserError("Your teacher has just changed the tests. Refresh the page, then check again.");
  return { ...work, code: work.code };
}
const sum = (work: { points: number | null; code: { tests: unknown[] } }, rows: ReturnType<typeof gradeRows>) => {
  const passed = rows.filter((r) => r.pass).length, total = rows.length;
  return { rows, passed, total, marks: work.points === null ? null : marksFor(passed, total, work.points), at: new Date() };
};

/**
 * The student's browser runs the code, and the expected outputs stay here, so it can't simply say "all correct".
 * A teacher can run any answer again from their own screen, which settles any doubt.
 */
export async function checkWork(input: unknown) {
  return run(["student"], z.object({ id: zId, classworkId: zId, code: z.string().max(50_000), key: z.string().max(20), results, turnIn: z.boolean() }), input, async (d, user) => {
    await rateLimit("check", user.id, 120, 600);
    await classForAction(d.id, user);
    if (await inExam(user)) throw new UserError("Labs is closed to you until your exam ends.");
    const work = await problem(d.id, d.classworkId, d.key, d.results.length);
    if (work.status !== "published") throw new UserError("This problem is no longer available.");
    const check = sum(work, gradeRows(work.code.tests, d.results)), shown = { rows: forStudent(check.rows), passed: check.passed, total: check.total, marks: check.marks };
    if (!d.turnIn) return { data: shown };
    const now = new Date(), late = Boolean(work.dueAt && now > new Date(work.dueAt));
    if (late && !work.allowLate) throw new UserError("The due date has passed and late work isn't accepted.");
    const who = { classwork: d.classworkId, student: user.id }, before = await Submission.findOne(who).lean<SubmissionDoc>();
    // Marks a teacher chose themselves are theirs to change, so new work waits for them.
    const byHand = before?.status === "returned" && before.grade !== (before.check?.marks ?? null);
    await Submission.updateOne(who, {
      $set: { text: d.code, check, late, turnedInAt: now, ...(byHand ? { status: "turned_in" } : { status: "returned", grade: check.marks, returnedAt: now }) }, $setOnInsert: { batch: d.id },
    }, { upsert: true });
    revalidatePath(`/classes/${d.id}`, "layout");
    return { message: byHand ? "Turned in. Your teacher will look at it again." : "Turned in and marked", data: shown };
  });
}
/** For teachers: the same answer, run again on their own screen. Marks they gave by hand stay. */
export async function recheckWork(input: unknown) {
  return run(["teacher", "admin"], z.object({ id: zId, classworkId: zId, studentId: zId, key: z.string().max(20), results }), input, async (d, user) => {
    await classForAction(d.id, user, true);
    const work = await problem(d.id, d.classworkId, d.key, d.results.length), who = { classwork: d.classworkId, student: d.studentId }, before = await Submission.findOne(who).lean<SubmissionDoc>();
    if (!before || before.status === "draft") throw new UserError("This student hasn't turned anything in yet.");
    const check = sum(work, gradeRows(work.code.tests, d.results)), byHand = before.status === "returned" && before.grade !== (before.check?.marks ?? null);
    await Submission.updateOne(who, { $set: { check, ...(byHand ? {} : { status: "returned", grade: check.marks, returnedAt: new Date() }) } });
    revalidatePath(`/classes/${d.id}`, "layout");
    return { data: { passed: check.passed, total: check.total } };
  });
}
