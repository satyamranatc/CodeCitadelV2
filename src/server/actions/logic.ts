"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError } from "@/lib/action";
import { forStudent, gradeRows, testsKey } from "@/lib/checks";
import { LOGIC_LANGS } from "@/lib/logic";
import { Solve } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import type { ReadyUser } from "@/lib/session";
import type { SolveDoc } from "@/lib/types";
import { inExam } from "../community";
import { isHomework, solvedHomework } from "../homework";
import { isOpen, leftIn, nextAfter, problemOf, solveId, solvesOf } from "../logic";
import { isLocked, refuseLocked } from "../unlock";

const base = { id: z.string().max(80), lang: z.enum(LOGIC_LANGS), code: z.string().max(50_000) };
async function ready(user: ReadyUser, id: string) {
  const p = problemOf(id);
  if (!p) throw new UserError("This question isn't in the workbook any more.");
  if (await inExam(user)) throw new UserError("Practice is closed to you until your exam ends.");
  const rows = await solvesOf(user.id), closed = !isOpen(p, rows, user.role !== "student");
  // What a teacher set as homework is open whatever the level, and without a post.
  if ((closed || (await isLocked(user))) && (await isHomework(user, `logic:${id}`))) return { p, rows };
  await refuseLocked(user);
  if (closed) throw new UserError("Solve the level before this one first.");
  return { p, rows };
}

/** Keeps the code while someone types. */
export async function saveSolve(input: unknown) {
  return run(["student", "tester", "fellowship", "teacher", "admin"], z.object(base), input, async (d, user) => {
    await rateLimit("lab", user.id, 400, 600);
    const { p } = await ready(user, d.id);
    await Solve.updateOne({ _id: solveId(user.id, d.id, d.lang) }, { $set: { code: d.code, at: new Date() }, $setOnInsert: { user: user.id, problem: d.id, lang: d.lang, total: p.tests.length, tries: 0, best: 0, solvedAt: null } }, { upsert: true });
  });
}
/** The browser runs the code, and what it printed is compared here, so the expected outputs of hidden tests never leave the server. */
export async function judge(input: unknown) {
  return run(["student", "tester", "fellowship", "teacher", "admin"], z.object({ ...base, key: z.string().max(20), results: z.array(z.object({ out: z.string().max(8000), err: z.string().max(4000), ended: z.enum(["ok", "failed", "slow"]) })).max(12) }), input, async (d, user) => {
    await rateLimit("check", user.id, 120, 600);
    const { p, rows } = await ready(user, d.id);
    if (testsKey(p.tests) !== d.key || d.results.length !== p.tests.length) throw new UserError("This question was just improved. Refresh the page, then submit again.");
    const marked = gradeRows(p.tests, d.results), passed = marked.filter((r) => r.pass).length, total = marked.length, solved = passed === total, now = new Date();
    const _id = solveId(user.id, d.id, d.lang), before = rows.find((r) => r._id === _id), isNew = solved && !rows.some((r) => r.problem === d.id && r.solvedAt);
    // Tries stop counting once it is solved, so trying a better way later doesn't look like a struggle.
    await Solve.updateOne({ _id }, { $set: { code: d.code, at: now, total, ...(solved && !before?.solvedAt ? { solvedAt: now } : {}) }, $max: { best: passed }, $setOnInsert: { user: user.id, problem: d.id, lang: d.lang, ...(solved ? {} : { solvedAt: null }) }, $inc: { tries: before?.solvedAt ? 0 : 1 } }, { upsert: true });
    const after = solved && !before?.solvedAt ? [...rows.filter((r) => r._id !== _id), { ...(before ?? { _id, user: user.id as unknown as SolveDoc["user"], problem: d.id, lang: d.lang, code: "", tries: 1, best: passed, total }), solvedAt: now, at: now }] : rows;
    if (isNew) { revalidatePath("/problems"); revalidatePath("/results"); for (const c of await solvedHomework(user, `logic:${d.id}`)) revalidatePath(`/classes/${c}`, "layout"); }
    return { data: { rows: forStudent(marked), passed, total, isNew, left: leftIn(p, after), next: nextAfter(p, after, user.role !== "student") } };
  });
}
