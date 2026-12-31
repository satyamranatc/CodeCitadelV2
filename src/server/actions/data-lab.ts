"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError } from "@/lib/action";
import { groqConfigured, reviewCode } from "@/lib/ai";
import { trackHref, TRACKS, type TrackId } from "@/lib/data-lab";
import { DataLab } from "@/lib/models";
import { aiDay, rateLimit } from "@/lib/rate-limit";
import type { ReadyUser } from "@/lib/session";
import { isStaffRole } from "@/lib/rbac";
import { inExam } from "../community";
import { dataLabId, dataLabRows, findTask, keepData, markData, pathOf, pointsOf } from "../data-lab";
import { isHomework, solvedHomework } from "../homework";
import { roomFor } from "../room";
import { isLocked, refuseLocked } from "../unlock";

const EVERYONE = ["student", "tester", "fellowship", "teacher", "admin"] as const;
/** How the AI hears about each kind of answer. */
const ASKED: Record<TrackId, { language: string; file: string }> = {
  sql: { language: "SQL on MySQL 8. The tables already exist", file: "answer.sql" },
  python: { language: "Python in a notebook. pandas is pd, NumPy is np, Matplotlib is plt", file: "notebook.py" },
  javascript: { language: "JavaScript in a browser", file: "script.js" },
  react: { language: "React 19 in one file, App.jsx, with function components and hooks. The CSS is ready and can't be changed. Only React itself can be imported", file: "App.jsx" },
};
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
    const _id = dataLabId(user.id, id); await roomFor(DataLab, user.id, _id, code);
    await DataLab.updateOne({ _id }, { $set: { code, at: new Date() }, $setOnInsert: { user: user.id, track, task: id, solvedAt: null } }, { upsert: true });
  });
}

/** Marks an answer and writes it down. A solved question earns its points on the leaderboard and the report card at once. */
export async function judgeDataWork(input: unknown) {
  return run([...EVERYONE], work.extend({ checks: z.array(z.boolean()).min(1).max(12) }), input, async ({ id, code, checks }, user) => {
    await rateLimit("datalab-check", user.id, 150, 600);
    const { task, track, rows, old } = await ready(user, id), { passed, total, score, solved } = markData(task, code, checks), tries = (old?.tries ?? 0) + (old?.solvedAt ? 0 : 1), now = new Date(), isNew = await keepData(user.id, track, id, code, { score, solved }, old);
    const staff = isStaffRole(user.role), before = pathOf(track, rows, staff), after = pathOf(track, [...rows.filter((r) => r.task !== id), { task: id, best: Math.max(score, old?.best ?? 0), tries, solvedAt: old?.solvedAt ?? (isNew ? now : null) }], staff), level = after.levels[task.level - 1]!;
    if (isNew) { for (const p of ["/problems", "/data-lab", trackHref(track)]) revalidatePath(p); for (const c of await solvedHomework(user, `data:${id}`)) revalidatePath(`/classes/${c}`, "layout"); }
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
    await rateLimit("review", user.id, 20, 3600); await aiDay(user.id);
    const html = "html" in task && task.html ? `\nThe HTML of the page is ready:\n${task.html}` : "goal" in task ? `\nThe CSS is ready:\n${task.css}` : "", { language, file } = ASKED[track];
    const more = track === "python" ? ("fresh" in task && task.fresh ? ", and the student has to open the file" : ", and the file is already loaded as df") : track === "javascript" ? (html ? ", working on a page" : ", printing to the console") : "";
    const review = await reviewCode({ title: task.title, task: task.ask + html, language: language + more, files: [{ name: file, content: code }], ran, out });
    // Cells are numbered one by one on the screen, so a line counted across all of them would point at the wrong place.
    if (track === "python" && review.fix) review.fix.line = null;
    await DataLab.updateOne({ _id: dataLabId(user.id, id) }, { $set: { review } });
    return { data: review };
  });
}
