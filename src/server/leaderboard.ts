import "server-only";
import { Types } from "mongoose";
import { Attempt, AttemptArchive, Batch, Exam, LiveResponse, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, ExamDoc, UserDoc } from "@/lib/types";

export interface Standing { id: string; name: string; photo?: string; points: number; exams: number; average: number | null; live: number; rank: number }

/** Everyone who shares a class with the viewer, or a single class. Emails never leave the server. */
export async function leaderboard(user: ReadyUser, classId: string | undefined, month: boolean) {
  const classes = await Batch.find(user.role === "admin" ? {} : user.role === "teacher" ? { teacherId: user.id } : { students: user.id }).select("name students archivedAt").sort({ name: 1 }).lean<BatchDoc[]>();
  const scope = classes.filter((c) => (classId ? String(c._id) === classId : !c.archivedAt));
  const ids = [...new Set(scope.flatMap((c) => c.students.map(String)))].map((s) => new Types.ObjectId(s)), batches = scope.map((c) => c._id);
  const since = month ? new Date(Date.now() - 30 * 86_400_000) : new Date(0);
  const exams = await Exam.find({ status: { $ne: "draft" }, $or: [{ batches: { $in: batches } }, ...(classId ? [] : [{ examType: "open" as const }])] }).select("_id").lean<ExamDoc[]>();
  const match = { studentId: { $in: ids }, examId: { $in: exams.map((e) => e._id) }, status: { $ne: "in-progress" }, submittedAt: { $gte: since } };
  type Best = { _id: { s: Types.ObjectId; e: Types.ObjectId }; score: number; percentage: number };
  const group = [{ $match: match }, { $group: { _id: { s: "$studentId", e: "$examId" }, score: { $max: "$score" }, percentage: { $max: "$percentage" } } }] as const;
  const [a, b, live, people] = await Promise.all([
    Attempt.aggregate<Best>([...group]), AttemptArchive.aggregate<Best>([...group]),
    LiveResponse.aggregate<{ _id: Types.ObjectId; points: number }>([{ $match: { student: { $in: ids }, batch: { $in: batches }, submittedAt: { $gte: since } } }, { $group: { _id: "$student", points: { $sum: "$marksEarned" } } }]),
    User.find({ _id: { $in: ids } }).select("name photo").lean<UserDoc[]>(),
  ]);
  const best = new Map<string, Best>();
  for (const r of [...a, ...b]) { const k = `${r._id.s}${r._id.e}`, old = best.get(k); if (!old || r.score > old.score) best.set(k, r); }
  const rows = people.map((p) => {
    const id = String(p._id), own = [...best.values()].filter((x) => String(x._id.s) === id), lv = live.find((l) => String(l._id) === id)?.points ?? 0;
    return { id, name: p.name, photo: p.photo, exams: own.length, live: lv, points: Math.round((own.reduce((s, x) => s + x.score, 0) + lv) * 10) / 10, average: own.length ? Math.round(own.reduce((s, x) => s + x.percentage, 0) / own.length) : null, rank: 0 };
  }).filter((r) => r.points > 0 || r.exams > 0).sort((x, y) => y.points - x.points || (y.average ?? 0) - (x.average ?? 0) || x.name.localeCompare(y.name));
  // Equal points share a rank.
  rows.forEach((r, i) => { r.rank = i && rows[i - 1]!.points === r.points ? rows[i - 1]!.rank : i + 1; });
  return { classes: classes.filter((c) => !c.archivedAt || String(c._id) === classId).map((c) => ({ id: String(c._id), name: c.name })), rows: rows as Standing[] };
}
