import "server-only";
import { Batch, Subject, User } from "@/lib/models";
import { RESOURCES } from "@/lib/resources";
import { seesInstitute } from "@/lib/rbac";
import type { Resource } from "@/lib/share";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, SubjectDoc, UserDoc } from "@/lib/types";
import { courses } from "./courses";
import { facesOf } from "./once";

/** The classes somebody may send things to: every open one for the office, their own for a teacher. */
export const shareScope = (user: ReadyUser) => ({ archivedAt: null, ...(!seesInstitute(user) && { teacherId: user.id }) });

/** Everything on this site that can be handed out: what is written into it, and the published courses teachers made. */
export async function resourcesFor(user: ReadyUser): Promise<Resource[]> {
  const made = (await courses(user)).filter((c) => c.published).map((c): Resource => ({ href: `/learn/${c.id}`, title: c.title, about: `A course by ${c.by}.`, kind: "Courses", art: c.art }));
  return [...made, ...RESOURCES];
}
export interface ClassCode { id: string; name: string; section: string; code: string; students: number; subject: string; teacherId: string; teacher: string; photo?: string }
/** The code of every open class, teacher by teacher. An archived class takes nobody in, so its code is left out. */
export async function classCodes(user: ReadyUser): Promise<ClassCode[]> {
  const rows = await Batch.find(shareScope(user)).select("name section code teacherId subjectId students").lean<BatchDoc[]>();
  const [teachers, subjects] = await Promise.all([facesOf(rows.map((b) => b.teacherId)), Subject.find({ _id: { $in: rows.flatMap((b) => b.subjectId ?? []) } }).select("name").lean<SubjectDoc[]>()]), subject = new Map(subjects.map((s) => [String(s._id), s.name]));
  return rows.map((b) => { const t = teachers.get(String(b.teacherId)); return { id: String(b._id), name: b.name, section: b.section ?? "", code: b.code, students: b.students.length, subject: subject.get(String(b.subjectId)) ?? "", teacherId: String(b.teacherId), teacher: t?.name || "Teacher", photo: t?.photo }; })
    .sort((a, b) => a.teacher.localeCompare(b.teacher) || a.teacherId.localeCompare(b.teacherId) || a.name.localeCompare(b.name));
}
export interface ShareStudent { id: string; name: string; photo?: string; className: string }
export async function shareWith(user: ReadyUser): Promise<{ classes: { id: string; name: string; students: number }[]; students: ShareStudent[] }> {
  const classes = await Batch.find(shareScope(user)).select("name students").sort({ name: 1 }).lean<BatchDoc[]>(), at = new Map<string, string[]>();
  for (const c of classes) for (const s of c.students) at.set(String(s), [...(at.get(String(s)) ?? []), c.name]);
  const people = await User.find({ _id: { $in: [...at.keys()] }, role: "student" }).select("name photo").sort({ name: 1 }).lean<UserDoc[]>();
  return { classes: classes.map((c) => ({ id: String(c._id), name: c.name, students: c.students.length })), students: people.map((p) => ({ id: String(p._id), name: p.name, photo: p.photo, className: at.get(String(p._id))!.join(", ") })) };
}
