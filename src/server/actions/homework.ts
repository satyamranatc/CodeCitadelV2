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
/** Marks for the questions they solved. Before the due date only for those who finished, after it for everyone without marks. */
export async function markBySolved(input: unknown) {
  return run(["teacher", "admin"], z.object({ id: zId, classworkId: zId }), input, async ({ id, classworkId }, user) => {
    const { batch } = await classForAction(id, user, true), work = await Classwork.findOne({ _id: classworkId, batch: id, status: "published" }).lean<ClassworkDoc>();
    if (!work?.practice?.length || work.points === null) throw new UserError("This homework has no points to give.");
    const over = Boolean(work.dueAt && +new Date(work.dueAt) <= Date.now()), state = new Map((await Submission.find({ classwork: classworkId }).select("student status").lean<SubmissionDoc[]>()).map((s) => [String(s.student), s.status]));
    const left = batch.students.map(String).filter((s) => state.get(s) === "turned_in" || (over && state.get(s) !== "returned")), p = await progressOf(work, left), now = new Date();
    if (!left.length) throw new UserError(over ? "Everyone already has marks." : "Nobody is waiting for marks. Wait for the due date to mark the others, so that everyone gets their full time.");
    await Promise.all(left.map((student) => { const s = p.of(student); return Submission.updateOne({ classwork: classworkId, student }, { $set: { status: "returned", auto: false, grade: s.marks, late: s.late, returnedAt: now }, $setOnInsert: { batch: id } }, { upsert: true }); }));
    push(left, { title: "Your homework was marked", body: work.title, href: `/classes/${id}/classwork/${classworkId}`, channel: "reminders", tag: `work:${classworkId}` });
    revalidatePath(`/classes/${id}`, "layout");
    return { message: `${left.length} ${left.length === 1 ? "student" : "students"} marked` };
  });
}
