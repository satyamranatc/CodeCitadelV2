"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional, zText } from "@/lib/action";
import { langOf } from "@/lib/labs";
import { Lab } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { inExam } from "../community";
import { labId, labProblem } from "../labs";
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
    const _id = labId(user, id), done = await Lab.updateOne({ _id }, { $set: lab });
    if (done.matchedCount) return;
    if ((await Lab.countDocuments({ _id: { $gte: `${user.id}:`, $lt: `${user.id};` } })) >= MOST) throw new UserError(`You can keep ${MOST} programs. Delete one you no longer need.`);
    await Lab.updateOne({ _id }, { $set: lab }, { upsert: true });
  });
}
export async function deleteLab(input: unknown) {
  return run(["student", "teacher", "admin"], z.object({ id: zId }), input, async ({ id }, user) => {
    await Lab.deleteOne({ _id: labId(user, id) });
    revalidatePath("/labs");
    return { message: "Deleted" };
  });
}
