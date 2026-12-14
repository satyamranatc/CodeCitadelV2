"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zLinks, zOptional, zText, zUrl } from "@/lib/action";
import { draftIdea as askForIdea } from "@/lib/ai";
import { ProjectBuild, ProjectIdea } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import type { ProjectIdeaDoc } from "@/lib/types";
import { buildId, mayEdit, subjectNames } from "../projects";

const refresh = () => revalidatePath("/projects", "layout");
const lines = (max: number, long: number, what: string) => z.array(z.string().trim().max(long, `${what} can be at most ${long} characters each.`)).transform((l) => l.filter(Boolean)).pipe(z.array(z.string()).max(max, `Use at most ${max} ${what.toLowerCase()}.`));
const ideaSchema = z.object({
  id: zId.optional(), subject: zText(60, "The subject"), title: zText(100, "The title"), summary: zText(600, "What it is"), level: z.union([z.literal(1), z.literal(2), z.literal(3)]), days: z.number().int().min(1).max(60),
  steps: lines(12, 200, "Steps"), skills: lines(8, 30, "Skills"), links: zLinks, published: z.boolean(),
});
export async function saveIdea(input: unknown) {
  return run(["teacher", "admin"], ideaSchema, input, async ({ id, ...d }, user) => {
    if (d.published && !d.steps.length) throw new UserError("Add at least one step before you publish it.");
    // "python" and "Python" are one subject, spelt the way it was first written.
    d.subject = (await subjectNames()).find((n) => n.toLowerCase() === d.subject.toLowerCase()) ?? d.subject;
    if (id) {
      const old = await ProjectIdea.findById(id).lean<ProjectIdeaDoc>();
      if (!old) throw new UserError("That idea has been deleted.");
      if (!mayEdit(user, old)) throw new UserError("Only the teacher who added this can change it.");
      // Ticks are kept by position, so they move with a step that moved and go when its step goes.
      if (old.steps.join("\n") !== d.steps.join("\n")) {
        const to = old.steps.map((s, i) => { const same = d.steps.indexOf(s); return same >= 0 ? same : d.steps.length === old.steps.length && !old.steps.includes(d.steps[i]!) ? i : -1; });
        const builds = await ProjectBuild.find({ idea: id }).select("done").lean<{ _id: string; done: number[] }[]>();
        if (builds.length) await ProjectBuild.bulkWrite(builds.map((b) => ({ updateOne: { filter: { _id: b._id }, update: { $set: { done: [...new Set(b.done.map((i) => to[i] ?? -1).filter((i) => i >= 0))] } } } })));
      }
      await ProjectIdea.updateOne({ _id: id }, { $set: d });
    } else {
      await rateLimit("idea", user.id, 60, 3600);
      id = String((await ProjectIdea.create({ ...d, author: user.id }))._id);
    }
    refresh();
    return { message: d.published ? "Published. Students can see it now." : "Saved as a draft. Only you can see it.", data: { id } };
  });
}
export async function deleteIdea(input: unknown) {
  return run(["teacher", "admin"], z.object({ id: zId }), input, async ({ id }, user) => {
    const old = await ProjectIdea.findById(id).lean<ProjectIdeaDoc>();
    if (!old) return;
    if (!mayEdit(user, old)) throw new UserError("Only the teacher who added this can delete it.");
    await ProjectIdea.deleteOne({ _id: id }); await ProjectBuild.deleteMany({ idea: id });
    refresh();
    return { message: "Idea deleted" };
  });
}
export async function draftIdea(input: unknown) {
  return run(["teacher", "admin"], z.object({ subject: zText(60, "The subject"), about: zOptional(300), level: z.union([z.literal(1), z.literal(2), z.literal(3)]) }), input, async (d, user) => {
    await rateLimit("idea-ai", user.id, 20, 3600);
    return { data: await askForIdea({ ...d, level: ["", "beginner", "intermediate", "advanced"][d.level]! }) };
  });
}

async function open(id: string) {
  const idea = await ProjectIdea.findOne({ _id: id, published: true }).lean<ProjectIdeaDoc>();
  if (!idea) throw new UserError("That idea isn't published any more.");
  return idea;
}
export async function startBuild(input: unknown) {
  return run(["student"], z.object({ id: zId }), input, async ({ id }, user) => {
    await open(id); await rateLimit("build", user.id, 60, 3600);
    await ProjectBuild.updateOne({ _id: buildId(id, user.id) }, { $setOnInsert: { idea: id, user: user.id, done: [], link: "", doneAt: null, at: new Date() } }, { upsert: true });
    refresh();
  });
}
export async function tickStep(input: unknown) {
  return run(["student"], z.object({ id: zId, step: z.number().int().min(0).max(11), on: z.boolean() }), input, async ({ id, step, on }, user) => {
    if (step >= (await open(id)).steps.length) throw new UserError("This idea has changed. Open the page again.");
    await rateLimit("tick", user.id, 200, 600);
    const r = await ProjectBuild.updateOne({ _id: buildId(id, user.id) }, { [on ? "$addToSet" : "$pull"]: { done: step }, $set: { at: new Date() } });
    if (!r.matchedCount) throw new UserError("Press Start building first.");
  });
}
export async function finishBuild(input: unknown) {
  return run(["student"], z.object({ id: zId, link: z.union([z.literal(""), zUrl.max(300, "That link is too long.")]), finished: z.boolean() }), input, async ({ id, link, finished }, user) => {
    await open(id); await rateLimit("build", user.id, 60, 3600);
    const r = await ProjectBuild.updateOne({ _id: buildId(id, user.id) }, { $set: { link, doneAt: finished ? new Date() : null, at: new Date() } });
    if (!r.matchedCount) throw new UserError("Press Start building first.");
    refresh();
    return { message: finished ? "Well done! Your teacher can see it now." : "Marked as still building" };
  });
}
export async function dropBuild(input: unknown) {
  return run(["student"], z.object({ id: zId }), input, async ({ id }, user) => { await ProjectBuild.deleteOne({ _id: buildId(id, user.id) }); refresh(); return { message: "Removed from your projects" }; });
}
