import "server-only";
import { isValidObjectId } from "mongoose";
import { cache } from "react";
import { bySection, inOrder, percentOf } from "@/lib/courses";
import { Batch, Course, CourseProgress, Subject, User } from "@/lib/models";
import type { ArtName } from "@/lib/roadmaps";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, CourseDoc, CourseProgressDoc, Id, LessonDoc, UserDoc } from "@/lib/types";

export const progressId = (course: string, user: string) => `${course}:${user}`;
/** Every student sees what is published, whichever class they are in. A teacher also sees their own drafts, and the admin sees every draft. */
const seen = (u: ReadyUser) => (u.role === "admin" ? {} : u.role === "teacher" ? { $or: [{ published: true }, { author: u.id }] } : { published: true });
export const mayEditCourse = (u: ReadyUser, c: { author: Id }) => u.role === "admin" || (u.role === "teacher" && String(c.author) === u.id);

const names = async (ids: Id[]) => new Map((await User.find({ _id: { $in: ids } }).select("name photo").lean<UserDoc[]>()).map((u) => [String(u._id), u]));
const part = (l: LessonDoc) => ({ id: l.id, section: l.section, title: l.title, video: Boolean(l.video), seconds: l.seconds ?? 0, reads: Boolean(l.notes?.trim()) });
export type LessonRow = ReturnType<typeof part>;

const card = (u: ReadyUser, c: CourseDoc, by: string, p: CourseProgressDoc | undefined, students: number) => {
  const lessons = inOrder(c.lessons).map(part), done = p?.done ?? [], left = lessons.filter((l) => !done.includes(l.id));
  return {
    id: String(c._id), topic: c.topic, title: c.title, summary: c.summary, level: c.level, art: (c.art || "rocket") as ArtName, published: c.published, by, canEdit: mayEditCourse(u, c), students,
    /** A course whose lessons are all to read goes with the self-learning ones. One without lessons yet is taken for a video course. */
    reading: lessons.length > 0 && lessons.every((l) => !l.video),
    count: lessons.length, seconds: lessons.reduce((n, l) => n + l.seconds, 0), mine: p ? { done: lessons.length - left.length, percent: percentOf(done, lessons), next: (lessons.find((l) => l.id === p.last && !done.includes(l.id)) ?? left[0] ?? lessons[0])?.id ?? "", title: (lessons.find((l) => l.id === p.last && !done.includes(l.id)) ?? left[0])?.title ?? "", at: new Date(p.at).toISOString() } : null,
  };
};
export type CourseCard = ReturnType<typeof card>;

/** Every course this person may see, newest first, with how far they are. The notes stay behind: a list never needs them. */
export const courses = cache(async (user: ReadyUser): Promise<CourseCard[]> => {
  const rows = await Course.find(seen(user)).select("-lessons.notes -lessons.links").sort({ _id: -1 }).limit(300).lean<CourseDoc[]>(), ids = rows.map((r) => r._id);
  const [who, counts, mine] = await Promise.all([
    names(rows.map((r) => r.author)),
    CourseProgress.aggregate<{ _id: Id; n: number }>([{ $match: { course: { $in: ids } } }, { $group: { _id: "$course", n: { $sum: 1 } } }]),
    user.role === "student" ? CourseProgress.find({ _id: { $in: ids.map((i) => progressId(String(i), user.id)) } }).lean<CourseProgressDoc[]>() : [],
  ]);
  const n = new Map(counts.map((c) => [String(c._id), c.n])), own = new Map(mine.map((p) => [String(p.course), p]));
  return rows.map((r) => card(user, r, who.get(String(r.author))?.name ?? "The Prime Step", own.get(String(r._id)), n.get(String(r._id)) ?? 0));
});
/** What to go on with: the course that was open last and isn't finished. */
export const goOn = (list: CourseCard[]) => list.filter((c) => c.mine && c.mine.percent < 100).sort((a, b) => b.mine!.at.localeCompare(a.mine!.at))[0] ?? null;

async function find(user: ReadyUser, id: string) {
  if (!isValidObjectId(id)) return null;
  const c = await Course.findOne({ _id: id, ...seen(user) }).lean<CourseDoc>();
  if (!c) return null;
  const [author, p, students] = await Promise.all([User.findById(c.author).select("name photo").lean<UserDoc>(), user.role === "student" ? CourseProgress.findById(progressId(id, user.id)).lean<CourseProgressDoc>() : null, CourseProgress.countDocuments({ course: id })]);
  return { c, p, author, students };
}
export async function courseFor(user: ReadyUser, id: string) {
  const f = await find(user, id); if (!f) return null;
  const { c, p, author, students } = f;
  return { ...card(user, c, author?.name ?? "The Prime Step", p ?? undefined, students), learn: c.learn, photo: author?.photo ?? "", done: p?.done ?? [], sections: bySection(inOrder(c.lessons).map(part)) };
}
export type CourseView = NonNullable<Awaited<ReturnType<typeof courseFor>>>;
/** One lesson with its words, and the ones on either side of it. */
export async function lessonFor(user: ReadyUser, id: string, lesson: string) {
  const f = await find(user, id); if (!f) return null;
  const { c, p } = f, list = inOrder(c.lessons), i = list.findIndex((l) => l.id === lesson), l = list[i]; if (!l) return null;
  const near = (x?: LessonDoc) => (x ? { id: x.id, title: x.title } : null);
  return { course: { id, title: c.title, art: (c.art || "rocket") as ArtName, canEdit: mayEditCourse(user, c), published: c.published, sections: bySection(list.map(part)), count: list.length }, lesson: { id: l.id, section: l.section, title: l.title, video: l.video, seconds: l.seconds ?? 0, notes: l.notes ?? "", links: (l.links ?? []).map((x) => ({ label: x.label, url: x.url })) }, n: i + 1, done: p?.done ?? [], start: p?.last === l.id ? p.place : 0, before: near(list[i - 1]), after: near(list[i + 1]) };
}
export type LessonView = NonNullable<Awaited<ReturnType<typeof lessonFor>>>;

/** Who is watching: for a teacher the students in their classes, for the admin everyone. Those who are stuck longest come last. */
export async function learnersOf(user: ReadyUser, id: string) {
  const classes = user.role === "admin" ? null : await Batch.find({ teacherId: user.id }).select("students").lean<BatchDoc[]>(), c = await Course.findById(id).select("lessons.id lessons.title lessons.section").lean<CourseDoc>();
  if (!c) return [];
  const rows = await CourseProgress.find({ course: id, ...(classes && { user: { $in: classes.flatMap((x) => x.students) } }) }).sort({ at: -1 }).limit(300).lean<CourseProgressDoc[]>(), who = await names(rows.map((r) => r.user)), titles = new Map(c.lessons.map((l) => [l.id, l.title]));
  return rows.flatMap((r) => { const u = who.get(String(r.user)), n = c.lessons.filter((l) => r.done.includes(l.id)).length; return u ? [{ id: String(u._id), name: u.name, photo: u.photo, done: n, percent: percentOf(r.done, c.lessons), last: titles.get(r.last) ?? "", at: new Date(r.at).toISOString() }] : []; });
}
/** Topics to pick from: the ones already used, so one topic isn't spelt two ways. */
export async function topicNames(first: readonly string[]) {
  const [a, b] = await Promise.all([Course.distinct("topic"), Subject.distinct("name")]);
  return [...new Map([...(b as string[]), ...first, ...(a as string[])].map((n) => [n.toLowerCase(), n])).values()].sort((x, y) => x.localeCompare(y));
}
