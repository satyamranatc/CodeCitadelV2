import "server-only";
import { cache } from "react";
import { GROUPS, TASKS as DESIGNS, taskOf, type Group } from "@/lib/design/tasks";
import { trackHref, TRACKS } from "@/lib/data-lab";
import { share, stateOf, type Solved } from "@/lib/homework";
import { Batch, Classwork, DataLab, Design, Solve, Submission } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, ClassworkDoc, DataLabDoc, DesignDoc, Id, SolveDoc, SubmissionDoc } from "@/lib/types";
import { isLearnerRole } from "@/lib/rbac";
import { dataLevels, findTask } from "./data-lab";
import { logicLevels, logicWhere, problemOf } from "./logic";

/* ---- What can be set ---- */
export interface HomeworkItem { key: string; kind: string; title: string; where: string; href: string }
function itemOf(key: string): HomeworkItem | null {
  const at = key.indexOf(":"), area = key.slice(0, at), id = key.slice(at + 1);
  if (area === "logic") { const p = problemOf(id); return p && { key, kind: "Program", title: p.title, where: logicWhere(p), href: `/problems/${id}` }; }
  if (area === "data") { const f = findTask(id); return f && { key, kind: TRACKS[f.track].name, title: f.task.title, where: TRACKS[f.track].levels[f.task.level - 1]!.name, href: `${trackHref(f.track)}/${id}` }; }
  if (area === "design") { const t = taskOf(id); return t && { key, kind: "Web design", title: t.title, where: GROUPS[t.group][0], href: `/design/${id}` }; }
  return null;
}
/** The questions of one homework. One that has since left Practice is skipped, so nobody is asked for what they can't open. */
export const itemsOf = (work: Pick<ClassworkDoc, "practice">) => (work.practice ?? []).flatMap((k) => itemOf(k) ?? []);

/** Everything a teacher can pick from, in the order Practice teaches it. */
export function catalogue() {
  const short = (s: string) => (s.length > 150 ? `${s.slice(0, 147).trimEnd()}...` : s);
  const tab = (name: string, area: string, levels: { name: string; items: { id: string; title: string; ask: string }[] }[]) => ({ name, levels: levels.filter((l) => l.items.length).map((l) => ({ name: l.name, items: l.items.map((t) => { const key = `${area}:${t.id}`; return { key, title: t.title, ask: short(t.ask), href: itemOf(key)!.href }; }) })) });
  return [
    tab("Programs", "logic", logicLevels()),
    tab("Web design", "design", (Object.keys(GROUPS) as Group[]).map((g) => ({ name: GROUPS[g][0], items: DESIGNS.filter((t) => t.group === g) }))),
    tab("JavaScript", "data", dataLevels("javascript")), tab("React", "data", dataLevels("react")), tab("SQL", "data", dataLevels("sql")), tab("Python for data", "data", dataLevels("python")),
  ];
}
export type Catalogue = ReturnType<typeof catalogue>;
let order: Map<string, number> | undefined;
/** Keeps only real questions, once each, in the order Practice teaches them. */
export function tidy(keys: string[]) {
  order ??= new Map(catalogue().flatMap((t) => t.levels.flatMap((l) => l.items.map((i) => i.key))).map((k, i) => [k, i]));
  return [...new Set(keys)].filter((k) => order!.has(k)).sort((a, b) => order!.get(a)! - order!.get(b)!);
}

