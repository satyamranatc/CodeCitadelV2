"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional, zText } from "@/lib/action";
import { aiConfigured, evaluateAssignment } from "@/lib/ai";
import { Batch, Subject } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { classForAction, subjectOf } from "../classes";

const LIST = { step: "completedSteps", lecture: "completedLectures", task: "completedAssignmentTasks" } as const;

async function ensureProgress(batchId: string, studentId: string) {
  await Batch.updateOne({ _id: batchId, "studentProgress.studentId": { $ne: studentId } }, { $push: { studentProgress: { studentId, lastUpdated: new Date() } } });
}

/** Uses the same progress records as the original site, so ticks carry over both ways. */
export async function setProgress(input: unknown) {
  const schema = z.object({ id: zId, kind: z.enum(["step", "lecture", "task"]), item: zText(400), done: z.boolean() });
  return run(["student"], schema, input, async ({ id, kind, item, done }, user) => {
    const { batch } = await classForAction(id, user);
    await rateLimit("progress", user.id, 300, 600);
    // Progress is stored inside the class itself, so only things that exist may be ticked: free text could fill it up.
    if (done && kind === "lecture" && !batch.lectures.some((l) => String(l._id) === item)) throw new UserError("That lecture was removed.");
    if (kind === "lecture") zId.parse(item);
    if (done && kind !== "lecture") {
      const subject = await subjectOf(batch), [code, part, task] = item.split("::");
      const known = kind === "step" ? subject?.modules.some((m) => m.roadmapSteps.includes(item))
        : subject?.assignments.find((a) => a.code === code)?.parts[Number(part)]?.tasks[Number(task)] !== undefined && item === `${code}::${Number(part)}::${Number(task)}`;
      if (!known) throw new UserError("That's no longer in the syllabus. Reload the page.");
    }
    await ensureProgress(id, user.id);
    const field = `studentProgress.$.${LIST[kind]}`;
    await Batch.updateOne({ _id: id, "studentProgress.studentId": user.id }, { ...(done ? { $addToSet: { [field]: item } } : { $pull: { [field]: item } }), $set: { "studentProgress.$.lastUpdated": new Date() } });
    revalidatePath(`/classes/${id}`, "layout");
  });
}

export async function submitSyllabusAssignment(input: unknown) {
  const schema = z.object({ id: zId, code: zText(60), answerText: z.string().max(50_000).default(""), link: z.union([z.literal(""), z.string().trim().max(1000).regex(/^https?:\/\/\S+$/i, "Links must start with http:// or https://")]).default("") });
  return run(["student"], schema, input, async ({ id, code, answerText, link }, user) => {
    if (!answerText.trim() && !link) throw new UserError("Paste your answer or add a project link.");
    const { batch } = await classForAction(id, user);
    const assignment = (await subjectOf(batch))?.assignments.find((a) => a.code === code);
    if (!assignment) throw new UserError("That assignment is no longer in the syllabus.");
    await rateLimit("practice", user.id, 10, 3600);
    await ensureProgress(id, user.id);
    const mine = { _id: id, "studentProgress.studentId": user.id };
    const submittedAt = new Date();
    await Batch.updateOne(mine, { $pull: { "studentProgress.$.assignmentSubmissions": { assignmentCode: code } } });
    await Batch.updateOne(mine, {
      $push: { "studentProgress.$.assignmentSubmissions": { assignmentCode: code, answerText, link, status: "pending", submittedAt } },
      $addToSet: { "studentProgress.$.completedAssignments": code },
    });
    if (aiConfigured()) after(async () => {
      try {
        const evaluation = await evaluateAssignment(assignment, answerText, link);
        await Batch.updateOne({ _id: id }, { $set: { "studentProgress.$[p].assignmentSubmissions.$[s].evaluation": evaluation, "studentProgress.$[p].assignmentSubmissions.$[s].status": "graded" } },
          { arrayFilters: [{ "p.studentId": user.id }, { "s.assignmentCode": code, "s.submittedAt": submittedAt }] });
      } catch (err) { console.warn("[syllabus grading]", err instanceof Error ? err.message : err); }
    });
    revalidatePath(`/classes/${id}`, "layout");
    return { message: "Submitted for review" };
  });
}

/* ---- Admin: subjects ---- */
export async function saveSubject(input: unknown) {
  const schema = z.object({ id: zId.optional(), name: zText(100, "Subject name"), modules: z.array(z.object({ id: zId.optional(), title: zText(200, "Module title"), description: zOptional(1000), steps: z.array(zText(300)).max(100) })).max(80) });
  return run(["admin"], schema, input, async ({ id, name, modules }, user) => {
    const docs = modules.map((m, i) => ({ ...(m.id && { _id: m.id }), title: m.title, description: m.description, roadmapSteps: m.steps, order: i + 1 }));
    if (await Subject.exists({ name, class: "Syllabus Path", ...(id && { _id: { $ne: id } }) })) throw new UserError("A subject with that name already exists.");
    if (id) await Subject.updateOne({ _id: id }, { name, modules: docs }, { runValidators: true });
    else id = String((await Subject.create({ name, class: "Syllabus Path", createdBy: user.id, modules: docs }))._id);
    revalidatePath("/admin/subjects");
    return { message: "Subject saved", data: { id } };
  });
}
export async function deleteSubject(input: unknown) {
  return run(["admin"], z.object({ id: zId }), input, async ({ id }) => {
    const used = await Batch.countDocuments({ subjectId: id });
    if (used) throw new UserError(`${used} ${used === 1 ? "class uses" : "classes use"} this subject. Change those first.`);
    await Subject.deleteOne({ _id: id });
    revalidatePath("/admin/subjects");
    return { message: "Subject deleted" };
  });
}
