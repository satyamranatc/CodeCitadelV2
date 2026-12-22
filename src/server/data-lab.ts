import "server-only";
import { cache } from "react";
import { toOpenNext, TRACKS, type PythonTask, type SqlTask, type TrackId } from "@/lib/data-lab";
import { DATASETS } from "@/lib/data-lab/datasets";
import { KITS, tablesOf } from "@/lib/data-lab/kits";
import { PYTHON_TASKS } from "@/lib/data-lab/python-tasks";
import { SQL_TASKS } from "@/lib/data-lab/sql-tasks";
import { DataLab } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { DataLabDoc } from "@/lib/types";
import { isStaffRole } from "@/lib/rbac";

const TASKS: Record<TrackId, (SqlTask | PythonTask)[]> = { sql: SQL_TASKS, python: PYTHON_TASKS };
const ALL = (Object.keys(TASKS) as TrackId[]).flatMap((track) => TASKS[track].map((task) => ({ track, task })));
export const findTask = (id: string) => ALL.find((x) => x.task.id === id) ?? null;
/** For the homework picker: every level with its questions, without the hints or the checks. */
export const dataLevels = (track: TrackId) => TRACKS[track].levels.map((l) => ({ name: `Level ${l.level}: ${l.name}`, items: TASKS[track].filter((t) => t.level === l.level).map(({ id, title, ask }) => ({ id, title, ask })) }));
export const pointsOf = (track: TrackId, level: number) => TRACKS[track].levels[level - 1]!.points;
/** How many checks a question has, so a browser can't send fewer. Every SQL question also has to run, and an answer is compared in two or three ways. */
export const checkCount = (t: SqlTask | PythonTask) => ("kit" in t ? 1 + t.checks.length + (t.want ? (t.ordered ? 3 : 2) : 0) : (t.check.match(/"label":/g) ?? []).length);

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

/** One question with everything its room needs, "closed" while its level is locked, or null when it doesn't exist. */
export async function openDataTask(user: ReadyUser, track: TrackId, id: string, homework = false) {
  const at = TASKS[track].findIndex((t) => t.id === id), task = TASKS[track][at];
  if (!task) return null;
  const [rows, mine] = await Promise.all([dataLabRows(user.id), DataLab.findById(dataLabId(user.id, id)).select("code review").lean<DataLabDoc>()]);
  const path = pathOf(track, rows, isStaffRole(user.role)), level = path.levels[task.level - 1]!;
  if (!level.open && !homework) return "closed" as const;
  const info = { id, track, title: task.title, ask: task.ask, hints: task.hints, number: at + 1, code: mine?.code || task.starter, starter: task.starter, review: mine?.review ?? null, level: { number: level.level, name: level.name, points: level.points, left: level.left, last: level.level === path.levels.length, read: level.read ?? null, tasks: level.tasks } };
  return { info, path: { points: path.points, most: path.most }, room: "kit" in task ? { kind: "sql" as const, task, setup: KITS[task.kit], tables: tablesOf(task.kit) } : { kind: "python" as const, task, file: DATASETS[task.dataset] } };
}
export type DataTaskView = Exclude<Awaited<ReturnType<typeof openDataTask>>, null | "closed">;