/* ---- Who has solved what ---- */
const strip = (key: string) => key.slice(key.indexOf(":") + 1), only = (keys: string[], area: string) => keys.filter((k) => k.startsWith(`${area}:`)).map(strip);
/** For each student, when each question was first solved and how many tries it took. A program counts in any language. */
export async function solvedBy(students: string[], keys: string[]): Promise<Map<string, Map<string, Solved>>> {
  const logic = only(keys, "logic"), data = only(keys, "data"), design = only(keys, "design"), ids = (tasks: string[]) => students.flatMap((s) => tasks.map((t) => `${s}:${t}`));
  const [a, b, c] = await Promise.all([
    logic.length ? Solve.find({ user: { $in: students }, problem: { $in: logic } }).select("user problem tries solvedAt").batchSize(5000).lean<SolveDoc[]>() : [],
    data.length ? DataLab.find({ _id: { $in: ids(data) } }).select("user task tries solvedAt").batchSize(5000).lean<DataLabDoc[]>() : [],
    design.length ? Design.find({ _id: { $in: ids(design) } }).select("user task tries solvedAt").batchSize(5000).lean<DesignDoc[]>() : [],
  ]);
  const out = new Map(students.map((s) => [s, new Map<string, Solved>()]));
  const put = (user: unknown, key: string, tries: number, solvedAt: Date | null) => {
    const own = out.get(String(user)), old = own?.get(key), at = solvedAt ? new Date(solvedAt) : null;
    own?.set(key, { tries: (old?.tries ?? 0) + (tries ?? 0), at: old?.at && (!at || old.at < at) ? old.at : at });
  };
  for (const r of a) put(r.user, `logic:${r.problem}`, r.tries, r.solvedAt);
  for (const r of b) put(r.user, `data:${r.task}`, r.tries, r.solvedAt);
  for (const r of c) put(r.user, `design:${r.task}`, r.tries, r.solvedAt);
  return out;
}

/** One homework with how far these students are, question by question. */
export async function progressOf(work: ClassworkDoc, students: string[]) {
  const items = itemsOf(work), by = await solvedBy(students, items.map((i) => i.key));
  return { items, of: (student: string) => { const own = by.get(student), cells = items.map((i) => { const s = own?.get(i.key); return { state: stateOf(s, work), tries: s?.tries ?? 0, at: s?.at ?? null }; }); return { cells, ...share(cells, work) }; } };
}
export type Progress = Awaited<ReturnType<typeof progressOf>>;

/** For lists: how many questions of each homework this student has done. */
export async function doneIn(works: ClassworkDoc[], student: string) {
  const own = (await solvedBy([student], [...new Set(works.flatMap((w) => w.practice ?? []))])).get(student)!;
  return new Map(works.map((w) => { const cells = itemsOf(w).map((i) => ({ state: stateOf(own.get(i.key), w) })); return [String(w._id), share(cells, w)]; }));
}

/** What a student wrote for each question, for their teacher. A design opens on its own page, drawn beside the goal. */
export async function answersOf(work: ClassworkDoc, student: string): Promise<Map<string, string>> {
  const keys = work.practice ?? [], logic = only(keys, "logic"), data = only(keys, "data");
  const [a, b] = await Promise.all([
    logic.length ? Solve.find({ user: student, problem: { $in: logic } }).select("problem code solvedAt").sort({ at: 1 }).lean<SolveDoc[]>() : [],
    data.length ? DataLab.find({ _id: { $in: data.map((t) => `${student}:${t}`) } }).select("task code").lean<DataLabDoc[]>() : [],
  ]);
  // Solved answers come last, so they win over a half-written one in another language.
  return new Map([...[...a].sort((x, y) => Number(Boolean(x.solvedAt)) - Number(Boolean(y.solvedAt))).map((r) => [`logic:${r.problem}`, r.code] as const), ...b.map((r) => [`data:${r.task}`, r.code] as const)]);
}

/* ---- Finishing ---- */
/**
 * Homework hands itself in once every question is solved. Programs are compared here on the server, so they get full marks at once.
 * JavaScript, SQL, pandas and designs are checked in the student's own browser, which can be made to say anything, so those wait for a teacher.
 * Marks a teacher gave are never touched.
 */
