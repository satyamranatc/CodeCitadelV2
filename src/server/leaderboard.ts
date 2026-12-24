import "server-only";
import { Types } from "mongoose";
import { Attempt, AttemptArchive, Batch, DataLab, Design, Exam, LiveResponse, Solve, User } from "@/lib/models";
import { cached } from "@/lib/cached";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, ExamDoc, UserDoc } from "@/lib/types";
import { classScope } from "@/lib/rbac";
import { LOGIC_IDS } from "./logic";

export interface Standing { id: string; name: string; photo?: string; points: number; exams: number; /** Part of `exams`: practice exams they picked themselves. */ levels: number; examPoints: number; answered: number; /** Over the exams from teachers, as in the report card. */ average: number | null; live: number; practice: number; /** Part of `practice`: designs copied in HTML and CSS. */ designs: number; /** Part of `practice`: tasks solved in the Data Lab. */ tasks: number; rank: number }

/** Everyone who shares a class with the viewer, or a single class. Emails never leave the server. */
export async function leaderboard(user: ReadyUser, classId: string | undefined, month: boolean) {
  const classes = await Batch.find(classScope(user)).select("name students archivedAt").sort({ name: 1 }).lean<BatchDoc[]>();
  const scope = classes.filter((c) => (classId ? String(c._id) === classId : !c.archivedAt));
  const batches = scope.map((c) => c._id);
  // Counting a whole class reads every result and solved question, so classmates looking at the same time share one count.
  const rows = await cached(`board:${batches.join()}:${Boolean(classId)}:${month}`, 30_000, () => count(scope, batches, Boolean(classId), month));
  return { classes: classes.filter((c) => !c.archivedAt || String(c._id) === classId).map((c) => ({ id: String(c._id), name: c.name })), rows };
}

export interface Winner { id: string; name: string; photo?: string; points: number; rank: number }
/** The ten who earned the most in the last 30 days, in the whole institute. A quiet month shows the best of all time instead. */
export const winners = () => cached("winners", 5 * 60_000, async (): Promise<{ month: boolean; list: Winner[] }> => {
  const scope = await Batch.find({ archivedAt: null }).select("name students archivedAt").lean<BatchDoc[]>(), ids = scope.map((c) => c._id);
  const top = async (month: boolean) => (await count(scope, ids, false, month)).filter((r) => r.points > 0).slice(0, 10).map(({ id, name, photo, points, rank }) => ({ id, name, photo, points, rank }));
  const list = await top(true);
  return list.length >= 3 ? { month: true, list } : { month: false, list: await top(false) };
});

async function count(scope: BatchDoc[], batches: BatchDoc["_id"][], one: boolean, month: boolean): Promise<Standing[]> {
  const ids = [...new Set(scope.flatMap((c) => c.students.map(String)))].map((s) => new Types.ObjectId(s));
  const since = month ? new Date(Date.now() - 30 * 86_400_000) : new Date(0);
  const exams = await Exam.find({ status: { $ne: "draft" }, $or: [{ batches: { $in: batches } }, ...(one ? [] : [{ examType: "open" as const }])] }).select("selfPractice").lean<ExamDoc[]>(), self = new Set(exams.filter((e) => e.selfPractice).map((e) => String(e._id)));
  const match = { studentId: { $in: ids }, examId: { $in: exams.map((e) => e._id) }, status: { $ne: "in-progress" }, submittedAt: { $gte: since } };
  type Best = { _id: { s: Types.ObjectId; e: Types.ObjectId }; score: number; percentage: number };
  const group = [{ $match: match }, { $group: { _id: { s: "$studentId", e: "$examId" }, score: { $max: "$score" }, percentage: { $max: "$percentage" } } }] as const;
  const [a, b, live, solved, drawn, data, people] = await Promise.all([
    Attempt.aggregate<Best>([...group]), AttemptArchive.aggregate<Best>([...group]),
    LiveResponse.aggregate<{ _id: Types.ObjectId; points: number; n: number }>([{ $match: { student: { $in: ids }, batch: { $in: batches }, submittedAt: { $gte: since } } }, { $group: { _id: "$student", points: { $sum: "$marksEarned" }, n: { $sum: 1 } } }]),
    // A workbook question counts once, however many languages it was solved in.
    Solve.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { user: { $in: ids }, problem: { $in: LOGIC_IDS }, solvedAt: { $ne: null } } }, { $group: { _id: { u: "$user", p: "$problem" }, at: { $min: "$solvedAt" } } }, { $match: { at: { $gte: since } } }, { $group: { _id: "$_id.u", n: { $sum: 1 } } }]),
    Design.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { user: { $in: ids }, solvedAt: { $ne: null, $gte: since } } }, { $group: { _id: "$user", n: { $sum: 1 } } }]),
    DataLab.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: { user: { $in: ids }, solvedAt: { $ne: null, $gte: since } } }, { $group: { _id: "$user", n: { $sum: 1 } } }]),
    User.find({ _id: { $in: ids } }).select("name photo").lean<UserDoc[]>(),
  ]);
  const best = new Map<string, Best>();
  for (const r of [...a, ...b]) { const k = `${r._id.s}${r._id.e}`, old = best.get(k); if (!old || r.score > old.score) best.set(k, r); }
  const byPerson = Map.groupBy(best.values(), (x) => String(x._id.s)), liveOf = new Map(live.map((l) => [String(l._id), l])), solvedOf = new Map(solved.map((l) => [String(l._id), l.n])), drawnOf = new Map(drawn.map((l) => [String(l._id), l.n])), dataOf = new Map(data.map((l) => [String(l._id), l.n]));
  const rows = people.map((p) => {
    const id = String(p._id), own = byPerson.get(id) ?? [], given = own.filter((x) => !self.has(String(x._id.e))), said = liveOf.get(id), lv = said?.points ?? 0, designs = drawnOf.get(id) ?? 0, tasks = dataOf.get(id) ?? 0, practice = (solvedOf.get(id) ?? 0) + designs + tasks, tenth = (n: number) => Math.round(n * 10) / 10, examPoints = own.reduce((s, x) => s + x.score, 0);
    return { id, name: p.name, photo: p.photo, exams: own.length, levels: own.length - given.length, examPoints: tenth(examPoints), live: tenth(lv), answered: said?.n ?? 0, practice, designs, tasks, points: tenth(examPoints + lv + practice), average: given.length ? Math.round(given.reduce((s, x) => s + x.percentage, 0) / given.length) : null, rank: 0 };
  }).filter((r) => r.points > 0 || r.exams > 0).sort((x, y) => y.points - x.points || (y.average ?? 0) - (x.average ?? 0) || x.name.localeCompare(y.name));
  // Equal points share a rank.
  rows.forEach((r, i) => { r.rank = i && rows[i - 1]!.points === r.points ? rows[i - 1]!.rank : i + 1; });
  return rows;
}
