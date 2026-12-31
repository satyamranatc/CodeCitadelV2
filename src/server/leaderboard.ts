import "server-only";
import { Types } from "mongoose";
import { Attempt, AttemptArchive, Batch, Exam, User } from "@/lib/models";
import { cached } from "@/lib/cached";
import { dayKey } from "@/lib/format";
import { shiftDay } from "@/lib/labs";
import { countPoints, type Points } from "@/lib/points";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, ExamDoc, UserDoc } from "@/lib/types";
import { classScope, seesInstitute } from "@/lib/rbac";
import { workOf } from "./points";

export type Period = "all" | "month" | "week";
export const periodOf = (v: unknown): Period => (v === "month" || v === "week" ? v : "all");
/** The first day that counts, today included. */
const firstDay = (p: Period) => (p === "all" ? "" : shiftDay(dayKey(new Date()), p === "month" ? -29 : -6));
/** One person's place, and everything their points are made of. Exams stand beside the points and are never part of them. */
export interface Standing extends Omit<Points, "total"> { id: string; name: string; photo?: string; rank: number; points: number; /** Exams from teachers that are marked, and their average, as in the report card. */ exams: number; average: number | null; /** The same as `solved`, by the name older phone apps know. */ practice: number }

/** Everyone who shares a class with the viewer, or a single class. Emails never leave the server. */
export async function leaderboard(user: ReadyUser, classId: string | undefined, period: Period) {
  const classes = await Batch.find(classScope(user)).select("name students archivedAt").sort({ name: 1 }).lean<BatchDoc[]>();
  const scope = classes.filter((c) => (classId ? String(c._id) === classId : !c.archivedAt)), whole = !classId && seesInstitute(user);
  // Someone who is between two classes still sees their own points.
  const ids = new Set(scope.flatMap((c) => c.students.map(String))), alone = !classId && user.role === "student" && !ids.has(user.id);
  if (alone) ids.add(user.id);
  // Counting a whole class reads everything they solved, so classmates looking at the same time share one count.
  const rows = await cached(`board:${whole ? "institute" : alone ? user.id : scope.map((c) => c._id).join()}:${period}`, 30_000, async () => count(whole ? await everyone(ids) : [...ids], firstDay(period)));
  return { classes: classes.filter((c) => !c.archivedAt || String(c._id) === classId).map((c) => ({ id: String(c._id), name: c.name })), rows };
}
/** Every student, also the ones whose class has ended or who haven't joined one yet. */
const everyone = async (known: Iterable<string>) => [...new Set([...known, ...(await User.find({ role: "student" }).select("_id").lean<UserDoc[]>()).map((u) => String(u._id))])];

export interface Winner { id: string; name: string; photo?: string; points: number; rank: number }
/** The ten who earned the most in the last 30 days, in the whole institute. A quiet month shows the best of all time instead. */
export const winners = () => cached("winners", 5 * 60_000, async (): Promise<{ month: boolean; list: Winner[] }> => {
  const ids = await everyone([]), top = async (period: Period) => (await count(ids, firstDay(period))).slice(0, 10).map(({ id, name, photo, points, rank }) => ({ id, name, photo, points, rank }));
  const list = await top("month");
  return list.length >= 3 ? { month: true, list } : { month: false, list: await top("all") };
});

/** The best try at each marked exam from a teacher, by student and then by exam, also when the exam itself was removed later. */
export async function bestTries(ids: Types.ObjectId[], from = "") {
  const own = (await Exam.find({ selfPractice: true }).select("_id").lean<ExamDoc[]>()).map((e) => e._id);
  type Best = { _id: { s: Types.ObjectId; e: Types.ObjectId }; percentage: number };
  const best = [{ $match: { studentId: { $in: ids }, examId: { $nin: own }, status: { $ne: "in-progress" }, "answers.needsReview": { $ne: true }, ...(from && { submittedAt: { $gte: new Date(`${from}T00:00:00+05:30`) } }) } }, { $group: { _id: { s: "$studentId", e: "$examId" }, percentage: { $max: "$percentage" } } }];
  const all = new Map<string, Map<string, number>>();
  for (const { _id, percentage } of (await Promise.all([Attempt.aggregate<Best>(best), AttemptArchive.aggregate<Best>(best)])).flat()) { const s = String(_id.s), e = String(_id.e); if (!all.has(s)) all.set(s, new Map()); all.get(s)!.set(e, Math.max(percentage, all.get(s)!.get(e) ?? 0)); }
  return all;
}
/** Their average, one number for each student. */
const examsOf = async (ids: Types.ObjectId[], from: string) => new Map([...(await bestTries(ids, from))].map(([s, m]) => [s, { exams: m.size, average: Math.round([...m.values()].reduce((a, b) => a + b, 0) / m.size) }]));
async function count(people: string[], from: string): Promise<Standing[]> {
  const ids = people.map((s) => new Types.ObjectId(s)), [work, exams, names] = await Promise.all([workOf(people, from), examsOf(ids, from), User.find({ _id: { $in: ids } }).select("name photo").lean<UserDoc[]>()]);
  const rows = names.map((u) => { const id = String(u._id), { total, ...p } = countPoints(work.get(id)!), e = exams.get(id); return { ...p, points: total, id, name: u.name, photo: u.photo, rank: 0, exams: e?.exams ?? 0, average: e?.average ?? null, practice: p.solved }; })
    // Equal points: whoever earned more of them by solving questions goes first.
    .filter((r) => r.points > 0).sort((x, y) => y.points - x.points || y.questions - x.questions || x.name.localeCompare(y.name));
  // Equal points share a rank.
  rows.forEach((r, i) => { r.rank = i && rows[i - 1]!.points === r.points ? rows[i - 1]!.rank : i + 1; });
  return rows;
}
