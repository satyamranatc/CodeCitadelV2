"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError } from "@/lib/action";
import { topicOf } from "@/lib/dsa";
import { rateLimit } from "@/lib/rate-limit";
import { inExam } from "../community";
import { dsaId, dsaProgress } from "../dsa";
import { Journey } from "../path";
import { isLocked } from "../unlock";

/** Ticks a DSA topic once all its questions are right. The answers are checked here again, not taken on trust. */
export async function learnDsa(input: unknown) {
  return run(["student", "tester", "fellowship", "teacher", "management", "management_plus", "admin"], z.object({ topic: z.string().max(40), answers: z.array(z.number().int().min(0).max(5)).max(6) }), input, async ({ topic, answers }, user) => {
    const t = topicOf(topic); if (!t) throw new UserError("This topic isn’t here any more.");
    if (await inExam(user)) throw new UserError("Practice is closed to you until your exam ends.");
    if (await isLocked(user)) throw new UserError("Post something in the community first, and Practice opens again.");
    if (t.quiz.length !== answers.length || t.quiz.some((q, i) => q.right !== answers[i])) throw new UserError("Not all answers are right yet.");
    await rateLimit("dsa", user.id, 60, 600);
    // Going through a topic again later doesn't move the day it was first known.
    const old = (await dsaProgress(user.id)).known.has(t.slug);
    await Journey.updateOne({ _id: dsaId(user.id) }, { $set: { [`done.${t.slug}`]: 1, at: new Date(), ...(old ? {} : { [`days.${t.slug}`]: new Date() }) } }, { upsert: true });
    revalidatePath("/problems", "layout");
    return {};
  });
}
