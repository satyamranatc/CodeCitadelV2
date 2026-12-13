import "server-only";
import { isValidObjectId } from "mongoose";
import { countLines } from "@/lib/labs";
import { Lab, User } from "@/lib/models";
import type { LabDoc, UserDoc } from "@/lib/types";
import type { ClassDoc } from "./classes";
import { activeSession } from "./live";

/** Everything of one person's: lab ids start with theirs, and ";" is the character after ":". */
const of = (user: string) => ({ $gte: `${user}:`, $lt: `${user};` });
const people = (ids: string[]) => User.find({ _id: { $in: ids } }).select("name photo").sort({ name: 1 }).lean<UserDoc[]>();

/** For the teacher watching a live lab: every student's copy as it is now. Polled, so it reads only what it shows. */
export async function liveLab(batch: ClassDoc) {
  const session = await activeSession(batch._id);
  if (!session?.lab) return { open: false as const };
  const ids = batch.students.map(String), present = new Set(session.attendance.map((a) => String(a.student)));
  const [who, rows] = await Promise.all([people(ids), Lab.find({ _id: { $in: ids.map((s) => `${s}:${session.lab!.key}`) } }).select("files updatedAt runs").lean<LabDoc[]>()]);
  const byStudent = new Map(rows.map((r) => [r._id.split(":")[0]!, r]));
  return {
    open: true as const, key: session.lab.key, lang: session.lab.lang, task: session.lab.task, title: session.title,
    students: who.map((p) => {
      const id = String(p._id), r = byStudent.get(id);
      return { id, name: p.name, photo: p.photo, present: present.has(id), files: r ? r.files.map(({ name, content }) => ({ name, content })) : null, lines: r ? countLines(r.files) : 0, runs: r?.runs ?? 0, at: r ? +new Date(r.updatedAt) : null };
    }),
  };
}
export type LiveLab = Awaited<ReturnType<typeof liveLab>>;

/** Every program the class's students have saved in Labs, newest first, without the code itself. */
export async function classPrograms(batch: ClassDoc) {
  const ids = batch.students.map(String);
  if (!ids.length) return [];
  const [who, rows] = await Promise.all([people(ids), Lab.find({ $or: ids.map((s) => ({ _id: of(s) })) }).select("title lang seconds runs updatedAt").sort({ updatedAt: -1 }).limit(1000).lean<LabDoc[]>()]);
  const byStudent = Map.groupBy(rows, (r) => r._id.split(":")[0]!);
  return who.map((p) => ({
    id: String(p._id), name: p.name, photo: p.photo,
    programs: (byStudent.get(String(p._id)) ?? []).map((r) => ({ id: r._id.split(":")[1]!, title: r.title, lang: r.lang, seconds: r.seconds, runs: r.runs, at: new Date(r.updatedAt) })),
  }));
}

/** One student's program, for their teacher to read. Only students of this class, and only their own programs. */
export async function studentProgram(batch: ClassDoc, studentId: string, labId: string) {
  if (!isValidObjectId(studentId) || !isValidObjectId(labId) || !batch.students.some((s) => String(s) === studentId)) return null;
  const [student, lab] = await Promise.all([User.findById(studentId).select("name photo").lean<UserDoc>(), Lab.findById(`${studentId}:${labId}`).lean<LabDoc>()]);
  return student && lab ? { student: { name: student.name, photo: student.photo }, title: lab.title, lang: lab.lang, task: lab.task, files: lab.files.map(({ name, content }) => ({ name, content })), seconds: lab.seconds, runs: lab.runs, at: new Date(lab.updatedAt) } : null;
}
