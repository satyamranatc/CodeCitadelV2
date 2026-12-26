import "server-only";
import { isValidObjectId } from "mongoose";
import { cache } from "react";
import { UserError } from "@/lib/action";
import { honest, PASS, pointsOf, type Part } from "@/lib/design/compare";
import { checkMust } from "@/lib/design/measure";
import { starterOf, TASKS, wordsOf, type Task } from "@/lib/design/tasks";
import { Batch, Design, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, DesignDoc, UserDoc } from "@/lib/types";
import { classScope } from "@/lib/rbac";
import { roomFor } from "./room";

export const designId = (user: string, task: string) => `${user}:${task}`;
const mine = (user: string) => ({ _id: { $gte: `${user}:`, $lt: `${user};` } });
export const designsOf = cache(async (user: string) => Design.find(mine(user)).select("task best tries solvedAt at").lean<DesignDoc[]>());

/** What this person has copied so far, and the one to do next: something half done, or else the first unsolved one after the furthest they got. */
export async function designProgress(user: string) {
  const rows = await designsOf(user), by = new Map(rows.map((r) => [r.task, r])), open = (t: Task) => !by.get(t.id)?.solvedAt;
  const last = TASKS.findLastIndex((t) => !open(t)), half = [...rows].filter((r) => !r.solvedAt && r.tries).sort((a, b) => +new Date(b.at) - +new Date(a.at)).map((r) => TASKS.find((t) => t.id === r.task)).find(Boolean), next = half ?? [...TASKS.slice(last + 1), ...TASKS].find(open) ?? null;
  return { by, solved: rows.filter((r) => r.solvedAt).length, perfect: rows.filter((r) => r.best >= 9.5).length, next, half: Boolean(half) };
}
/**
 * The pages are measured in the browser, because a server can't draw them. So the server holds the result to what it can check itself:
 * no part above its worth, no points for words that aren't in the code, and none for CSS rules that aren't there.
 */
export function markDesign(t: Task, { html, css, parts }: { html: string; css: string; parts: { part: Part; got: number }[] }) {
  const squash = (s: string) => s.replace(/<!--[\s\S]*?-->/g, "").replace(/&[a-z]+;/g, "").replace(/\s+/g, " ").toLowerCase(), text = squash(html);
  if (!text.trim() || (html === starterOf(t).html && !css.trim())) throw new UserError("Write something first, then check it.");
  const words = wordsOf(`>${t.html}<`), there = words.filter((w) => text.includes(squash(w))).length / (words.length || 1), rules = checkMust(t.must.filter((m) => m.css), null, t.group === "html" ? t.css : css), tags = 1 - rules.filter((r) => !r.ok).length / t.must.length;
  const own = honest(t.group, parts).map((p) => ({ ...p, got: Math.min(p.got, Math.round(p.of * (p.part === "tags" ? tags : there) * 100) / 100) })), points = pointsOf(own);
  return { parts: own, points, solved: points >= PASS };
}
export type DesignMark = ReturnType<typeof markDesign>;
/** Writes down one try. True when this is the first time it was solved. */
export async function keepDesign(user: string, task: string, d: { html: string; css: string; found: string[] }, m: DesignMark, old: Pick<DesignDoc, "solvedAt"> | null) {
  const isNew = m.solved && !old?.solvedAt, now = new Date(), _id = designId(user, task);
  await roomFor(Design, user, _id, d.html, d.css);
  await Design.updateOne({ _id }, { $set: { html: d.html, css: d.css, at: now, last: { points: m.points, parts: m.parts, found: d.found }, review: null, ...(isNew ? { solvedAt: now } : {}) }, $max: { best: m.points }, $inc: { tries: old?.solvedAt ? 0 : 1 }, $setOnInsert: { user, task, ...(isNew ? {} : { solvedAt: null }) } }, { upsert: true });
  return isNew;
}
/** Designs that fit in a race: the later CSS basics, easy pieces and easy sections. Medium pieces and sections join once both people have copied six. */
export function pickDesigns(a: DesignDoc[], b: DesignDoc[], count: number, rand = Math.random) {
  const done = (l: DesignDoc[]) => new Set(l.filter((r) => r.solvedAt).map((r) => r.task)), [da, db] = [done(a), done(b)], most = Math.min(da.size, db.size) >= 6 ? 2 : 1, fits = (t: Task) => (t.group === "css" ? t.step! >= 10 : (t.group === "components" || t.group === "sections") && t.level <= most);
  const pool = TASKS.filter(fits).map((t) => ({ id: t.id, seen: Number(da.has(t.id)) + Number(db.has(t.id)), r: rand() })).sort((x, y) => x.seen - y.seen || x.r - y.r).slice(0, count).map((x) => x.id);
  return TASKS.filter((t) => pool.includes(t.id)).map((t) => t.id);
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
