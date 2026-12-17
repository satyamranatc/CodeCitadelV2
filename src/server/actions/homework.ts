"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId } from "@/lib/action";
import { Classwork, Submission } from "@/lib/models";
import type { ClassworkDoc, SubmissionDoc } from "@/lib/types";
import { classForAction } from "../classes";
import { catalogue, progressOf } from "../homework";
import { push } from "../push";

/** Asked for only when a teacher opens the picker, so no other page carries the list. */
export async function practiceCatalogue() {
  return run(["teacher", "admin"], z.undefined(), undefined, async () => ({ data: catalogue() }));
}
/** After the due date: everyone without marks gets them for the questions they solved. */
export async function markBySolved(input: unknown) {
  return run(["teacher", "admin"], z.object({ id: zId, classworkId: zId }), input, async ({ id, classworkId }, user) => {
    const { batch } = await classForAction(id, user, true), work = await Classwork.findOne({ _id: classworkId, batch: id, status: "published" }).lean<ClassworkDoc>();
    if (!work?.practice?.length || work.points === null) throw new UserError("This homework has no points to give.");
    if (!work.dueAt || +new Date(work.dueAt) > Date.now()) throw new UserError("Wait for the due date, so that everyone gets their full time.");
    const marked = new Set((await Submission.find({ classwork: classworkId, status: { $ne: "draft" } }).select("student").lean<SubmissionDoc[]>()).map((s) => String(s.student)));
    const left = batch.students.map(String).filter((s) => !marked.has(s)), p = await progressOf(work, left), now = new Date();
    if (!left.length) throw new UserError("Everyone already has marks.");
    await Promise.all(left.map((student) => { const s = p.of(student); return Submission.updateOne({ classwork: classworkId, student }, { $set: { status: "returned", auto: false, grade: s.marks, late: s.late, returnedAt: now }, $setOnInsert: { batch: id } }, { upsert: true }); }));
    push(left, { title: "Your homework was marked", body: work.title, href: `/classes/${id}/classwork/${classworkId}`, channel: "reminders", tag: `work:${classworkId}` });
    revalidatePath(`/classes/${id}`, "layout");
    return { message: `${left.length} ${left.length === 1 ? "student" : "students"} marked` };
  });
}
