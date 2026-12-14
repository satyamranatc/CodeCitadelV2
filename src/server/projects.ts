import "server-only";
import { isValidObjectId } from "mongoose";
import { Batch, ProjectBuild, ProjectIdea, Subject, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, Id, ProjectBuildDoc, ProjectIdeaDoc, UserDoc } from "@/lib/types";

export const buildId = (idea: string, user: string) => `${idea}:${user}`;
/** Students see what is published. A teacher also sees their own drafts, and the admin sees every draft. */
const seen = (u: ReadyUser) => (u.role === "admin" ? {} : u.role === "teacher" ? { $or: [{ published: true }, { author: u.id }] } : { published: true });
export const mayEdit = (u: ReadyUser, idea: { author: Id }) => u.role === "admin" || (u.role === "teacher" && String(idea.author) === u.id);

export interface IdeaView { id: string; subject: string; title: string; summary: string; level: 1 | 2 | 3; days: number; steps: string[]; skills: string[]; links: { label: string; url: string }[]; published: boolean; by: string; canEdit: boolean }
const view = (u: ReadyUser, i: ProjectIdeaDoc, by: string): IdeaView => ({ id: String(i._id), subject: i.subject, title: i.title, summary: i.summary, level: i.level, days: i.days, steps: i.steps, skills: i.skills, links: i.links.map((l) => ({ label: l.label, url: l.url })), published: i.published, by, canEdit: mayEdit(u, i) });

/** Every idea this person may see, with how many are building it and how far this student is. */
export async function ideas(user: ReadyUser) {
  const rows = await ProjectIdea.find(seen(user)).sort({ _id: -1 }).limit(500).lean<ProjectIdeaDoc[]>(), ids = rows.map((r) => r._id);
  const [authors, counts, mine] = await Promise.all([
    User.find({ _id: { $in: rows.map((r) => r.author) } }).select("name").lean<UserDoc[]>(),
    ProjectBuild.aggregate<{ _id: Id; n: number }>([{ $match: { idea: { $in: ids } } }, { $group: { _id: "$idea", n: { $sum: 1 } } }]),
    user.role === "student" ? ProjectBuild.find({ _id: { $in: ids.map((i) => buildId(String(i), user.id)) } }).lean<ProjectBuildDoc[]>() : [],
  ]);
  const name = new Map(authors.map((a) => [String(a._id), a.name])), n = new Map(counts.map((c) => [String(c._id), c.n])), own = new Map(mine.map((b) => [String(b.idea), b]));
  return rows.map((r) => { const id = String(r._id), b = own.get(id); return { ...view(user, r, name.get(String(r.author)) ?? "The Prime Step"), builders: n.get(id) ?? 0, mine: b ? { steps: b.done.filter((s) => s < r.steps.length).length, done: Boolean(b.doneAt) } : null }; });
}
export async function ideaFor(user: ReadyUser, id: string) {
  if (!isValidObjectId(id)) return null;
  const idea = await ProjectIdea.findOne({ _id: id, ...seen(user) }).lean<ProjectIdeaDoc>();
  if (!idea) return null;
  const [author, mine, builders] = await Promise.all([User.findById(idea.author).select("name").lean<UserDoc>(), ProjectBuild.findById(buildId(id, user.id)).lean<ProjectBuildDoc>(), ProjectBuild.countDocuments({ idea: id })]);
  return { ...view(user, idea, author?.name ?? "The Prime Step"), builders, mine: mine && { done: mine.done, link: mine.link, finished: Boolean(mine.doneAt) } };
}
/** Who is building it: for a teacher the students in their classes, for the admin everyone. */
export async function buildersOf(user: ReadyUser, id: string) {
  const classes = user.role === "admin" ? null : await Batch.find({ teacherId: user.id }).select("students").lean<BatchDoc[]>();
  const rows = await ProjectBuild.find({ idea: id, ...(classes && { user: { $in: classes.flatMap((c) => c.students) } }) }).sort({ at: -1 }).limit(200).lean<ProjectBuildDoc[]>();
  const who = new Map((await User.find({ _id: { $in: rows.map((r) => r.user) } }).select("name photo").lean<UserDoc[]>()).map((u) => [String(u._id), u]));
  return rows.flatMap((r) => { const u = who.get(String(r.user)); return u ? [{ id: String(u._id), name: u.name, photo: u.photo, done: r.done, link: r.link, finished: Boolean(r.doneAt), at: r.at }] : []; });
}
/** Names to pick from when adding an idea: the institute's subjects and any a teacher typed before. */
export async function subjectNames() {
  const [a, b] = await Promise.all([Subject.distinct("name"), ProjectIdea.distinct("subject")]);
  return [...new Map([...(b as string[]), ...(a as string[])].map((n) => [n.toLowerCase(), n])).values()].sort((x, y) => x.localeCompare(y));
}
