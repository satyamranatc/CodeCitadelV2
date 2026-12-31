import "server-only";
import { connectDb } from "@/lib/db";
import { Batch, StudentPraise, User } from "@/lib/models";
import { prepareActivePraises, type ActivePraiseItem } from "@/lib/praise";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, StudentPraiseDoc, UserDoc } from "@/lib/types";

async function hydratePraises(docs: StudentPraiseDoc[], now: Date): Promise<ActivePraiseItem[]> {
  if (!docs.length) return [];
  const userIds = new Set<string>();
  const batchIds = new Set<string>();
  for (const d of docs) {
    userIds.add(String(d.student));
    userIds.add(String(d.teacher));
    batchIds.add(String(d.batch));
  }

  const [users, batches] = await Promise.all([
    User.find({ _id: { $in: [...userIds] } }).select("name photo").lean<Pick<UserDoc, "_id" | "name" | "photo">[]>(),
    Batch.find({ _id: { $in: [...batchIds] } }).select("name").lean<Pick<BatchDoc, "_id" | "name">[]>(),
  ]);

  const userById = new Map(users.map((u) => [String(u._id), u]));
  const batchById = new Map(batches.map((b) => [String(b._id), b]));

  const items: ActivePraiseItem[] = [];
  for (const d of docs) {
    const student = userById.get(String(d.student));
    const batch = batchById.get(String(d.batch));
    if (!student || !batch) continue;
    const teacher = userById.get(String(d.teacher));
    items.push({
      id: String(d._id),
      batchId: String(d.batch),
      batchName: batch.name,
      studentId: String(d.student),
      studentName: student.name,
      studentPhoto: student.photo,
      teacherId: String(d.teacher),
      teacherName: teacher?.name ?? "Teacher",
      teacherPhoto: teacher?.photo,
      comment: d.comment ?? "",
      createdAt: new Date(d.createdAt).toISOString(),
      expiresAt: new Date(d.expiresAt).toISOString(),
    });
  }

  return prepareActivePraises(items, now);
}

/** Active 24-hour praises inside one classroom, newest first. */
export async function activePraisesForClass(batchId: string): Promise<ActivePraiseItem[]> {
  await connectDb();
  const now = new Date();
  const docs = await StudentPraise.find({ batch: batchId, expiresAt: { $gt: now } })
    .sort({ createdAt: -1 })
    .limit(40)
    .lean<StudentPraiseDoc[]>();
  return hydratePraises(docs, now);
}

/**
 * Active 24-hour praises visible on the Home screen right-corner spotlight.
 * - Students see praises in their enrolled classes (plus any praise directed to them), with their own praise first.
 * - Teachers see praises in their classes (plus any praise they gave).
 * - Admins see active praises across classes.
 */
export async function activePraisesForHome(user: Pick<ReadyUser, "id" | "role">, classIds: readonly string[]): Promise<ActivePraiseItem[]> {
  await connectDb();
  const now = new Date();
  const filter = user.role === "admin"
    ? { expiresAt: { $gt: now } }
    : user.role === "teacher"
      ? {
          expiresAt: { $gt: now },
          $or: [...(classIds.length ? [{ batch: { $in: classIds } }] : []), { teacher: user.id }],
        }
      : {
          expiresAt: { $gt: now },
          $or: [...(classIds.length ? [{ batch: { $in: classIds } }] : []), { student: user.id }],
        };

  const docs = await StudentPraise.find(filter)
    .sort({ createdAt: -1 })
    .limit(30)
    .lean<StudentPraiseDoc[]>();

  const hydrated = await hydratePraises(docs, now);
  // Put the signed-in student's own praise first so Aethria cheers for them immediately.
  return hydrated.sort((a, b) => Number(b.studentId === user.id) - Number(a.studentId === user.id));
}
