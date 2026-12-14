import "server-only";
import { readSheetKey } from "@/lib/app-token";
import { Batch, User } from "@/lib/models";
import { ownsSheet } from "@/lib/sheet-owner";
import { AuthError, toSession } from "@/lib/session";
import type { BatchDoc, UserDoc } from "@/lib/types";

/** The classes this key's owner teaches, for their own Attendance Sheet app. Names and timings only: no emails, marks or other teachers' classes. */
export async function classesForSheet(key: string) {
  const row = key ? await readSheetKey(key) : null;
  const owner = row && (await User.findById(row.user).lean<UserDoc>());
  if (!owner || !ownsSheet(toSession(owner, row.verified))) throw new AuthError("This key doesn't work any more. Make a new one in CodeCitadel, under Settings.");
  const batches = await Batch.find({ teacherId: owner._id, archivedAt: null }).select("name section slots students createdAt").sort({ name: 1 }).lean<BatchDoc[]>();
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
