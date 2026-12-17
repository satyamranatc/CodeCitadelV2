import "server-only";
import { cache } from "react";
import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { dayKey } from "@/lib/format";
import { COUNTS, PLAN_LANG, shiftDay, type LabDay as Day } from "@/lib/labs";
import { testsKey } from "@/lib/checks";
import { Batch, ClassPlan, Classwork, Lab, LabDay, Submission, User } from "@/lib/models";
import { requirePageUser, type ReadyUser } from "@/lib/session";
import type { BatchDoc, ClassPlanDoc, ClassworkDoc, LabDayDoc, LabDoc, SubmissionDoc, UserDoc } from "@/lib/types";
import { findClass } from "./classes";
import { inExam } from "./community";
import { dayState } from "./plan";

/** Everything of one person's: ids start with theirs, and ";" is the character after ":". */
const of = (user: string) => ({ $gte: `${user}:`, $lt: `${user};` });
export const labId = (user: ReadyUser, id: string) => `${user.id}:${id}`;

/** For pages: the person, or null while their exam runs, since Labs would work out the answers. */
export const openLabs = cache(async () => { const user = await requirePageUser(); await connectDb(); return (await inExam(user)) ? null : user; });

const view = ({ _id, seconds, runs, lines, langs }: LabDayDoc): Day => ({ day: _id.slice(-10), seconds, runs, lines, langs: langs ?? {} });
export const labDays = async (user: string) => (await LabDay.find({ _id: of(user) }).lean<LabDayDoc[]>()).map(view);
export async function labWork(user: ReadyUser) {
  const rows = await Lab.find({ _id: of(user.id) }).select("title lang seconds runs review.points updatedAt").sort({ updatedAt: -1 }).lean<LabDoc[]>();
  return rows.map((r) => ({ points: r.review?.points ?? null, id: r._id.split(":")[1]!, title: r.title, lang: r.lang, seconds: r.seconds, runs: r.runs, at: new Date(r.updatedAt).toISOString() }));
}
export async function labFor(user: ReadyUser, id: string) {
  const r = isValidObjectId(id) ? await Lab.findById(labId(user, id)).lean<LabDoc>() : null;
  return r && { id, title: r.title, lang: r.lang, files: r.files.map(({ name, content }) => ({ name, content })), task: r.task, review: r.review ?? null };
}

/** A coding problem from one of this student's classes, with nothing that gives an answer away. */
export async function labProblem(user: ReadyUser, workId: string) {
  if (user.role !== "student" || !isValidObjectId(workId)) return null;
  const w = await Classwork.findOne({ _id: workId, type: "assignment", status: "published", code: { $ne: null } }).lean<ClassworkDoc>(), found = w?.code && (await findClass(String(w.batch), user));
  if (!w?.code || !found) return null;
  const sub = await Submission.findOne({ classwork: workId, student: user.id }).select("status grade text check.passed").lean<SubmissionDoc>(), { lang, starter, tests } = w.code;
  return {
    classId: String(w.batch), workId, title: w.title, lang, starter, text: w.instructions, points: w.points, due: w.dueAt ? new Date(w.dueAt).toISOString() : null,
    closed: Boolean(w.dueAt && !w.allowLate && Date.now() > +new Date(w.dueAt)), tests: tests.map((t) => ({ input: t.hidden ? "" : t.input, output: t.hidden ? "" : t.output, hidden: t.hidden })),
    inputs: tests.map((t) => t.input), key: testsKey(tests), grade: sub?.status === "returned" ? sub.grade : null, handedIn: sub && sub.status !== "draft" ? sub.text : null,
  };
}
export type Problem = NonNullable<Awaited<ReturnType<typeof labProblem>>>;
/** Coding problems this student still has to solve, soonest first. */
export async function labProblems(user: ReadyUser) {
  if (user.role !== "student") return [];
  const classes = await Batch.find({ students: user.id, archivedAt: null }).select("name").lean<BatchDoc[]>();
  const work = await Classwork.find({ batch: { $in: classes.map((c) => c._id) }, type: "assignment", status: "published", code: { $ne: null } }).select("title batch dueAt allowLate points code.lang").sort({ createdAt: -1 }).limit(40).lean<ClassworkDoc[]>();
  const done = new Set((await Submission.find({ student: user.id, classwork: { $in: work.map((w) => w._id) }, status: { $ne: "draft" } }).select("classwork").lean<SubmissionDoc[]>()).map((s) => String(s.classwork)));
  const open = work.filter((w) => !done.has(String(w._id)) && !(w.dueAt && !w.allowLate && Date.now() > +new Date(w.dueAt)));
  return open.sort((a, b) => +(a.dueAt ?? Infinity) - +(b.dueAt ?? Infinity)).slice(0, 6).map((w) => ({ id: String(w._id), title: w.title, where: classes.find((c) => String(c._id) === String(w.batch))!.name, lang: w.code!.lang, points: w.points, due: w.dueAt }));
}

