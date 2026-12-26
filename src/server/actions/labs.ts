"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional, zText } from "@/lib/action";
import { reviewCode } from "@/lib/ai";
import { langOf } from "@/lib/labs";
import { Lab } from "@/lib/models";
import { aiDay, rateLimit } from "@/lib/rate-limit";
import { inExam } from "../community";
import { labId, labProblem } from "../labs";
import { roomFor } from "../room";
import { isLocked } from "../unlock";

const MOST = 200, SIZE = 200_000;
const schema = z.object({
  id: zId, title: zText(100, "Name"), lang: z.string().refine((k) => Boolean(langOf(k)), "Pick a language from the list."), task: zOptional(1000),
  files: z.array(z.object({ name: z.string().trim().min(1).max(100), content: z.string().max(SIZE) })).min(1).max(20),
});

/** Saves while someone types. The page picks the id, so saving twice never makes two copies. */
export async function saveLab(input: unknown) {
  return run(["student", "teacher", "admin"], schema, input, async ({ id, ...lab }, user) => {
    await rateLimit("lab", user.id, 400, 600);
    if (lab.files.reduce((n, f) => n + f.content.length, 0) > SIZE) throw new UserError("This program is too big to save.");
    if (await inExam(user)) throw new UserError("Labs is closed to you until your exam ends.");
    // A teacher's coding problem stays open, and work already begun is never lost. Only starting something new waits for a post.
    if ((await isLocked(user)) && !(await Lab.exists({ _id: labId(user, id) })) && !(await labProblem(user, id))) throw new UserError("Post something in the community first, and Labs opens again.");
    const _id = labId(user, id); await roomFor(Lab, user.id, _id, ...lab.files.map((f) => f.content));
    const done = await Lab.updateOne({ _id }, { $set: lab });
    if (done.matchedCount) return;
    if ((await Lab.countDocuments({ _id: { $gte: `${user.id}:`, $lt: `${user.id};` } })) >= MOST) throw new UserError(`You can keep ${MOST} programs. Delete one you no longer need.`);
    await Lab.updateOne({ _id }, { $set: lab }, { upsert: true });
  });
}
const blank = (lang: string, files: { content: string }[]) => { const tight = (l: { content: string }[]) => l.map((f) => f.content.replace(/\s+/g, "")).join("|"), t = tight(files); return t.replaceAll("|", "").length < 8 || t === tight(langOf(lang)!.files); };
/** Points out of 10 for a program without tests, with what to fix. Only practice: it never reaches a report card. */
export async function reviewLab(input: unknown) {
  return run(["student", "teacher", "admin"], schema.extend({ out: z.string().max(8000), ran: z.enum(["ok", "failed", "unknown"]) }), input, async ({ id, out, ran, ...lab }, user) => {
    if (await inExam(user)) throw new UserError("Labs is closed to you until your exam ends.");
    if ((await isLocked(user)) && !(await Lab.exists({ _id: labId(user, id) }))) throw new UserError("Post something in the community first, and Labs opens again.");
    if (blank(lab.lang, lab.files)) throw new UserError("Write some code of your own first, then check it.");
    await rateLimit("review", user.id, 20, 3600); await aiDay(user.id);
    const review = await reviewCode({ title: lab.title, task: lab.task, language: langOf(lab.lang)!.name, files: lab.files, ran, out });
    await Lab.updateOne({ _id: labId(user, id) }, { $set: { review } }, { timestamps: false });
    return { data: review };
  });
}
export async function deleteLab(input: unknown) {
  return run(["student", "teacher", "admin"], z.object({ id: zId }), input, async ({ id }, user) => {
    await Lab.deleteOne({ _id: labId(user, id) });
    revalidatePath("/labs");
    return { message: "Deleted" };
  });
}
