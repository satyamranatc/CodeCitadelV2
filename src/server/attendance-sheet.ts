import "server-only";
import { bySheetOrder, isMonth, lastDay, monthOf, sheetClass, usualStart, type MonthSheet, type SheetRegister } from "@/lib/attendance-sheet";
import { dayKey } from "@/lib/format";
import { Batch, Register, User } from "@/lib/models";
import { classScope, isStaffRole } from "@/lib/rbac";
import { ForbiddenError, type ReadyUser } from "@/lib/session";
import type { BatchDoc, RegisterDoc, UserDoc } from "@/lib/types";
import { dayOf, registerId } from "./attendance";

type Class = Pick<BatchDoc, "_id" | "name" | "teacherId" | "students" | "slots" | "createdAt">;
/**
 * The classes this person's sheet is made from: every class for The Architect and management, their own for a teacher, and never anything for a student.
 * One class can be asked for even after it was archived.
 */
export async function sheetClasses(user: ReadyUser, ask: { teacher?: string; cls?: string } = {}) {
  if (!isStaffRole(user.role)) throw new ForbiddenError("You don't have access to do that.");
  const id = (v?: string) => (v && /^[a-f\d]{24}$/i.test(v) ? v : "000000000000000000000000");
  return Batch.find({ ...(ask.cls ? { _id: id(ask.cls) } : { archivedAt: null }), ...(ask.teacher ? { teacherId: id(ask.teacher) } : {}), ...classScope(user) }).select("name teacherId students slots createdAt").lean<Class[]>();
}

/** One month, or without a month every month that has attendance, newest first. A class that had nothing to show in an old month is left out of it. */
export async function attendanceSheets(classes: Class[], month: string | null, now = new Date()): Promise<MonthSheet[]> {
  if (!classes.length || (month !== null && !isMonth(month))) return [];
  const id = (c: Class) => String(c._id), rows = await Register.find({ $or: classes.map((c) => ({ _id: { $gte: registerId(id(c), month ? `${month}-01` : ""), $lte: registerId(id(c), month ? lastDay(month) : "~") } })) }).sort({ _id: 1 }).lean<RegisterDoc[]>();
  const people = new Map((await User.find({ _id: { $in: [...new Set([...classes.flatMap((c) => [String(c.teacherId), ...c.students.map(String)]), ...rows.flatMap((r) => r.marks.map((m) => String(m.student)))])] } }).select("name rollNumber").lean<UserDoc[]>()).map((u) => [String(u._id), { id: String(u._id), name: u.name, roll: u.rollNumber ?? "" }]));
  const byClass = Map.groupBy(rows, (r) => r._id.slice(0, -11)), current = monthOf(dayKey(now)), months = month ? [month] : [...new Set(rows.map((r) => monthOf(dayOf(r))))].sort().reverse();
  return months.map((m) => ({ month: m, classes: classes.flatMap((c) => {
    const own: SheetRegister[] = (byClass.get(id(c).toLowerCase()) ?? []).filter((r) => monthOf(dayOf(r)) === m).map((r) => ({ day: dayOf(r), held: r.held, kind: r.kind, marks: r.marks.map((x) => ({ student: String(x.student), mark: x.mark })) }));
    if (!own.length && (m !== current || !c.students.length)) return [];
    // Someone who has left the class since keeps their row in the months they came.
    const names = [...new Set([...c.students.map(String), ...own.flatMap((r) => r.marks.map((x) => x.student))])].flatMap((s) => people.get(s) ?? []).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    return [sheetClass({ id: id(c), name: c.name, teacher: people.get(String(c.teacherId))?.name ?? "", start: usualStart(c.slots) }, m, names, own)];
  }).sort(bySheetOrder) }));
}
