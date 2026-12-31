import "server-only";
import { cache } from "react";
import { toOpenNext, TRACKS, type JsTask, type PythonTask, type ReactTask, type SqlTask, type TrackId, type WebTrack } from "@/lib/data-lab";
import { DATASETS } from "@/lib/data-lab/datasets";
import { hasPattern } from "@/lib/data-lab/js-run";
import { JS_TASKS } from "@/lib/data-lab/js-tasks";
import { KITS, tablesOf } from "@/lib/data-lab/kits";
import { PYTHON_TASKS } from "@/lib/data-lab/python-tasks";
import GOALS from "@/lib/data-lab/react-goals.json";
import { reactHas } from "@/lib/data-lab/react-run";
import { REACT_TASKS } from "@/lib/data-lab/react-tasks";
import { SQL_TASKS } from "@/lib/data-lab/sql-tasks";
import { UserError } from "@/lib/action";
import { DataLab } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { DataLabDoc } from "@/lib/types";
import { isStaffRole } from "@/lib/rbac";
import { roomFor } from "./room";

type Task = SqlTask | PythonTask | JsTask | ReactTask;
const TASKS: Record<TrackId, Task[]> = { sql: SQL_TASKS, python: PYTHON_TASKS, javascript: JS_TASKS, react: REACT_TASKS };
const ALL = (Object.keys(TASKS) as TrackId[]).flatMap((track) => TASKS[track].map((task) => ({ track, task })));
export const findTask = (id: string) => ALL.find((x) => x.task.id === id) ?? null;
/** For the homework picker: every level with its questions, without the hints or the checks. */
export const dataLevels = (track: TrackId) => TRACKS[track].levels.map((l) => ({ name: `Level ${l.level}: ${l.name}`, items: TASKS[track].filter((t) => t.level === l.level).map(({ id, title, ask }) => ({ id, title, ask })) }));
export const pointsOf = (track: TrackId, level: number) => TRACKS[track].levels[level - 1]!.points;
/** How many checks a question has, so a browser can't send fewer. Every question but those in Python also has to run, and an answer in SQL is compared in two or three ways. */
export const checkCount = (t: Task) => ("check" in t ? (t.check.match(/"label":/g) ?? []).length : 1 + t.checks.length + ("want" in t && t.want ? (t.ordered ? 3 : 2) : 0));

