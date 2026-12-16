"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError } from "@/lib/action";
import { neededToUnlock, taskById, tasksFor } from "@/lib/data-lab";
import { DataLab } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import type { ReadyUser } from "@/lib/session";
import { inExam } from "../community";
import { dataLabId, dataLabRows, levelOpenMap, nextDataTask } from "../data-lab";
import { refuseLocked } from "../unlock";

const EVERYONE = ["student", "teacher", "admin"] as const;

async function ready(user: ReadyUser, taskId: string) {
  const task = taskById(taskId);
  if (!task) throw new UserError("This Data Lab question no longer exists.");
  if (await inExam(user)) throw new UserError("Practice is closed during your exam.");
  await refuseLocked(user);
  const rows = await dataLabRows(user.id);
  const solvedIds = new Set(rows.filter((r) => r.solvedAt).map((r) => r.task));
  const open = levelOpenMap(task.track, solvedIds, user.role !== "student");
  if (!open[task.level]) throw new UserError(`Complete Level ${task.level - 1} first to unlock this level.`);
  return { task, rows, solvedIds };
}

export async function saveDataLabCode(input: unknown) {
  return run(
    [...EVERYONE],
    z.object({ taskId: z.string().max(60), code: z.string().max(30_000) }),
    input,
    async (d, user) => {
      await rateLimit("datalab-save", user.id, 300, 600);
      const { task } = await ready(user, d.taskId);
      await DataLab.updateOne(
        { _id: dataLabId(user.id, task.id) },
        {
          $set: { code: d.code, at: new Date() },
          $setOnInsert: { user: user.id, track: task.track, task: task.id, points: 0, tries: 0, solvedAt: null },
        },
        { upsert: true },
      );
    },
  );
}

export async function submitDataLab(input: unknown) {
  return run(
    [...EVERYONE],
    z.object({ taskId: z.string().max(60), code: z.string().max(30_000), passed: z.boolean() }),
    input,
    async (d, user) => {
      await rateLimit("datalab-check", user.id, 150, 600);
      const { task, rows, solvedIds } = await ready(user, d.taskId);
      const _id = dataLabId(user.id, task.id);
      const existing = rows.find((r) => r._id === _id);
      const wasSolved = Boolean(existing?.solvedAt);
      const isNew = d.passed && !wasSolved;
      const now = new Date();

      await DataLab.updateOne(
        { _id },
        {
          $set: {
            code: d.code,
            at: now,
            ...(isNew ? { solvedAt: now, points: task.points } : {}),
          },
          $inc: { tries: wasSolved ? 0 : 1 },
          $setOnInsert: {
            user: user.id,
            track: task.track,
            task: task.id,
            ...(isNew ? {} : { solvedAt: null, points: 0 }),
          },
        },
        { upsert: true },
      );

      if (isNew) {
        solvedIds.add(task.id);
        revalidatePath("/problems");
        revalidatePath("/data-lab");
        revalidatePath(`/data-lab/${task.track}`);
      }

      const trackItems = tasksFor(task.track);
      const trackPoints = trackItems.filter((t) => solvedIds.has(t.id)).reduce((s, t) => s + t.points, 0);
      const levelTasks = trackItems.filter((t) => t.level === task.level);
      const levelSolved = levelTasks.filter((t) => solvedIds.has(t.id)).length;
      const leftToUnlock = Math.max(0, neededToUnlock(levelTasks.length) - levelSolved);
      const unlockedNext = isNew && task.level < 4 && levelSolved === neededToUnlock(levelTasks.length);

      return {
        data: {
          passed: d.passed,
          isNew,
          pointsAwarded: isNew ? task.points : 0,
          trackPoints,
          leftToUnlock,
          unlockedNext,
          next: nextDataTask(task.track, task.id, solvedIds, user.role !== "student"),
        },
      };
    },
  );
}
