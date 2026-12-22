"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError } from "@/lib/action";
import { groqConfigured, reviewCode } from "@/lib/ai";
import { TRACKS } from "@/lib/data-lab";
import { DataLab } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import type { ReadyUser } from "@/lib/session";
import { isStaffRole } from "@/lib/rbac";
import { inExam } from "../community";
import { checkCount, dataLabId, dataLabRows, findTask, pathOf, pointsOf } from "../data-lab";
import { isHomework, solvedHomework } from "../homework";
import { isLocked, refuseLocked } from "../unlock";

const EVERYONE = ["student", "tester", "fellowship", "teacher", "admin"] as const;
const work = z.object({ id: z.string().max(60), code: z.string().max(30_000, "This is too long to save.") });

async function ready(user: ReadyUser, id: string) {
  const found = findTask(id);
  if (!found) throw new UserError("This question isn’t here any more.");
  if (await inExam(user)) throw new UserError("Practice is closed to you until your exam ends.");
  const rows = await dataLabRows(user.id), closed = !pathOf(found.track, rows, isStaffRole(user.role)).levels[found.task.level - 1]!.open;
  // What a teacher set as homework is open whatever the level, and without a post.
  const ok = { ...found, rows, old: rows.find((r) => r.task === id) };
  if ((closed || (await isLocked(user))) && (await isHomework(user, `data:${id}`))) return ok;
  await refuseLocked(user);
  if (closed) throw new UserError(`Level ${found.task.level} isn’t open yet. Solve a few more in the one before it.`);
  return ok;
}

export async function saveDataWork(input: unknown) {
  return run([...EVERYONE], work, input, async ({ id, code }, user) => {
    await rateLimit("datalab-save", user.id, 300, 600);
    const { track } = await ready(user, id);
    await DataLab.updateOne({ _id: dataLabId(user.id, id) }, { $set: { code, at: new Date() }, $setOnInsert: { user: user.id, track, task: id, solvedAt: null } }, { upsert: true });
  });
}

/**
 * The code runs in the student's browser, on the same compiler as Labs, so the server can't see it run. It holds the result to what it can check:
 * the question is open, every check has an answer, and something was really written. This is practice, so it reaches a report card only when a teacher sets it as homework.
 */
export async function judgeDataWork(input: unknown) {
  return run([...EVERYONE], work.extend({ checks: z.array(z.boolean()).min(1).max(12) }), input, async ({ id, code, checks }, user) => {
    await rateLimit("datalab-check", user.id, 150, 600);
    const { task, track, rows, old } = await ready(user, id), tight = (s: string) => s.replace(/\s+/g, "");
    if (!tight(code) || tight(code) === tight(task.starter)) throw new UserError("Write your answer first, then check it.");
    const passed = checks.filter(Boolean).length, total = Math.max(checks.length, checkCount(task)), score = Math.round((passed / total) * 100), solved = passed === total, isNew = solved && !old?.solvedAt, now = new Date(), tries = (old?.tries ?? 0) + (old?.solvedAt ? 0 : 1);
    await DataLab.updateOne({ _id: dataLabId(user.id, id) }, { $set: { code, at: now, review: null, ...(isNew ? { solvedAt: now } : {}) }, $max: { best: score }, $inc: { tries: old?.solvedAt ? 0 : 1 }, $setOnInsert: { user: user.id, track, task: id, ...(isNew ? {} : { solvedAt: null }) } }, { upsert: true });
    const staff = isStaffRole(user.role), before = pathOf(track, rows, staff), after = pathOf(track, [...rows.filter((r) => r.task !== id), { task: id, best: Math.max(score, old?.best ?? 0), tries, solvedAt: old?.solvedAt ?? (isNew ? now : null) }], staff), level = after.levels[task.level - 1]!;
    if (isNew) { for (const p of ["/problems", "/data-lab", `/data-lab/${track}`]) revalidatePath(p); for (const c of await solvedHomework(user, `data:${id}`)) revalidatePath(`/classes/${c}`, "layout"); }
    // The next question in this level, then the first unsolved one anywhere.
    const here = level.tasks, at = here.findIndex((t) => t.id === id), next = here.slice(at + 1).find((t) => !t.solved) ?? (after.next?.id === id ? null : after.next);
    return { data: { passed, total, score, solved, isNew, first: isNew && tries === 1, earned: isNew ? pointsOf(track, task.level) : 0, points: after.points, left: level.left, opened: !before.levels[task.level]?.open && after.levels[task.level]?.open ? TRACKS[track].levels[task.level]!.name : null, next: next ? { id: next.id, title: next.title } : null } };
  });
}
export type DataVerdict = NonNullable<Extract<Awaited<ReturnType<typeof judgeDataWork>>, { ok: true }>["data"]>;

/** Reads the code beside what it printed. The points are already fixed, so it can only explain. */
export async function reviewDataWork(input: unknown) {
  return run([...EVERYONE], work.extend({ out: z.string().max(8000), ran: z.enum(["ok", "failed", "unknown"]) }), input, async ({ id, code, out, ran }, user) => {
    if (!groqConfigured()) throw new UserError("AI feedback isn’t switched on yet.");
    const { task, track } = await ready(user, id);
    if (code.replace(/\s+/g, "") === task.starter.replace(/\s+/g, "") || code.trim().length < 8) throw new UserError("Write some code of your own first.");
    await rateLimit("review", user.id, 20, 3600);
    const review = await reviewCode({ title: task.title, task: task.ask, language: track === "sql" ? "SQL on MySQL 8. The tables already exist" : `Python in a notebook. pandas is pd, NumPy is np, Matplotlib is plt, ${"fresh" in task && task.fresh ? "and the student has to open the file" : "and the file is already loaded as df"}`, files: [{ name: track === "sql" ? "answer.sql" : "notebook.py", content: code }], ran, out });
    // Cells are numbered one by one on the screen, so a line counted across all of them would point at the wrong place.
    if (track === "python" && review.fix) review.fix.line = null;
    await DataLab.updateOne({ _id: dataLabId(user.id, id) }, { $set: { review } });
    return { data: review };
  });
}