const tight = (s: string) => s.replace(/\s+/g, "");
/** Whether SQL mentions at least one table that the right answer reads. Always true for a question that starts without tables. */
const namesTable = (task: SqlTask, code: string) => {
  const words = new Set(code.replace(/--.*$|#.*$|\/\*[\s\S]*?\*\//gm, " ").toLowerCase().match(/\w+/g) ?? []), tables = tablesOf(task.kit).map((t) => t.name.toLowerCase()).filter((t) => new RegExp(`\\b${t}\\b`, "i").test(task.want!));
  return !tables.length || tables.some((t) => words.has(t));
};
/**
 * The code runs in the student's browser, on the same compiler as Labs, so the server can't see it run. It holds the result to what it can check:
 * every check has an answer, and something was really written.
 */
export function markData(task: Task, code: string, checks: boolean[]) {
  if (!tight(code) || tight(code) === tight(task.starter)) throw new UserError("Write your answer first, then check it.");
  // The one thing a glance at SQL shows: an answer about a table names that table.
  if ("kit" in task && task.want && checks.every(Boolean) && !namesTable(task, code)) throw new UserError("This answer doesn't use the tables of the question.");
  // In JavaScript and React, what the code itself has to have can be seen here too.
  const has = "goal" in task ? reactHas : hasPattern;
  if (!("kit" in task) && "checks" in task && checks.every(Boolean) && task.checks.some((c) => c.uses && !has(code, c.uses))) throw new UserError("This answer doesn't do it the way the question asks.");
  const passed = checks.filter(Boolean).length, total = Math.max(checks.length, checkCount(task));
  return { passed, total, score: Math.round((passed / total) * 100), solved: passed === total };
}
/** Writes down one try. True when this is the first time it was solved. */
export async function keepData(user: string, track: TrackId, task: string, code: string, m: { score: number; solved: boolean }, old: Pick<DataLabDoc, "solvedAt"> | undefined) {
  const isNew = m.solved && !old?.solvedAt, now = new Date(), _id = dataLabId(user, task);
  await roomFor(DataLab, user, _id, code);
  await DataLab.updateOne({ _id }, { $set: { code, at: now, review: null, ...(isNew ? { solvedAt: now } : {}) }, $max: { best: m.score }, $inc: { tries: old?.solvedAt ? 0 : 1 }, $setOnInsert: { user, track, task, ...(isNew ? {} : { solvedAt: null }) } }, { upsert: true });
  return isNew;
}
export const dataLabId = (user: string, task: string) => `${user}:${task}`;
export const dataLabRows = cache(async (user: string) => DataLab.find({ _id: { $gte: `${user}:`, $lt: `${user};` } }).select("task best tries solvedAt").lean<DataLabDoc[]>());
export type Rows = Pick<DataLabDoc, "task" | "best" | "tries" | "solvedAt">[];

/** A path with someone's progress in it. A level opens when half of the one before is solved, and nothing up to the furthest solved question is ever closed, so new questions added in front lock nobody out. */
export function pathOf(track: TrackId, rows: Rows, staff: boolean) {
  const by = new Map(rows.map((r) => [r.task, r])), reached = Math.max(0, ...TASKS[track].filter((t) => by.get(t.id)?.solvedAt).map((t) => t.level)); let clear = true, number = 0;
  const levels = TRACKS[track].levels.map((l) => {
    const tasks = TASKS[track].filter((t) => t.level === l.level).map((t) => { const r = by.get(t.id); return { id: t.id, title: t.title, number: ++number, solved: Boolean(r?.solvedAt), tried: Boolean(r?.tries), best: r?.solvedAt ? 100 : (r?.best ?? 0), first: Boolean(r?.solvedAt) && r!.tries === 1 }; });
    const done = tasks.filter((t) => t.solved).length, open = staff || clear || l.level <= reached, need = toOpenNext(tasks.length);
    clear = clear && done >= need;
    return { ...l, tasks, done, open, left: Math.max(0, need - done) };
  });
  const tasks = levels.flatMap((l) => l.tasks), next = levels.filter((l) => l.open).flatMap((l) => l.tasks.map((t) => ({ ...t, level: l.level }))).find((t) => !t.solved) ?? null;
  return { levels, next, solved: tasks.filter((t) => t.solved).length, total: tasks.length, first: tasks.filter((t) => t.first).length, points: levels.reduce((n, l) => n + l.done * l.points, 0), most: levels.reduce((n, l) => n + l.tasks.length * l.points, 0) };
}
export type Path = ReturnType<typeof pathOf>;
export async function dataPaths(user: Pick<ReadyUser, "id" | "role">) {
  const rows = await dataLabRows(user.id), staff = isStaffRole(user.role), sql = pathOf("sql", rows, staff), python = pathOf("python", rows, staff);
  return { sql, python, solved: sql.solved + python.solved, total: sql.total + python.total, points: sql.points + python.points, most: sql.most + python.most };
}

/** JavaScript and React each stand on their own, beside Web design. */
export const webPath = async (track: WebTrack, user: Pick<ReadyUser, "id" | "role">) => pathOf(track, await dataLabRows(user.id), isStaffRole(user.role));
/** The questions of the last level, by name. */
export const lastOf = (track: TrackId) => { const last = TRACKS[track].levels.length; return TASKS[track].filter((t) => t.level === last).map(({ id, title }) => ({ id, title })); };
/** How the finished app of a React question looks: its page once the model answer has run, drawn by `npm run practice:react -- --write`. */
export interface Goal { html: string; css: string }
export const goalOf = (id: string): Goal | null => { const t = REACT_TASKS.find((x) => x.id === id), html = (GOALS as Record<string, string>)[id]; return t && html ? { html, css: t.css } : null; };

/** For two people: SQL first, then pandas and charts, from the newest levels both have open, and new to both if there are enough. */
export function pickData(a: Rows, b: Rows, count: number, rand = Math.random) {
  const python = Math.floor(count / 2), done = (l: Rows) => new Set(l.filter((r) => r.solvedAt).map((r) => r.task)), [da, db] = [done(a), done(b)];
  return ([["sql", count - python], ["python", python]] as const).flatMap(([track, n]) => {
    const [pa, pb] = [pathOf(track, a, false), pathOf(track, b, false)], pool = pa.levels.filter((l, i) => l.open && pb.levels[i]!.open).slice(-2).flatMap((l) => l.tasks.map((t) => t.id));
    const mixed = pool.map((id) => ({ id, seen: Number(da.has(id)) + Number(db.has(id)), r: rand() })).sort((x, y) => x.seen - y.seen || x.r - y.r).slice(0, n).map((x) => x.id);
    return TASKS[track].filter((t) => mixed.includes(t.id)).map((t) => t.id);
  });
}
const dataRoom = (task: SqlTask | PythonTask) => ("kit" in task ? { kind: "sql" as const, task, setup: KITS[task.kit], tables: tablesOf(task.kit) } : { kind: "python" as const, task, file: DATASETS[task.dataset] });
const roomOf = (task: Task) => ("kit" in task || "dataset" in task ? dataRoom(task) : "goal" in task ? { kind: "react" as const, task, goal: goalOf(task.id)!.html } : { kind: "js" as const, task });
/** One question as a battle shows it. Battles have SQL and Python, but no JavaScript or React yet. */
export const battleData = (id: string) => { const t = findTask(id)?.task; return t && ("kit" in t || "dataset" in t) ? { id, title: t.title, ask: t.ask, starter: t.starter, room: dataRoom(t) } : null; };
export type BattleData = NonNullable<ReturnType<typeof battleData>>;

/** One question with everything its room needs, "closed" while its level is locked, or null when it doesn't exist. */
export async function openDataTask(user: ReadyUser, track: TrackId, id: string, homework = false) {
  const at = TASKS[track].findIndex((t) => t.id === id), task = TASKS[track][at];
  if (!task) return null;
  const [rows, mine] = await Promise.all([dataLabRows(user.id), DataLab.findById(dataLabId(user.id, id)).select("code review").lean<DataLabDoc>()]);
  const path = pathOf(track, rows, isStaffRole(user.role)), level = path.levels[task.level - 1]!;
  if (!level.open && !homework) return "closed" as const;
  const info = { id, track, title: task.title, ask: task.ask, hints: task.hints, number: at + 1, code: mine?.code || task.starter, starter: task.starter, review: mine?.review ?? null, level: { number: level.level, name: level.name, points: level.points, left: level.left, last: level.level === path.levels.length, read: level.read ?? null, tasks: level.tasks } };
  return { info, path: { points: path.points, most: path.most }, room: roomOf(task) };
}
export type DataTaskView = Exclude<Awaited<ReturnType<typeof openDataTask>>, null | "closed">;