const needsTeacher = (work: ClassworkDoc) => work.points !== null && (work.practice ?? []).some((k) => !k.startsWith("logic:"));
export async function syncHomework(work: ClassworkDoc, students: string[]) {
  if (!students.length || work.status !== "published") return;
  const [progress, subs] = await Promise.all([progressOf(work, students), Submission.find({ classwork: work._id, student: { $in: students } }).select("student status auto grade late").lean<SubmissionDoc[]>()]);
  const by = new Map(subs.map((s) => [String(s.student), s])), now = new Date(), ask = needsTeacher(work);
  await Promise.all(students.map(async (student) => {
    const old = by.get(student), p = progress.of(student);
    if (old && old.status !== "draft" && !old.auto) return;
    if (!p.all) { if (old?.auto) await Submission.updateOne({ _id: old._id, auto: true }, { $set: { status: "draft", grade: null, late: false, turnedInAt: null, returnedAt: null, auto: false } }); return; }
    // Full marks given before teachers had to look stay given.
    const waits = ask && old?.status !== "returned", status = waits ? "turned_in" : "returned", grade = waits ? null : work.points;
    if (old?.auto && old.status === status && old.grade === grade && old.late === p.late) return;
    // Something solved long ago counts from the day it was set, not before it existed.
    const last = new Date(Math.max(+new Date(work.createdAt), ...p.cells.map((c) => +c.at!))), done = { status, auto: true, grade, late: p.late, turnedInAt: last, returnedAt: waits ? null : old?.returnedAt ?? now };
    if (old) await Submission.updateOne({ _id: old._id, $or: [{ status: "draft" }, { auto: true }] }, { $set: done });
    else await Submission.updateOne({ classwork: work._id, student }, { $setOnInsert: { ...done, batch: work.batch } }, { upsert: true });
  }));
}

/** The published homework in this student's classes that asks for this question, the one due soonest first. */
export const homeworkWith = cache(async (user: Pick<ReadyUser, "id" | "role">, key: string): Promise<ClassworkDoc[]> => {
  if (!isLearnerRole(user.role)) return [];
  const classes = await Batch.find({ students: user.id, archivedAt: null }).select("_id").lean<BatchDoc[]>();
  if (!classes.length) return [];
  const works = await Classwork.find({ batch: { $in: classes.map((c) => c._id) }, status: "published", type: "assignment", practice: key }).lean<ClassworkDoc[]>(), now = Date.now();
  const rank = (w: ClassworkDoc) => { const due = w.dueAt ? +new Date(w.dueAt) : Infinity; return due < now ? 1e15 - due / 1e3 : Math.min(due, 9e14); };
  return works.sort((a, b) => rank(a) - rank(b));
});
/** What a teacher set is open to the student, whatever level they are on and whether or not they have posted. */
export const isHomework = async (user: Pick<ReadyUser, "id" | "role">, key: string) => (await homeworkWith(user, key)).length > 0;

/** Called when something is solved for the first time. Returns the classes whose pages changed. A fault here must never lose the answer itself. */
export async function solvedHomework(user: Pick<ReadyUser, "id" | "role">, key: string): Promise<string[]> {
  try {
    const works = await homeworkWith(user, key);
    await Promise.all(works.map((w) => syncHomework(w, [user.id])));
    return [...new Set(works.map((w) => String(w.batch)))];
  } catch (e) { console.error("[homework]", e); return []; }
}
/** Someone who joins may already have solved what the class was given. */
export async function joinedHomework(batch: Id, student: string) {
  const works = await Classwork.find({ batch, status: "published", type: "assignment", "practice.0": { $exists: true } }).lean<ClassworkDoc[]>();
  await Promise.all(works.map((w) => syncHomework(w, [student])));
}

/** For the strip above a practice room: which homework this belongs to, and what is left of it. */
export async function homeworkStrip(user: Pick<ReadyUser, "id" | "role">, key: string) {
  const work = (await homeworkWith(user, key))[0];
  if (!work) return null;
  const { items, of } = await progressOf(work, [user.id]), p = of(user.id), at = items.findIndex((i) => i.key === key), left = items.map((item, i) => ({ item, done: ["done", "late"].includes(p.cells[i]!.state) }));
  const next = [...left.slice(at + 1), ...left.slice(0, at)].find((x) => !x.done)?.item ?? null;
  return { href: `/classes/${work.batch}/classwork/${work._id}`, title: work.title, done: p.done, total: p.total, due: work.dueAt ? new Date(work.dueAt).toISOString() : null, next: next && { href: next.href, title: next.title } };
}
