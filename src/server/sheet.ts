import "server-only";
import { UserError } from "@/lib/action";
import { readSheetKey } from "@/lib/app-token";
import { isMonth, lastDay } from "@/lib/attendance-sheet";
import { Batch, Register, User } from "@/lib/models";
import { ownsSheet } from "@/lib/sheet-owner";
import { AuthError, toSession } from "@/lib/session";
import type { BatchDoc, RegisterDoc, UserDoc } from "@/lib/types";
import { dayOf, registerId } from "./attendance";

/** Whose key this is. Only The Architect's opens anything, and it stops the moment that account is no longer The Architect. */
async function ownerOf(key: string) {
  const row = key ? await readSheetKey(key) : null;
  const owner = row && (await User.findById(row.user).lean<UserDoc>());
  if (!owner || !ownsSheet(toSession(owner, row.verified))) throw new AuthError("This key doesn't work any more. Make a new one in CodeCitadel, under Settings.");
  return owner;
}

/** The classes this key's owner teaches, for their own Attendance Sheet app. Names and timings only: no emails, results or other teachers' classes. */
export async function classesForSheet(key: string) {
  const owner = await ownerOf(key), batches = await Batch.find({ teacherId: owner._id, archivedAt: null }).select("name section slots students createdAt").sort({ name: 1 }).lean<BatchDoc[]>();
  const people = await User.find({ _id: { $in: batches.flatMap((b) => b.students) } }).select("name").lean<UserDoc[]>();
  const nameOf = new Map(people.map((p) => [String(p._id), p.name]));
  return {
    owner: owner.name,
    classes: batches.map((b) => ({
      id: String(b._id), name: b.name, section: b.section ?? "", startedOn: b.createdAt ?? null,
      slots: (b.slots ?? []).map(({ day, start, end }) => ({ day, start, end })),
      students: b.students.flatMap((s) => { const name = nameOf.get(String(s)); return name ? [{ id: String(s), name }] : []; }).sort((x, y) => x.name.localeCompare(y.name)),
    })),
  };
}

/** One month of attendance in the same classes: each day a class was held, and each student's mark on it. Days with "no class" are left out, and so is whoever has no mark, because that isn't an absence. */
export async function attendanceForSheet(key: string, month: string) {
  const owner = await ownerOf(key); if (!isMonth(month)) throw new UserError("Choose a month.");
  const ids = (await Batch.find({ teacherId: owner._id, archivedAt: null }).select("_id").lean<Pick<BatchDoc, "_id">[]>()).map((b) => String(b._id));
  const rows = ids.length ? await Register.find({ $or: ids.map((id) => ({ _id: { $gte: registerId(id, `${month}-01`), $lte: registerId(id, lastDay(month)) } })), held: true }).sort({ _id: 1 }).lean<RegisterDoc[]>() : [];
  const byClass = Map.groupBy(rows, (r) => r._id.slice(0, -11));
  return { owner: owner.name, month, classes: ids.map((id) => ({ id, days: (byClass.get(id) ?? []).map((r) => ({ day: dayOf(r), kind: r.kind ?? "class", marks: r.marks.map((m) => ({ student: String(m.student), mark: m.mark })) })) })) };
}
