import "server-only";
import { cache } from "react";
import {
  ALL_DA_POINTS,
  DATA_TASKS,
  neededToUnlock,
  taskById,
  tasksFor,
  TRACKS,
  trackTotalPoints,
  type DataTask,
  type DataTrackId,
} from "@/lib/data-lab";
import { DataLab } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { DataLabDoc } from "@/lib/types";

export const dataLabId = (user: string, task: string) => `${user}:${task}`;
const mine = (user: string) => ({ _id: { $gte: `${user}:`, $lt: `${user};` } });

export const dataLabRows = cache(async (user: string) =>
  DataLab.find(mine(user)).select("track task points tries solvedAt at").lean<DataLabDoc[]>(),
);

export function levelOpenMap(track: DataTrackId, solvedIds: Set<string>, staff: boolean): Record<1 | 2 | 3 | 4, boolean> {
  const all = tasksFor(track);
  const byLevel = (lvl: 1 | 2 | 3 | 4) => all.filter((t) => t.level === lvl);
  const open: Record<1 | 2 | 3 | 4, boolean> = { 1: true, 2: false, 3: false, 4: false };
  let prevCleared = true;
  for (const lvl of [1, 2, 3, 4] as const) {
    const items = byLevel(lvl);
    const doneCount = items.filter((t) => solvedIds.has(t.id)).length;
    open[lvl] = staff || prevCleared || doneCount > 0;
    prevCleared = prevCleared && doneCount >= neededToUnlock(items.length);
  }
  return open;
}

export async function dataLabSummary(user: string) {
  const rows = await dataLabRows(user);
  const solvedIds = new Set(rows.filter((r) => r.solvedAt).map((r) => r.task));
  const statsFor = (track: DataTrackId) => {
    const items = tasksFor(track);
    const done = items.filter((t) => solvedIds.has(t.id));
    const points = done.reduce((s, t) => s + t.points, 0);
    return { solved: done.length, total: items.length, points, maxPoints: trackTotalPoints(track) };
  };
  const pandas = statsFor("pandas");
  const matplotlib = statsFor("matplotlib");
  return {
    solved: pandas.solved + matplotlib.solved,
    total: DATA_TASKS.length,
    points: pandas.points + matplotlib.points,
    maxPoints: ALL_DA_POINTS,
    pandas,
    matplotlib,
  };
}

export async function trackProgress(user: ReadyUser, track: DataTrackId) {
  const staff = user.role !== "student";
  const rows = await dataLabRows(user.id);
  const by = new Map(rows.map((r) => [r.task, r]));
  const solvedIds = new Set(rows.filter((r) => r.solvedAt).map((r) => r.task));
  const open = levelOpenMap(track, solvedIds, staff);
  const items = tasksFor(track);
  const spec = TRACKS[track];

  const levels = spec.levels.map((lvl) => {
    const tasks = items.filter((t) => t.level === lvl.level);
    const done = tasks.filter((t) => solvedIds.has(t.id)).length;
    const earned = tasks.filter((t) => solvedIds.has(t.id)).reduce((s, t) => s + t.points, 0);
    const max = tasks.reduce((s, t) => s + t.points, 0);
    return {
      ...lvl,
      open: open[lvl.level],
      done,
      total: tasks.length,
      needed: neededToUnlock(tasks.length),
      earned,
      max,
      tasks: tasks.map((t) => {
        const r = by.get(t.id);
        return {
          id: t.id,
          order: t.order,
          title: t.title,
          points: t.points,
          dataset: t.dataset,
          solved: Boolean(r?.solvedAt),
          tried: Boolean(r?.tries),
        };
      }),
    };
  });

  const points = levels.reduce((s, l) => s + l.earned, 0);
  const maxPoints = trackTotalPoints(track);
  const solved = items.filter((t) => solvedIds.has(t.id)).length;
  const highestOpen = ([4, 3, 2, 1] as const).find((l) => open[l]) ?? 1;
  const next: DataTask | null =
    items.find((t) => open[t.level] && !solvedIds.has(t.id)) ??
    null;

  return {
    track: spec,
    levels,
    points,
    maxPoints,
    solved,
    total: items.length,
    currentLevel: highestOpen,
    next: next ? { id: next.id, title: next.title, level: next.level, points: next.points } : null,
  };
}

export function nextDataTask(track: DataTrackId, currentId: string, solvedIds: Set<string>, staff: boolean) {
  const items = tasksFor(track);
  const open = levelOpenMap(track, solvedIds, staff);
  const at = items.findIndex((t) => t.id === currentId);
  const ordered = [...items.slice(at + 1), ...items.slice(0, at)];
  const next = ordered.find((t) => open[t.level] && !solvedIds.has(t.id)) ?? ordered.find((t) => open[t.level]) ?? null;
  return next ? { id: next.id, title: next.title, level: next.level, points: next.points } : null;
}

export async function openDataTask(user: ReadyUser, track: DataTrackId, id: string) {
  const task = taskById(id);
  if (!task || task.track !== track) return null;
  const staff = user.role !== "student";
  const rows = await dataLabRows(user.id);
  const solvedIds = new Set(rows.filter((r) => r.solvedAt).map((r) => r.task));
  const open = levelOpenMap(track, solvedIds, staff);
  if (!open[task.level]) return "closed" as const;

  const saved = await DataLab.findById(dataLabId(user.id, task.id)).select("code tries solvedAt points").lean<DataLabDoc>();
  const trackItems = tasksFor(track);
  const trackPoints = trackItems.filter((t) => solvedIds.has(t.id)).reduce((s, t) => s + t.points, 0);
  const levelTasks = trackItems.filter((t) => t.level === task.level);
  const levelSolved = levelTasks.filter((t) => solvedIds.has(t.id)).length;
  const levelNeeded = neededToUnlock(levelTasks.length);

  return {
    task,
    code: saved?.code || task.starter,
    solved: Boolean(saved?.solvedAt),
    tries: saved?.tries ?? 0,
    trackPoints,
    trackMaxPoints: trackTotalPoints(track),
    trackSolved: trackItems.filter((t) => solvedIds.has(t.id)).length,
    trackTotal: trackItems.length,
    levelSolved,
    levelTotal: levelTasks.length,
    levelLeftToUnlock: Math.max(0, levelNeeded - levelSolved),
    next: nextDataTask(track, task.id, solvedIds, staff),
    allTasks: trackItems.map((t) => ({
      id: t.id,
      order: t.order,
      level: t.level,
      title: t.title,
      points: t.points,
      solved: solvedIds.has(t.id),
      open: open[t.level],
    })),
  };
}
