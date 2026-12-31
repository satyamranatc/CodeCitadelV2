import "server-only";
import { Types } from "mongoose";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import { Batch, Exam, StudentPraise, User } from "@/lib/models";
import { CHEERS_SHOWN, minePraiseFirst, prepareActivePraises, type ActivePraiseItem } from "@/lib/praise";
import { isStaff, type ReadyUser } from "@/lib/session";
import type { BatchDoc, ExamDoc, StudentPraiseDoc, UserDoc } from "@/lib/types";
import { apartFrom } from "./community";
import { bestTries } from "./leaderboard";

type Viewer = Pick<ReadyUser, "id" | "role">;
type Scores = { average: number; best: number; count: number };
const sum = (n: number[]): Scores | null => (n.length ? { average: Math.round(n.reduce((a, b) => a + b, 0) / n.length), best: Math.round(Math.max(...n)), count: n.length } : null);

/** Everybody's exam scores, counted as on the Leaderboard: the best try at each marked exam. They only decide the order, so classmates who open the page in the same minute share one count. */
const scoresOf = (students: string[], batches: string[]) => cached(`praise-scores:${[...students].sort().join()}:${[...batches].sort().join()}`, 60_000, async () => {
  const tries = await bestTries(students.map((s) => new Types.ObjectId(s)));
  const given = await Exam.find({ _id: { $in: [...new Set([...tries.values()].flatMap((m) => [...m.keys()]))] }, batches: { $in: batches } }).select("batches").lean<Pick<ExamDoc, "_id" | "batches">[]>();
  const inClass = new Map(batches.map((b) => [b, new Set(given.filter((e) => e.batches.some((x) => String(x) === b)).map((e) => String(e._id)))]));
  return new Map([...tries].flatMap(([s, m]) => batches.map((b) => [`${s}:${b}`, sum([...m].flatMap(([e, p]) => (inClass.get(b)!.has(e) ? [p] : []))) ?? sum([...m.values()])] as const)));
});

async function hydratePraises(docs: StudentPraiseDoc[], now: Date, viewer: Viewer): Promise<ActivePraiseItem[]> {
  if (!docs.length) return [];
  const staff = isStaff(viewer), apart = new Set(staff ? [] : await apartFrom(viewer.id));
  // Somebody the viewer has blocked, or was blocked by, stays out of their sight here too.
  const said = new Map(docs.map((d) => [String(d._id), (d.cheers ?? []).filter((c) => !apart.has(String(c.from))).sort((a, b) => +new Date(b.at) - +new Date(a.at))]));
  const students = [...new Set(docs.map((d) => String(d.student)))], batchIds = [...new Set(docs.map((d) => String(d.batch)))];
  const people = new Set([...students, ...docs.map((d) => String(d.teacher)), ...[...said.values()].flatMap((c) => c.slice(0, CHEERS_SHOWN).map((x) => String(x.from)))]);
  const [users, batches, scores] = await Promise.all([
    User.find({ _id: { $in: [...people] } }).select("name photo").lean<UserDoc[]>().then((u) => new Map(u.map((x) => [String(x._id), x]))),
    Batch.find({ _id: { $in: batchIds } }).select("name students").lean<BatchDoc[]>().then((b) => new Map(b.map((x) => [String(x._id), x]))),
    scoresOf(students, batchIds),
  ]);
  const items = docs.flatMap((d): ActivePraiseItem[] => {
    const studentId = String(d.student), batchId = String(d.batch), student = users.get(studentId), batch = batches.get(batchId), teacher = users.get(String(d.teacher));
    // A student who has left the class takes the shoutout along.
    if (!student || !batch?.students.some((s) => String(s) === studentId)) return [];
    const exams = scores.get(`${studentId}:${batchId}`), likes = (d.likes ?? []).map(String), cheers = said.get(String(d._id))!;
    return [{
      id: String(d._id), batchId, batchName: batch.name, studentId, studentName: student.name, studentPhoto: student.photo,
      teacherId: String(d.teacher), teacherName: teacher?.name ?? "Teacher", teacherPhoto: teacher?.photo, comment: d.comment ?? "", manualOrder: d.manualOrder ?? null,
      examAvgPercent: exams?.average ?? null, examBestPercent: exams?.best ?? null, examCount: exams?.count ?? 0,
      likeCount: likes.length, likedByMe: likes.includes(viewer.id), cheerCount: cheers.length,
      cheers: cheers.slice(0, CHEERS_SHOWN).map((c) => { const u = users.get(String(c.from)); return { fromId: String(c.from), fromName: u?.name ?? "Classmate", fromPhoto: u?.photo, text: c.text, at: new Date(c.at).toISOString() }; }),
      createdAt: new Date(d.createdAt).toISOString(), expiresAt: new Date(d.expiresAt).toISOString(),
    }];
  });
  const ranked = prepareActivePraises(items, now);
  // The marks have done their work once the order is made. They only travel on to a teacher.
  return staff ? ranked : ranked.map((p) => ({ ...p, examAvgPercent: null, examBestPercent: null, examCount: 0 }));
}

/** The shoutouts of the last 24 hours in one class, in the teacher's order or by exam average. */
export async function activePraisesForClass(batchId: string, viewer: Viewer): Promise<ActivePraiseItem[]> {
  await connectDb();
  const now = new Date();
  return hydratePraises(await StudentPraise.find({ batch: batchId, expiresAt: { $gt: now } }).sort({ createdAt: -1 }).limit(40).lean<StudentPraiseDoc[]>(), now, viewer);
}

/** The shoutouts on Home, from every class of the viewer. The Architect sees them all. */
export async function activePraisesForHome(user: Viewer, classIds: readonly string[]): Promise<ActivePraiseItem[]> {
  await connectDb();
  const now = new Date(), mine = user.role === "teacher" ? { teacher: user.id } : { student: user.id };
  const filter = { expiresAt: { $gt: now }, ...(user.role !== "admin" && { $or: [{ batch: { $in: classIds } }, mine] }) };
  return minePraiseFirst(await hydratePraises(await StudentPraise.find(filter).sort({ createdAt: -1 }).limit(30).lean<StudentPraiseDoc[]>(), now, user), user.id);
}