/** Coding problems already marked, newest first. */
export async function labMarked(user: ReadyUser) {
  if (user.role !== "student") return [];
  const subs = await Submission.find({ student: user.id, status: { $ne: "draft" }, "check.total": { $gt: 0 } }).select("classwork status grade check.passed check.total turnedInAt").sort({ turnedInAt: -1 }).limit(8).lean<SubmissionDoc[]>();
  const work = await Classwork.find({ _id: { $in: subs.map((s) => s.classwork) }, status: "published", code: { $ne: null } }).select("title points dueAt allowLate code.lang").lean<ClassworkDoc[]>(), by = new Map(work.map((w) => [String(w._id), w]));
  return subs.flatMap((s) => { const w = by.get(String(s.classwork)); return w ? [{ id: String(w._id), title: w.title, lang: w.code!.lang, points: w.points, grade: s.status === "returned" ? s.grade : null, passed: s.check!.passed, total: s.check!.total, closed: Boolean(w.dueAt && !w.allowLate && Date.now() > +new Date(w.dueAt)) }] : []; });
}

/** The "try at home" work from classes already taught, newest first. */
export async function labTasks(user: ReadyUser) {
  if (user.role !== "student") return [];
  const classes = await Batch.find({ students: user.id, archivedAt: null }).select("name").lean<BatchDoc[]>(), plans = await ClassPlan.find({ _id: { $in: classes.map((c) => c._id) }, key: { $in: Object.keys(PLAN_LANG) } }).lean<ClassPlanDoc[]>();
  return plans.flatMap((p) => p.days.filter((d) => d.practice && dayState(d) !== "todo").map((d) => ({ class: String(p._id), where: classes.find((c) => String(c._id) === String(p._id))!.name, day: String(d._id), title: d.title, text: d.practice, lang: PLAN_LANG[p.key]!, at: +new Date(d.startedAt ?? d.doneAt ?? 0), order: d.order })))
    .sort((a, b) => b.at - a.at || b.order - a.order).slice(0, 4);
}
/** One class's task, if this person belongs to the class. */
export async function labTask(user: ReadyUser, classId: string, day: string) {
  if (!(await findClass(classId, user))) return null;
  const plan = await ClassPlan.findById(classId).lean<ClassPlanDoc>(), d = plan?.days.find((x) => String(x._id) === day);
  return d?.practice && PLAN_LANG[plan!.key] ? { title: d.title, text: d.practice, lang: PLAN_LANG[plan!.key]! } : null;
}

/** For teachers: how each of their students has practised in the last 30 days. Their code stays private. */
export async function labStudents(user: ReadyUser) {
  const classes = await Batch.find({ ...(user.role === "teacher" ? { teacherId: user.id } : {}), archivedAt: null }).select("students").lean<BatchDoc[]>();
  const people = await User.find({ _id: { $in: [...new Set(classes.flatMap((c) => c.students.map(String)))].slice(0, 400) } }).select("name photo").lean<UserDoc[]>();
  const today = dayKey(new Date()), month = Array.from({ length: 30 }, (_, i) => shiftDay(today, -i));
  const rows = await LabDay.find({ _id: { $in: people.flatMap((p) => month.map((d) => `${p._id}:${d}`)) } }).lean<LabDayDoc[]>();
  const by = Map.groupBy(rows, (r) => r._id.slice(0, -11));
  return people.map((p) => {
    const own = (by.get(String(p._id)) ?? []).map(view), langs: Record<string, number> = {};
    for (const d of own) for (const [k, v] of Object.entries(d.langs)) langs[k] = (langs[k] ?? 0) + v;
    return { id: String(p._id), name: p.name, photo: p.photo, langs, seconds: own.reduce((n, d) => n + d.seconds, 0), runs: own.reduce((n, d) => n + d.runs, 0), lines: own.reduce((n, d) => n + d.lines, 0), days: own.filter((d) => d.seconds >= COUNTS).length, last: own.map((d) => d.day).sort().at(-1) ?? null, lang: Object.entries(langs).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null };
  }).sort((a, b) => b.seconds - a.seconds || a.name.localeCompare(b.name));
}

/** Never counts more time than has really passed since the last report, so a second tab or an edited request can't add any. */
export async function addTime(user: ReadyUser, t: { lang: string; seconds: number; runs: number; ok: number; lines: number; id?: string | undefined }) {
  const _id = `${user.id}:${dayKey(new Date())}`, n = (f: string) => ({ $ifNull: [`$${f}`, 0] });
  const passed = { $cond: [{ $ifNull: ["$at", false] }, { $add: [{ $divide: [{ $subtract: ["$$NOW", "$at"] }, 1000] }, 3] }, 90] };
  const before = await LabDay.findById(_id).select("seconds").lean<LabDayDoc>();
  const row = await LabDay.findOneAndUpdate({ _id }, [
    { $set: { add: { $floor: { $max: [0, { $min: [t.seconds, passed] }] } } } },
    { $set: { seconds: { $add: [n("seconds"), "$add"] }, lines: { $add: [n("lines"), { $min: [t.lines, "$add"] }] }, runs: { $add: [n("runs"), t.runs] }, ok: { $add: [n("ok"), t.ok] }, langs: { $mergeObjects: ["$langs", { [t.lang]: { $add: [n(`langs.${t.lang}`), "$add"] } }] }, at: "$$NOW" } },
    { $unset: "add" },
  ], { upsert: true, returnDocument: "after", updatePipeline: true }).lean<LabDayDoc>();
  const added = (row?.seconds ?? 0) - (before?.seconds ?? 0);
  if (t.id) await Lab.updateOne({ _id: labId(user, t.id) }, { $inc: { seconds: Math.min(t.seconds, Math.max(0, added)), runs: t.runs } }, { timestamps: false });
  return { today: row?.seconds ?? 0 };
}
