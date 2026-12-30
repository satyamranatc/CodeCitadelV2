import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { UserError } from "@/lib/action";
import { adminEmails } from "@/lib/admins";
import { scheduleOf, sortBySchedule } from "@/lib/attendance";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import { Batch, LiveSession, Subject, User } from "@/lib/models";
import { can, classScope, isLearnerRole, seesInstitute } from "@/lib/rbac";
import { wholeSubject } from "@/lib/whole-subject";
import type { ReadyUser } from "@/lib/session";
import { classesOf, facesOf } from "./once";
import { planProgress } from "./plan";
import type { BatchDoc, Id, LiveSessionDoc, SubjectDoc, UserDoc } from "@/lib/types";

export const IDLE_LIMIT_MS = 90 * 60_000;
/** A live class with nobody in it, not even the teacher, ends by itself after this long. Slow internet, a reload or a phone that sleeps is over sooner. */
export const EMPTY_MS = 10 * 60_000;
/** The live classes that still go on. One that ran out may lie there until somebody looks, and it is no longer live. */
export const stillLive = (now = Date.now()) => ({ status: "live" as const, lastActivityAt: { $gt: new Date(now - IDLE_LIMIT_MS) }, emptyAt: { $not: { $lte: new Date(now) } } });

export type ClassDoc = Omit<BatchDoc, "studentProgress">;

/**
 * The one place that decides who may see or run a classroom. `canTeach` changes things: the class's own teacher and The Architect.
 * `looking` is management: they read who is in a class and how it goes, and change nothing.
 */
export async function findClass(id: string, user: ReadyUser) {
  if (!isValidObjectId(id)) return null;
  await connectDb();
  // Progress holds every student's submitted work, so only the syllabus page asks for it.
  const batch = await Batch.findById(id).select("-studentProgress").lean<ClassDoc>();
  if (!batch) return null;
  const canTeach = user.role === "admin" || (can(user, "classes:manage") && String(batch.teacherId) === user.id);
  const isMember = batch.students.some((s) => String(s) === user.id), looking = !canTeach && !isMember && seesInstitute(user);
  return canTeach || isMember || looking ? { batch, canTeach, looking } : null;
}
/** For the live class screen, which asks often: only the membership fields, at most 20 seconds old. */
export async function liveAccess(id: string, user: ReadyUser) {
  if (!isValidObjectId(id)) throw new UserError("You're not a member of that class.");
  const batch = await cached(`members:${id}`, 20_000, () => Batch.findById(id).select("teacherId students").lean<BatchDoc>().exec());
  const canTeach = Boolean(batch) && (user.role === "admin" || (can(user, "classes:manage") && String(batch!.teacherId) === user.id));
  if (!canTeach && !batch?.students.some((s) => String(s) === user.id)) throw new UserError("You're not a member of that class.");
  return { canTeach };
}
const pageClass = cache(findClass);
/** Remembered for one page view, because the class layout and the page inside it both ask. A page that management may read says so with `look`. */
export async function classForPage(id: string, user: ReadyUser, look = false) {
  const found = (await pageClass(id, user)) ?? notFound();
  if (found.looking && !look) redirect(`/classes/${id}/people`);
  return found;
}
/** Call only after classForPage has let this person in. */
export const progressIn = async (id: Id) => (await Batch.findById(id).select("studentProgress").lean<BatchDoc>())?.studentProgress ?? [];
export async function classForAction(id: string, user: ReadyUser, teach = false) {
  const found = await findClass(id, user);
  if (!found || found.looking) throw new UserError("You're not a member of that class.");
  if (teach && !found.canTeach) throw new UserError("Only the class teacher can do that.");
  return found;
}

export async function listClasses(user: ReadyUser, archived = false) {
  await connectDb();
  const student = isLearnerRole(user.role), who = classScope(user);
  // Matching null also finds classes from the original site, which have no archivedAt field.
  const batches = student ? (await classesOf(user.id)).filter((b) => Boolean(b.archivedAt) === archived) : await Batch.find({ ...who, archivedAt: archived ? { $ne: null } : null })
    .select("name code teacherId subjectId students section room slots autoRoll archivedAt createdAt")
    .sort({ createdAt: -1 }).lean<BatchDoc[]>();
  // Everything that only needs the classes is asked for at once, so a home page waits for two trips instead of three.
  // Classmates share the parts that are the same for all of them. Staff always read afresh, because they may have just changed them.
  const ids = batches.map((b) => b._id), key = ids.join(), share = <T,>(name: string, ms: number, load: () => Promise<T>) => (student ? cached(`${name}:${key}`, ms, load) : load());
  const [teacherOf, subjects, plans, live] = await Promise.all([
    facesOf(batches.map((b) => b.teacherId)),
    share("subjects", 60_000, () => Subject.find({ _id: { $in: batches.flatMap((b) => b.subjectId ?? []) } }).select("name").lean<SubjectDoc[]>().exec()),
    share("plans", 10_000, () => planProgress(ids)),
    share("live", 5000, () => LiveSession.find({ batch: { $in: ids }, ...stillLive() } as object).select("batch").lean<LiveSessionDoc[]>().exec()),
  ]);
  const subjectName = new Map(subjects.map((s) => [String(s._id), s.name])), liveIds = new Set(live.map((s) => String(s.batch)));
  const now = new Date();
  const cards = batches.map((b) => {
    const teacher = teacherOf.get(String(b.teacherId));
    const slots = (b.slots ?? []).map(({ day, start, end }) => ({ day, start, end }));
    const isLive = liveIds.has(String(b._id));
    const sched = scheduleOf(slots, now, isLive);
    return {
      id: String(b._id), name: b.name, code: b.code, section: b.section ?? "", room: b.room ?? "",
      teacherId: String(b.teacherId), teacher: teacher?.name ?? "Teacher", teacherPhoto: teacher?.photo, subject: subjectName.get(String(b.subjectId)) ?? "", students: b.students.length, live: isLive, plan: plans.get(String(b._id)) ?? null,
      slots, /** Attendance takes itself. */ autoRoll: b.autoRoll !== false, scheduleLabel: sched.label, scheduleBucket: sched.bucket,
    };
  });
  return sortBySchedule(cards, now);
}
export type ClassCard = Awaited<ReturnType<typeof listClasses>>[number];

export async function subjectOf(batch: Pick<BatchDoc, "subjectId">) {
  const s = batch.subjectId ? await Subject.findById(batch.subjectId as Id).lean<SubjectDoc>() : null;
  return s && wholeSubject(s);
}
/** Who a class can be given to. */
export const teacherOptions = async () => {
  await connectDb();
  const all = await User.find({ $or: [{ role: "teacher", isApproved: true }, { role: "admin" }, { email: { $in: adminEmails() } }] }).select("name email").sort({ name: 1 }).lean<UserDoc[]>();
  return all.map((u) => ({ id: String(u._id), name: `${u.name || u.email} (${u.email})` }));
};
export const subjectOptions = async () => {
  await connectDb();
  return (await Subject.find().select("name class").sort({ name: 1 }).lean()).map((s) => ({ id: String(s._id), name: s.name }));
};
