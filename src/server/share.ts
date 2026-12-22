import "server-only";
import { Batch, User } from "@/lib/models";
import { RESOURCES } from "@/lib/resources";
import { seesInstitute } from "@/lib/rbac";
import type { Resource } from "@/lib/share";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, UserDoc } from "@/lib/types";
import { courses } from "./courses";

/** The classes somebody may send things to: every open one for the office, their own for a teacher. */
export const shareScope = (user: ReadyUser) => ({ archivedAt: null, ...(!seesInstitute(user) && { teacherId: user.id }) });

/** Everything on this site that can be handed out: what is written into it, and the published courses teachers made. */
export async function resourcesFor(user: ReadyUser): Promise<Resource[]> {
  const made = (await courses(user)).filter((c) => c.published).map((c): Resource => ({ href: `/learn/${c.id}`, title: c.title, about: `A course by ${c.by}.`, kind: "Courses", art: c.art }));
  return [...made, ...RESOURCES];
}
export interface ShareStudent { id: string; name: string; photo?: string; className: string }
export async function shareWith(user: ReadyUser): Promise<{ classes: { id: string; name: string; students: number }[]; students: ShareStudent[] }> {
  const classes = await Batch.find(shareScope(user)).select("name students").sort({ name: 1 }).lean<BatchDoc[]>(), at = new Map<string, string[]>();
  for (const c of classes) for (const s of c.students) at.set(String(s), [...(at.get(String(s)) ?? []), c.name]);
  const people = await User.find({ _id: { $in: [...at.keys()] }, role: "student" }).select("name photo").sort({ name: 1 }).lean<UserDoc[]>();
  return { classes: classes.map((c) => ({ id: String(c._id), name: c.name, students: c.students.length })), students: people.map((p) => ({ id: String(p._id), name: p.name, photo: p.photo, className: at.get(String(p._id))!.join(", ") })) };
}
