import "server-only";
import { isValidObjectId } from "mongoose";
import { Lab, User } from "@/lib/models";
import type { LabDoc, UserDoc } from "@/lib/types";
import type { ClassDoc } from "./classes";

/** Everything of one person's: lab ids start with theirs, and ";" is the character after ":". */
const of = (user: string) => ({ $gte: `${user}:`, $lt: `${user};` });
const people = (ids: string[]) => User.find({ _id: { $in: ids } }).select("name photo").sort({ name: 1 }).lean<UserDoc[]>();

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
  return student && lab ? { student: { name: student.name, photo: student.photo }, title: lab.title, lang: lab.lang, task: lab.task, files: lab.files.map(({ name, content }) => ({ name, content })), seconds: lab.seconds, runs: lab.runs, review: lab.review ?? null, at: new Date(lab.updatedAt) } : null;
}
