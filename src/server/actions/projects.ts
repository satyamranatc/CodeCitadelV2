"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zLinks, zOptional, zText, zUrl } from "@/lib/action";
import { ARCHITECT_EMAIL, isArchitectEmail } from "@/lib/admins";
import { draftIdea as askForIdea } from "@/lib/ai";
import { ProjectBuild, ProjectIdea, ProjectSection } from "@/lib/models";
import { DEFAULT_PROJECT_SECTIONS, sectionSlug } from "@/lib/project-sections";
import { rateLimit } from "@/lib/rate-limit";
import type { ProjectIdeaDoc, ProjectSectionDoc } from "@/lib/types";
import { buildId, subjectNames } from "../projects";

const refresh = () => revalidatePath("/projects", "layout");
const lines = (max: number, long: number, what: string) => z.array(z.string().trim().max(long, `${what} can be at most ${long} characters each.`)).transform((l) => l.filter(Boolean)).pipe(z.array(z.string()).max(max, `Use at most ${max} ${what.toLowerCase()}.`));
const ideaSchema = z.object({
  id: zId.optional(), subject: zText(60, "The subject"), title: zText(100, "The title"), summary: zText(600, "What it is"), level: z.union([z.literal(1), z.literal(2), z.literal(3)]), days: z.number().int().min(1).max(60),
  steps: lines(12, 200, "Steps"), skills: lines(8, 30, "Skills"), links: zLinks, published: z.boolean(),
});
export async function saveIdea(input: unknown) {
  return run(["admin"], ideaSchema, input, async ({ id, ...d }, user) => {
    if (d.published && !d.steps.length) throw new UserError("Add at least one step before you publish it.");
    // "python" and "Python" are one subject, spelt the way it was first written.
    d.subject = (await subjectNames()).find((n) => n.toLowerCase() === d.subject.toLowerCase()) ?? d.subject;
    if (id) {
      const old = await ProjectIdea.findById(id).lean<ProjectIdeaDoc>();
      if (!old) throw new UserError("That idea has been deleted.");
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
  return run(["admin"], z.object({ id: zId }), input, async ({ id }) => {
    const old = await ProjectIdea.findById(id).lean<ProjectIdeaDoc>();
    if (!old) return;
    await ProjectIdea.deleteOne({ _id: id }); await ProjectBuild.deleteMany({ idea: id });
    refresh();
    return { message: "Idea deleted" };
  });
}
export async function draftIdea(input: unknown) {
  return run(["admin"], z.object({ subject: zText(60, "The subject"), about: zOptional(300), level: z.union([z.literal(1), z.literal(2), z.literal(3)]) }), input, async (d, user) => {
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
  return run(["student", "tester", "fellowship"], z.object({ id: zId }), input, async ({ id }, user) => {
    await open(id); await rateLimit("build", user.id, 60, 3600);
    await ProjectBuild.updateOne({ _id: buildId(id, user.id) }, { $setOnInsert: { idea: id, user: user.id, done: [], link: "", doneAt: null, at: new Date() } }, { upsert: true });
    refresh();
  });
}
export async function tickStep(input: unknown) {
  return run(["student", "tester", "fellowship"], z.object({ id: zId, step: z.number().int().min(0).max(11), on: z.boolean() }), input, async ({ id, step, on }, user) => {
    if (step >= (await open(id)).steps.length) throw new UserError("This idea has changed. Open the page again.");
    await rateLimit("tick", user.id, 200, 600);
    const r = await ProjectBuild.updateOne({ _id: buildId(id, user.id) }, { [on ? "$addToSet" : "$pull"]: { done: step }, $set: { at: new Date() } });
    if (!r.matchedCount) throw new UserError("Press Start building first.");
  });
}
export async function finishBuild(input: unknown) {
  return run(["student", "tester", "fellowship"], z.object({ id: zId, link: z.union([z.literal(""), zUrl.max(300, "That link is too long.")]), finished: z.boolean() }), input, async ({ id, link, finished }, user) => {
    await open(id); await rateLimit("build", user.id, 60, 3600);
    const r = await ProjectBuild.updateOne({ _id: buildId(id, user.id) }, { $set: { link, doneAt: finished ? new Date() : null, at: new Date() } });
    if (!r.matchedCount) throw new UserError("Press Start building first.");
    refresh();
    return { message: finished ? "Well done! Your teacher can see it now." : "Marked as still building" };
  });
}
export async function dropBuild(input: unknown) {
  return run(["student", "tester", "fellowship"], z.object({ id: zId }), input, async ({ id }, user) => { await ProjectBuild.deleteOne({ _id: buildId(id, user.id) }); refresh(); return { message: "Removed from your projects" }; });
}

/* ---- Dynamic Project Card Sections (strictly The Architect: satyamranatc@gmail.com) ---- */
const sectionSchema = z.object({
  id: zId.optional(),
  name: zText(50, "Section name"),
  subtitle: zOptional(240),
  badge: zOptional(32),
  accent: z.enum(["indigo", "teal", "violet", "amber", "rose", "sky"]).default("indigo"),
  tags: lines(6, 28, "Tags"),
  subjects: lines(10, 60, "Subjects"),
  ctaUrl: z.union([z.literal(""), zUrl.max(300, "Link is too long.")]).default(""),
  order: z.number().int().min(0).max(999).optional(),
  published: z.boolean().default(true),
});

function assertArchitect(email: string) {
  if (!isArchitectEmail(email)) {
    throw new UserError("Only The Architect can manage dynamic project sections.");
  }
}

export async function saveProjectSection(input: unknown) {
  return run(["admin"], sectionSchema, input, async ({ id, ...d }, user) => {
    assertArchitect(user.email);
    await rateLimit("project-section", user.id, 60, 3600);

    const baseSlug = sectionSlug(d.name);
    const subjects = d.subjects.length > 0 ? d.subjects : [d.name];

    if (id) {
      const existing = await ProjectSection.findById(id).lean<ProjectSectionDoc>();
      if (!existing) throw new UserError("That project section no longer exists.");
      let slug = baseSlug;
      const conflict = await ProjectSection.findOne({ slug, _id: { $ne: id } }).select("_id").lean();
      if (conflict) slug = `${baseSlug}-${id.slice(-4)}`;
      await ProjectSection.updateOne(
        { _id: id },
        {
          $set: {
            ...d,
            slug,
            subjects,
            order: d.order ?? existing.order ?? 0,
          },
        },
      );
      refresh();
      return { message: `"${d.name}" section updated`, data: { id, slug } };
    }

    const total = await ProjectSection.countDocuments();
    if (total >= 24) throw new UserError("You can have at most 24 dynamic project sections.");

    let slug = baseSlug;
    if (await ProjectSection.exists({ slug })) {
      slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    }
    const created = await ProjectSection.create({
      ...d,
      slug,
      subjects,
      order: d.order ?? total,
      author: user.id,
      createdByEmail: ARCHITECT_EMAIL,
    });
    refresh();
    return { message: `"${d.name}" section added`, data: { id: String(created._id), slug } };
  });
}

export async function toggleProjectSection(input: unknown) {
  return run(["admin"], z.object({ id: zId, published: z.boolean() }), input, async ({ id, published }, user) => {
    assertArchitect(user.email);
    const r = await ProjectSection.updateOne({ _id: id }, { $set: { published } });
    if (!r.matchedCount) throw new UserError("Section not found.");
    refresh();
    return { message: published ? "Section is now visible to everyone." : "Section hidden as draft." };
  });
}

export async function moveProjectSection(input: unknown) {
  return run(["admin"], z.object({ id: zId, direction: z.enum(["prev", "next"]) }), input, async ({ id, direction }, user) => {
    assertArchitect(user.email);
    const all = await ProjectSection.find().sort({ order: 1, createdAt: 1 }).lean<ProjectSectionDoc[]>();
    const idx = all.findIndex((s) => String(s._id) === id);
    if (idx < 0) throw new UserError("Section not found.");
    const swapIdx = direction === "prev" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= all.length) return { message: "Already at the edge." };
    const reordered = [...all];
    [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx]!, reordered[idx]!];
    await ProjectSection.bulkWrite(
      reordered.map((doc, order) => ({
        updateOne: { filter: { _id: doc._id }, update: { $set: { order } } },
      })),
    );
    refresh();
  });
}

export async function deleteProjectSection(input: unknown) {
  return run(["admin"], z.object({ id: zId }), input, async ({ id }, user) => {
    assertArchitect(user.email);
    await ProjectSection.deleteOne({ _id: id });
    refresh();
    return { message: "Section removed" };
  });
}

export async function seedStarterSections(input: unknown) {
  return run(["admin"], z.object({}), input, async (_, user) => {
    assertArchitect(user.email);
    await Promise.all(
      DEFAULT_PROJECT_SECTIONS.map((sec) =>
        ProjectSection.updateOne(
          { slug: sec.slug },
          { $setOnInsert: { ...sec, author: user.id, createdByEmail: ARCHITECT_EMAIL } },
          { upsert: true },
        ),
      ),
    );
    refresh();
    return { message: "Starter sections (React, Backend) ensured." };
  });
}
