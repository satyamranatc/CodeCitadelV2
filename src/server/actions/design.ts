"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError } from "@/lib/action";
import { groqConfigured, reviewDesign } from "@/lib/ai";
import { PARTS, type Part } from "@/lib/design/compare";
import { taskOf } from "@/lib/design/tasks";
import { Design } from "@/lib/models";
import { aiDay, rateLimit } from "@/lib/rate-limit";
import type { ReadyUser } from "@/lib/session";
import type { DesignDoc } from "@/lib/types";
import { inExam } from "../community";
import { designId, keepDesign, markDesign, nextDesign } from "../design";
import { isHomework, solvedHomework } from "../homework";
import { roomFor } from "../room";
import { isLocked } from "../unlock";

const page = z.object({ task: z.string().refine((id) => Boolean(taskOf(id)), "This design isn’t here any more."), html: z.string().max(40_000, "This page is too long to save."), css: z.string().max(40_000, "This stylesheet is too long to save.") });
const EVERYONE = ["student", "tester", "fellowship", "teacher", "admin"] as const;
/** Work already begun is never lost. Only starting something new waits for a post. */
async function allow(user: ReadyUser, task: string) {
  if (await inExam(user)) throw new UserError("Design practice is closed to you until your exam ends.");
  const old = await Design.findById(designId(user.id, task)).select("best solvedAt").lean<DesignDoc>();
  if (!old && (await isLocked(user)) && !(await isHomework(user, `design:${task}`))) throw new UserError("Post something in the community first, and Design practice opens again.");
  return old;
}

export async function saveDesign(input: unknown) {
  return run([...EVERYONE], page, input, async ({ task, html, css }, user) => {
    await rateLimit("design", user.id, 400, 600);
    await allow(user, task);
    const _id = designId(user.id, task); await roomFor(Design, user.id, _id, html, css);
    await Design.updateOne({ _id }, { $set: { html, css, at: new Date() }, $setOnInsert: { user: user.id, task } }, { upsert: true });
  });
}

const parts = z.array(z.object({ part: z.enum(Object.keys(PARTS) as [Part, ...Part[]]), got: z.number().finite() })).max(5);
/** Marks a page and writes it down. What the server checks for itself is in `markDesign`. */
export async function checkDesign(input: unknown) {
  return run([...EVERYONE], page.extend({ parts, found: z.array(z.string().max(200)).max(8) }), input, async ({ task, html, css, found, ...d }, user) => {
    await rateLimit("design-check", user.id, 120, 3600);
    const old = await allow(user, task), m = markDesign(taskOf(task)!, { html, css, parts: d.parts }), { points, solved } = m, isNew = await keepDesign(user.id, task, { html, css, found }, m, old);
    if (isNew) { revalidatePath("/design"); for (const c of await solvedHomework(user, `design:${task}`)) revalidatePath(`/classes/${c}`, "layout"); }
    return { data: { points, parts: m.parts, solved, isNew, best: Math.max(points, old?.best ?? 0), next: solved ? await nextDesign(user.id, task) : null } };
  });
}
/** Reads the code that was just checked. The points are already fixed, so it can only explain. */
export async function explainDesign(input: unknown) {
  return run([...EVERYONE], page.pick({ task: true }), input, async ({ task }, user) => {
    if (!groqConfigured()) throw new UserError("AI help isn’t switched on yet.");
    await allow(user, task);
    const t = taskOf(task)!, d = await Design.findById(designId(user.id, task)).lean<DesignDoc>();
    if (!d?.last) throw new UserError("Check your page first.");
    if (d.review) return { data: d.review };
    await rateLimit("review", user.id, 20, 3600); await aiDay(user.id);
    const review = await reviewDesign({ title: t.title, ask: t.ask, html: d.html, css: d.css, cssGiven: t.group === "html", points: d.last.points, found: d.last.found });
    await Design.updateOne({ _id: d._id, at: d.at }, { $set: { review } });
    return { data: review };
  });
}
