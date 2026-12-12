import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { UserError } from "@/lib/action";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import { Batch, LiveSession, Subject } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import { planProgress } from "./plan";
import type { BatchDoc, Id, LiveSessionDoc, SubjectDoc } from "@/lib/types";

export const IDLE_LIMIT_MS = 90 * 60_000;

export type ClassDoc = Omit<BatchDoc, "studentProgress">;

/** The one place that decides who may see or run a classroom. */
export async function findClass(id: string, user: ReadyUser) {
  if (!isValidObjectId(id)) return null;
  await connectDb();
  // Progress holds every student's submitted work, so only the syllabus page asks for it.
  const batch = await Batch.findById(id).select("-studentProgress").lean<ClassDoc>();
  if (!batch) return null;
  const canTeach = user.role === "admin" || String(batch.teacherId) === user.id;
  const isMember = batch.students.some((s) => String(s) === user.id);
  return canTeach || isMember ? { batch, canTeach } : null;
}
/** For the live class screen, which asks often: only the membership fields, at most 20 seconds old. */
export async function liveAccess(id: string, user: ReadyUser) {
  if (!isValidObjectId(id)) throw new UserError("You're not a member of that class.");
  const batch = await cached(`members:${id}`, 20_000, () => Batch.findById(id).select("teacherId students").lean<BatchDoc>().exec());
  const canTeach = Boolean(batch) && (user.role === "admin" || String(batch!.teacherId) === user.id);
  if (!canTeach && !batch?.students.some((s) => String(s) === user.id)) throw new UserError("You're not a member of that class.");
  return { canTeach };
}
/** Remembered for one page view, because the class layout and the page inside it both ask. */
export const classForPage = cache(async (id: string, user: ReadyUser) => (await findClass(id, user)) ?? notFound());
/** Call only after classForPage has let this person in. */
export const progressIn = async (id: Id) => (await Batch.findById(id).select("studentProgress").lean<BatchDoc>())?.studentProgress ?? [];
export async function classForAction(id: string, user: ReadyUser, teach = false) {
  const found = await findClass(id, user);
  if (!found) throw new UserError("You're not a member of that class.");
  if (teach && !found.canTeach) throw new UserError("Only the class teacher can do that.");
  return found;
}

export async function listClasses(user: ReadyUser, archived = false) {
  await connectDb();
  const who = user.role === "student" ? { students: user.id } : user.role === "teacher" ? { teacherId: user.id } : {};
  // Matching null also finds classes from the original site, which have no archivedAt field.
  const batches = await Batch.find({ ...who, archivedAt: archived ? { $ne: null } : null })
    .select("name code teacherId subjectId students section room slots archivedAt createdAt")
    .populate("teacherId", "name photo").populate("subjectId", "name")
    .sort({ createdAt: -1 }).lean();
  const [plans, live] = await Promise.all([planProgress(batches.map((b) => b._id)), LiveSession.find({
    batch: { $in: batches.map((b) => b._id) }, status: "live", lastActivityAt: { $gt: new Date(Date.now() - IDLE_LIMIT_MS) },
  }).select("batch").lean<LiveSessionDoc[]>()]);
  const liveIds = new Set(live.map((s) => String(s.batch)));
  return batches.map((b) => {
    const teacher = b.teacherId as unknown as { name: string; photo?: string } | null;
    const subject = b.subjectId as unknown as { name: string } | null;
    return {
      id: String(b._id), name: b.name, code: b.code, section: b.section ?? "", room: b.room ?? "",
      teacher: teacher?.name ?? "Teacher", teacherPhoto: teacher?.photo, subject: subject?.name ?? "", students: b.students.length, live: liveIds.has(String(b._id)), plan: plans.get(String(b._id)) ?? null,
      slots: (b.slots ?? []).map(({ day, start, end }) => ({ day, start, end })),
    };
  });
}
export type ClassCard = Awaited<ReturnType<typeof listClasses>>[number];

export async function subjectOf(batch: Pick<BatchDoc, "subjectId">) {
  return batch.subjectId ? Subject.findById(batch.subjectId as Id).lean<SubjectDoc>() : null;
}
export const subjectOptions = async () => {
  await connectDb();
  return (await Subject.find().select("name class").sort({ name: 1 }).lean()).map((s) => ({ id: String(s._id), name: s.name }));
};
