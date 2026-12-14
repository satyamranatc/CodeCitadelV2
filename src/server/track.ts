import "server-only";
import { shiftDay } from "@/lib/labs";
import { dayKey } from "@/lib/format";
import { Batch } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc } from "@/lib/types";
import { labStudents } from "./labs";
import { logicStudents } from "./logic";

/** For teachers: what every student has practised, from Labs and the workbook together, with the quietest ones easy to find. */
export async function trackStudents(user: ReadyUser, classId?: string) {
  const classes = await Batch.find({ ...(user.role === "teacher" ? { teacherId: user.id } : {}), archivedAt: null }).select("name students").sort({ name: 1 }).lean<BatchDoc[]>();
  const [labs, logic] = await Promise.all([labStudents(user), logicStudents(user)]), solved = new Map(logic.map((l) => [l.id, l])), week = shiftDay(dayKey(new Date()), -6);
  const rows = labs.flatMap((p) => {
    const own = classes.filter((c) => c.students.some((s) => String(s) === p.id)), at = classId ? own.find((c) => String(c._id) === classId) : own[0];
    if (!at) return [];
    const l = solved.get(p.id), last = [p.last, l?.last && dayKey(l.last)].filter((d): d is string => Boolean(d)).sort().at(-1) ?? null;
    return [{ id: p.id, name: p.name, photo: p.photo, classId: String(at._id), className: own.map((c) => c.name).join(", "), seconds: p.seconds, days: p.days, solved: l?.solved ?? 0, week: l?.week ?? 0, stage: l?.stage ?? "", last, quiet: !last || last < week }];
  }).sort((a, b) => Number(b.quiet) - Number(a.quiet) || a.name.localeCompare(b.name));
  return { classes: classes.map((c) => ({ id: String(c._id), name: c.name })), rows };
}
