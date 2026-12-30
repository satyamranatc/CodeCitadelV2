import "server-only";
import { isValidObjectId } from "mongoose";
import { ARCHITECT_EMAIL, isArchitectEmail } from "@/lib/admins";
import { Batch, ProjectBuild, ProjectIdea, ProjectSection, Subject, User } from "@/lib/models";
import { DEFAULT_PROJECT_SECTIONS } from "@/lib/project-sections";
import type { ReadyUser } from "@/lib/session";
import type {
  BatchDoc,
  Id,
  ProjectBuildDoc,
  ProjectIdeaDoc,
  ProjectSectionAccent,
  ProjectSectionDoc,
  UserDoc,
} from "@/lib/types";
import { isStaffRole, classScope, seesInstitute } from "@/lib/rbac";

export const buildId = (idea: string, user: string) => `${idea}:${user}`;
/** Everyone sees what is published. Drafts are the admin's, who is the only one to make or change an idea. */
const seen = (u: ReadyUser) => (u.role === "admin" ? {} : { published: true });
export const mayEdit = (u: ReadyUser) => u.role === "admin";
export const isArchitectUser = (u: Pick<ReadyUser, "role" | "email">) =>
  u.role === "admin" && isArchitectEmail(u.email);

export interface ProjectSectionView {
  id: string;
  name: string;
  slug: string;
  subtitle: string;
  badge: string;
  accent: ProjectSectionAccent;
  tags: string[];
  subjects: string[];
  ctaUrl: string;
  order: number;
  published: boolean;
  createdByEmail: string;
}

const sectionView = (s: ProjectSectionDoc): ProjectSectionView => ({
  id: String(s._id),
  name: s.name,
  slug: s.slug,
  subtitle: s.subtitle ?? "",
  badge: s.badge ?? "",
  accent: (s.accent || "indigo") as ProjectSectionAccent,
  tags: s.tags ?? [],
  subjects: s.subjects ?? [],
  ctaUrl: s.ctaUrl ?? "",
  order: s.order ?? 0,
  published: Boolean(s.published),
  createdByEmail: s.createdByEmail || ARCHITECT_EMAIL,
});

/** Seeds starter [React, Backend] sections attributed to The Architect when the collection is brand new. */
export async function ensureStarterProjectSections() {
  const count = await ProjectSection.estimatedDocumentCount();
  if (count > 0) return;
  const architect = await User.findOne({ email: ARCHITECT_EMAIL }).select("_id").lean<UserDoc>();
  await Promise.all(
    DEFAULT_PROJECT_SECTIONS.map((sec) =>
      ProjectSection.updateOne(
        { slug: sec.slug },
        {
          $setOnInsert: {
            ...sec,
            author: architect?._id ?? null,
            createdByEmail: ARCHITECT_EMAIL,
          },
        },
        { upsert: true },
      ),
    ),
  );
}

/** Dynamic card sections for /projects. Only The Architect sees hidden drafts. */
export async function projectSections(user: ReadyUser): Promise<ProjectSectionView[]> {
  await ensureStarterProjectSections();
  const filter = isArchitectUser(user) ? {} : { published: true };
  const rows = await ProjectSection.find(filter)
    .sort({ order: 1, createdAt: 1 })
    .limit(40)
    .lean<ProjectSectionDoc[]>();
  return rows.map(sectionView);
}

export interface IdeaView { id: string; subject: string; title: string; summary: string; level: 1 | 2 | 3; days: number; steps: string[]; skills: string[]; links: { label: string; url: string }[]; published: boolean; by: string; canEdit: boolean }
const view = (u: ReadyUser, i: ProjectIdeaDoc, by: string): IdeaView => ({ id: String(i._id), subject: i.subject, title: i.title, summary: i.summary, level: i.level, days: i.days, steps: i.steps, skills: i.skills, links: i.links.map((l) => ({ label: l.label, url: l.url })), published: i.published, by, canEdit: mayEdit(u) });

/** Every idea this person may see, with how many are building it and how far this student is. */
export async function ideas(user: ReadyUser) {
  const rows = await ProjectIdea.find(seen(user)).sort({ _id: -1 }).limit(500).lean<ProjectIdeaDoc[]>(), ids = rows.map((r) => r._id);
  const [authors, counts, mine] = await Promise.all([
    User.find({ _id: { $in: rows.map((r) => r.author) } }).select("name").lean<UserDoc[]>(),
    ProjectBuild.aggregate<{ _id: Id; n: number }>([{ $match: { idea: { $in: ids } } }, { $group: { _id: "$idea", n: { $sum: 1 } } }]),
    !isStaffRole(user.role) ? ProjectBuild.find({ _id: { $in: ids.map((i) => buildId(String(i), user.id)) } }).lean<ProjectBuildDoc[]>() : [],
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
  const classes = seesInstitute(user) ? null : await Batch.find(classScope(user)).select("students").lean<BatchDoc[]>();
  const rows = await ProjectBuild.find({ idea: id, ...(classes && { user: { $in: classes.flatMap((c) => c.students) } }) }).sort({ at: -1 }).limit(200).lean<ProjectBuildDoc[]>();
  const who = new Map((await User.find({ _id: { $in: rows.map((r) => r.user) } }).select("name photo").lean<UserDoc[]>()).map((u) => [String(u._id), u]));
  return rows.flatMap((r) => { const u = who.get(String(r.user)); return u ? [{ id: String(u._id), name: u.name, photo: u.photo, done: r.done, link: r.link, finished: Boolean(r.doneAt), at: r.at }] : []; });
}
/** Names to pick from when adding an idea: the institute's subjects, dynamic project sections, and any typed before. */
export async function subjectNames() {
  const [a, b, c] = await Promise.all([
    Subject.distinct("name"),
    ProjectIdea.distinct("subject"),
    ProjectSection.distinct("name"),
  ]);
  return [
    ...new Map(
      [...(b as string[]), ...(c as string[]), ...(a as string[])].map((n) => [n.toLowerCase(), n]),
    ).values(),
  ].sort((x, y) => x.localeCompare(y));
}
