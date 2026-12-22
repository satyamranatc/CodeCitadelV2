import "server-only";
import { isValidObjectId } from "mongoose";
import { cache } from "react";
import { TASKS, type Task } from "@/lib/design/tasks";
import { Batch, Design, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, DesignDoc, UserDoc } from "@/lib/types";
import { classScope } from "@/lib/rbac";

export const designId = (user: string, task: string) => `${user}:${task}`;
const mine = (user: string) => ({ _id: { $gte: `${user}:`, $lt: `${user};` } });
export const designsOf = cache(async (user: string) => Design.find(mine(user)).select("task best tries solvedAt at").lean<DesignDoc[]>());

/** What this person has copied so far, and the one to do next: something half done, or else the first unsolved one after the furthest they got. */
export async function designProgress(user: string) {
  const rows = await designsOf(user), by = new Map(rows.map((r) => [r.task, r])), open = (t: Task) => !by.get(t.id)?.solvedAt;
  const last = TASKS.findLastIndex((t) => !open(t)), half = [...rows].filter((r) => !r.solvedAt && r.tries).sort((a, b) => +new Date(b.at) - +new Date(a.at)).map((r) => TASKS.find((t) => t.id === r.task)).find(Boolean), next = half ?? [...TASKS.slice(last + 1), ...TASKS].find(open) ?? null;
  return { by, solved: rows.filter((r) => r.solvedAt).length, perfect: rows.filter((r) => r.best >= 9.5).length, next, half: Boolean(half) };
}
/** The next design after this one that isn't solved yet, going round to the ones skipped. */
export async function nextDesign(user: string, task: string) {
  const done = new Set((await designsOf(user)).filter((r) => r.solvedAt).map((r) => r.task)), at = TASKS.findIndex((t) => t.id === task), t = [...TASKS.slice(at + 1), ...TASKS.slice(0, at)].find((x) => !done.has(x.id));
  return t ? { id: t.id, title: t.title } : null;
}
export const designFor = async (user: string, task: string) => Design.findById(designId(user, task)).select("-user").lean<DesignDoc>();

/** For the tracking page: designs solved and the last day, for everyone in these classes. */
export async function designStudents(classes: BatchDoc[]) {
  const rows = await Design.find({ user: { $in: classes.flatMap((c) => c.students) } }).select("user solvedAt at").lean<DesignDoc[]>();
  return new Map([...Map.groupBy(rows, (r) => String(r.user))].map(([id, own]) => [id, { solved: own.filter((r) => r.solvedAt).length, last: own.map((r) => new Date(r.at).toISOString()).sort().at(-1)! }]));
}
/** How a teacher's students did on one design, and one student's page if asked for. */
export async function designBoard(user: ReadyUser, task: string, student?: string) {
  const classes = await Batch.find({ ...classScope(user), archivedAt: null }).select("students").lean<BatchDoc[]>(), ids = [...new Set(classes.flatMap((c) => c.students.map(String)))];
  const [people, rows] = await Promise.all([User.find({ _id: { $in: ids } }).select("name photo").lean<UserDoc[]>(), Design.find({ task, user: { $in: ids } }).select("user best tries solvedAt at").lean<DesignDoc[]>()]), by = new Map(rows.map((r) => [String(r.user), r]));
  const list = people.map((p) => { const r = by.get(String(p._id)); return { id: String(p._id), name: p.name, photo: p.photo, best: r?.best ?? 0, tries: r?.tries ?? 0, solved: Boolean(r?.solvedAt), at: r ? new Date(r.at).toISOString() : null }; }).filter((p) => p.at).sort((a, b) => b.best - a.best || a.name.localeCompare(b.name));
  const one = student && isValidObjectId(student) && ids.includes(student) ? await designFor(student, task) : null;
  return { list, total: people.length, one: one && { name: people.find((p) => String(p._id) === student)?.name ?? "", html: one.html, css: one.css, best: one.best, review: one.review } };
}
