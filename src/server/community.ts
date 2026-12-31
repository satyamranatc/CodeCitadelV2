import "server-only";
import mongoose, { isValidObjectId, type PipelineStage } from "mongoose";
import { UserError } from "@/lib/action";
import { cache } from "react";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import { Attempt, Block, Exam, FEED_POST, Group, Member, Notice, NOT_QUIET, OUR_POST, Post, Reply, Subject, User } from "@/lib/models";
import type { PickMeta } from "@/lib/picks";
import type { ReflectionMeta } from "@/lib/reflections";
import { photoUrl, videoUrl } from "@/lib/cloud-photos";
import { AETHRIA } from "@/lib/aethria";
import { bioOf } from "@/lib/aethria-fun";
import { tally, type Reacted } from "@/lib/comments";
import type { Mention } from "@/lib/mentions";
import { dayKey } from "@/lib/format";
import { adminEmails, roleOf } from "@/lib/admins";
import type { AskView } from "@/lib/battle";
import { isStaff, requirePageUser, type ReadyUser } from "@/lib/session";
import { redirect } from "next/navigation";
import type { AttemptDoc, ExamDoc, Id, MemberDoc, NoticeDoc, PlacementMeta, PostDoc, PostKind, ReplyDoc, Role, UserDoc } from "@/lib/types";
import { takesExams } from "@/lib/rbac";
import type { ClassNews } from "./class-news";
import type { RollAsk } from "./roll";
import { groupMeta } from "./groups";
import { classesOf, facesOf, joinFirst, memberOf, needsClass } from "./once";
import { findExam, studentCanOpen } from "./exams";

export const PAGE = 15;
export interface Person { id: string; name: string; role: Role; photo?: string; /** Aethria. Set by its account, never by its name, which anyone could take. */ ai?: true }
export interface PostImageView { id: string; width: number; height: number; /** On the photo CDN, with {w} where the width goes. */ url?: string; /** When it is a video. The picture is then its first moment. */ video?: { url: string; seconds: number } }
export interface PostView {
  id: string; kind: PostKind; author: Person; text: string; mentions?: Mention[]; code: string; tags: string[]; image: PostImageView | null; /** Present when a post has 2-4 photos; `image` stays the cover photo. */ images?: PostImageView[]; group?: { id: string; name: string; joined: boolean } | null; placement?: PlacementMeta | null; pick?: PickMeta | null; reflection?: ReflectionMeta | null;
  likes: number; liked: boolean; saved: boolean; replies: number; at: string; canDelete: boolean; reported: boolean; reports: number;
  isOwn: boolean; followingAuthor: boolean;
  /** How many people passed it on, and whether the viewer did. */ reposts: number; reposted: boolean;
  /** The post this one passes on. `plain` means it adds nothing to it. `gone` means it was deleted or is hidden from the viewer. */ repost?: PostView; plain?: true; gone?: true;
}
export interface ReplyView { id: string; author: Person; text: string; mentions?: Mention[]; at: string; canDelete: boolean; reported: boolean; reports: number; /** The comment it answers. */ under?: string; /** Who it answers, when that isn't the writer of that comment. */ to?: Pick<Person, "id" | "name">; reacted: Reacted }
export interface FeedPage { posts: PostView[]; next: string | null }
export interface FeedQuery { tab?: string; kind?: string; tag?: string; by?: string; group?: string; company?: string; subject?: string; /** Which kind of recommendation. */ type?: string; /** Intellectual domain filter for Ideas Worth Thinking About. */ domain?: string; before?: string }

export const isAethria = (u: Pick<UserDoc, "email">) => u.email === AETHRIA.email;
const oid = (id: string) => new mongoose.Types.ObjectId(id);
/** Any teacher may take down any post or reply, whoever wrote it. */
export const mayDelete = (user: ReadyUser, authorId: string) => authorId === user.id || isStaff(user);
/** Reviewing reports and pausing people goes by rank: teachers look after students, and the admin looks after everyone. */
export const canModerate = (user: ReadyUser, authorRole: Role | null) => user.role === "admin" || (user.role === "teacher" && authorRole === "student");

/** Who may open Reported posts. The page and every link to it ask the same list, so nobody is shown a door that is shut. */
export const REVIEWERS = ["teacher", "admin"] as const satisfies readonly Role[];
export const mayReview = (user: { role: Role | null }) => REVIEWERS.some((r) => r === user.role);

async function peopleById(ids: Id[]) {
  const map = new Map([...(await facesOf(ids)).values()].map((u) => [String(u._id), { id: String(u._id), name: u.name, role: roleOf(u) ?? "student", photo: u.photo, ...(isAethria(u) && { ai: true }) } as Person]));
  return (id: Id): Person => map.get(String(id)) ?? { id: "", name: "Former member", role: "student" };
}

/** True while this student's timer is running on a graded exam, when a place to ask for answers has to be shut. */
export const inExam = async (user: ReadyUser) => takesExams(user.role) && Boolean(await paperOf(user.id));
/** One trip to the database, remembered for one page view, because the layout and the page both ask. */
const paperOf = cache(async (id: string) => (await papersOf([id])).get(id));
/** For pages that are closed during an exam: whoever left one halfway is taken straight back to it. Everybody else stays. */
export async function backToExam(user: ReadyUser) {
  const id = takesExams(user.role) ? await paperOf(user.id) : undefined, exam = id ? await findExam(id) : null;
  // An exam that was taken away from them can't be opened, so nobody is sent there.
  if (exam && (await studentCanOpen(exam, user))) redirect(`/exams/${id}/take`);
}
/** Which of these students are in a graded exam right now. */
export const writersAmong = async (ids: (string | Id)[]) => new Set((await papersOf(ids)).keys());
/** The graded exam each of these students is writing right now, for those who are. */
async function papersOf(ids: (string | Id)[]) {
  const open = await Attempt.aggregate<Pick<AttemptDoc, "studentId" | "examId" | "startedAt" | "extraMinutes"> & { exam: Pick<ExamDoc, "duration" | "kind">[] }>([
    { $match: { studentId: { $in: ids.map((i) => oid(String(i))) }, status: "in-progress", startedAt: { $gt: new Date(Date.now() - 12 * 3600_000) } } },
    { $lookup: { from: Exam.collection.name, localField: "examId", foreignField: "_id", as: "exam", pipeline: [{ $project: { duration: 1, kind: 1 } }] } }, { $project: { studentId: 1, examId: 1, startedAt: 1, extraMinutes: 1, exam: 1 } },
  ]);
  return new Map(open.filter(({ exam: [e], ...a }) => e && e.kind !== "quiz" && +new Date(a.startedAt) + (e.duration + (a.extraMinutes ?? 0)) * 60_000 > Date.now()).map((a) => [String(a.studentId), String(a.examId)] as const));
}
/** For pages: the member. While their exam runs they are taken back to it. Every page asks, since a layout doesn't run again between pages. */
export const openCommunity = cache(async (...roles: Role[]) => {
  const user = await requirePageUser(...roles);
  await connectDb(); await backToExam(user);
  return user;
});
export async function refuseInExam(user: ReadyUser) {
  if (await inExam(user)) throw new UserError("The community is closed to you until your exam ends.");
}

/** True when a student was removed from the community by a teacher. Teachers can never be removed. */
export const isRemovedFromCommunity = async (user: ReadyUser) => {
  if (user.role !== "student") return false;
  const me = await memberOf(user.id);
  return Boolean(me?.removed);
};

/** Everyone this person has blocked or was blocked by. The two stay out of each other's way in both directions, and neither is told who did it. */
export const apartFrom = cache(async (id: string) => (await Block.find({ $or: [{ by: id }, { who: id }] }).select("by who").lean<{ by: Id; who: Id }[]>()).map((b) => String(String(b.by) === id ? b.who : b.by)));
/** Staff still see everything that is posted, or nobody could look after it. */
const hiddenFrom = async (user: ReadyUser): Promise<string[]> => (isStaff(user) ? [] : apartFrom(user.id));

/** Everyone who writes here passes this first. */
export async function mayWrite(user: ReadyUser) {
  const [me] = await Promise.all([Member.findById(user.id).select("paused removed").lean<MemberDoc>(), refuseInExam(user)]);
  if (user.role === "student" && me?.removed) throw new UserError("You have been removed from the community by a teacher.");
  if (me?.paused) throw new UserError("A teacher has paused your posting. Talk to them about it.");
}
/** For what everyone gets to see: posts, comments, reposts and groups. Their own profile only asks `mayWrite`. */
export async function mayPost(user: ReadyUser) {
  await mayWrite(user);
  if (await needsClass(user)) throw new UserError(joinFirst("post and comment"));
}

/** Counts are worked out in the database, so the lists of who liked, saved or reported never leave it. */
const shape = (me: string): PipelineStage[] => [{ $project: {
  author: 1, kind: 1, text: 1, mentions: 1, code: 1, tags: 1, image: 1, images: 1, group: 1, placement: 1, pick: 1, reflection: 1, repost: 1, plain: 1, reposts: 1, replies: 1, createdAt: 1, likes: { $size: "$likes" }, reports: { $size: "$reports" },
  liked: { $in: [oid(me), "$likes"] }, saved: { $in: [oid(me), "$saves"] }, reported: { $in: [oid(me), "$reports"] },
} }];
type Shaped = Omit<PostDoc, "likes" | "reports" | "saves"> & { likes: number; reports: number; liked: boolean; saved: boolean; reported: boolean };

async function views(all: Shaped[], user: ReadyUser, inside = false): Promise<PostView[]> {
  const wanted = inside ? [] : [...new Set(all.flatMap((r) => (r.repost ? [String(r.repost)] : [])))], hidden = wanted.length ? await hiddenFrom(user) : [];
  const passed = new Map(wanted.length ? (await views(await Post.aggregate<Shaped>([{ $match: { _id: { $in: wanted.map(oid) }, ...OUR_POST, ...(hidden.length && { author: { $nin: hidden.map(oid) } }), ...notReported(user) } }, ...shape(user.id)]), user, true)).map((p) => [p.id, p]) : []);
  // One post stands once on a page, at the highest place it has: a fresh repost lifts an old post up, and the old place goes.
  const shown = new Set<string>(), rows = all.filter((r) => { const id = String(r.plain ? r.repost : r._id); if (shown.has(id) || (r.plain && !passed.has(id))) return false; shown.add(id); return true; });
  const [who, groups, me, own] = await Promise.all([
    peopleById(rows.map((r) => r.author)),
    groupMeta(rows.flatMap((r) => r.group ?? []), user.id),
    memberOf(user.id),
    Post.find({ author: user.id, plain: true, repost: { $in: rows.map((r) => r._id) } }).select("repost").lean<PostDoc[]>(),
  ]);
  const followed = new Set((me?.following ?? []).map(String)), mine = new Set(own.map((r) => String(r.repost)));
  const imageView = (img: NonNullable<PostDoc["image"]>): PostImageView => ({
    id: String(img.id), width: img.width, height: img.height,
    ...(img.video ? { video: { url: videoUrl(String(img.id)) ?? "", seconds: img.video } } : img.cloud && { url: photoUrl(String(img.id)) ?? undefined }),
  });
  return rows.map((r) => {
    const author = who(r.author), group = r.group && groups.get(String(r.group)), canDelete = mayDelete(user, author.id);
    const gallery = r.images?.length && r.images.length > 1 ? r.images.map(imageView) : undefined;
    return {
      id: String(r._id), kind: r.kind ?? "talk", author, text: r.text, ...(r.mentions?.length && { mentions: r.mentions }), code: r.code, tags: r.tags ?? [], image: r.image ? imageView(r.image) : (gallery?.[0] ?? null), ...(gallery && { images: gallery }), group: group ? { id: String(r.group), name: group.name, joined: group.joined } : null,
      placement: r.placement?.company || r.placement?.subject ? { company: r.placement.company ?? "", subject: r.placement.subject ?? "", ...(r.placement.link ? { link: r.placement.link } : {}) } : null,
      pick: r.pick?.title ? { type: r.pick.type, title: r.pick.title, link: r.pick.link ?? "", why: r.pick.why ?? "" } : null,
      reflection: r.reflection?.title ? { title: r.reflection.title, domain: r.reflection.domain, label: r.reflection.label, sourceTitle: r.reflection.sourceTitle, sourceType: r.reflection.sourceType, ...(r.reflection.sourcePostId ? { sourcePostId: String(r.reflection.sourcePostId) } : {}), ...(r.reflection.sourceLink ? { sourceLink: r.reflection.sourceLink } : {}), connection: r.reflection.connection ?? "", ...(r.reflection.question ? { question: r.reflection.question } : {}) } : null,
      likes: r.likes, liked: r.liked, saved: r.saved, replies: r.replies, at: new Date(r.createdAt).toISOString(), canDelete, reported: r.reported, reports: isStaff(user) ? r.reports : 0,
      isOwn: author.id === user.id, followingAuthor: Boolean(author.id && followed.has(author.id)),
      reposts: r.reposts ?? 0, reposted: mine.has(String(r._id)), ...(r.plain && { plain: true as const }), ...(r.repost && !inside && (passed.has(String(r.repost)) ? { repost: passed.get(String(r.repost)) } : { gone: true as const })),
    };
  });
}

/** Reported by this many people, a post leaves the feed for everyone but staff and its writer until a teacher has looked. */
const HIDE_AT = 3;
const notReported = (user: ReadyUser): Record<string, unknown> => (isStaff(user) ? {} : { $or: [{ [`reports.${HIDE_AT - 1}`]: { $exists: false } }, { author: oid(user.id) }] });
/** The phone app draws a post without looking inside it, so it is given none that are empty. */
export async function feed(user: ReadyUser, q: FeedQuery, passedOn = true): Promise<FeedPage> {
  const match: Record<string, unknown> = { ...(passedOn && !q.kind && !q.tag ? FEED_POST : OUR_POST), ...notReported(user) };
  if (q.before && isValidObjectId(q.before)) match._id = { $lt: oid(q.before) };
  const hidden = await hiddenFrom(user);
  if (q.by) { if (!isValidObjectId(q.by) || hidden.includes(q.by)) return { posts: [], next: null }; match.author = oid(q.by); }
  else if (hidden.length) match.author = { $nin: hidden.map(oid) };
  if (q.group) { if (!isValidObjectId(q.group)) return { posts: [], next: null }; match.group = oid(q.group); }
  if (q.tag) match.tags = q.tag.toLowerCase().slice(0, 30);
  if (q.kind) match.kind = q.kind === "talk" ? { $in: [null, "talk"] } : q.kind;
  if (q.tab === "placement") match.kind = "placement";
  if (q.tab === "ideas") { match.kind = "reflection"; if (q.domain) match["reflection.domain"] = q.domain; }
  if (q.tab === "picks") { match.kind = "pick"; if (q.type) match["pick.type"] = q.type; }
  if (!q.by && q.tab !== "picks" && q.tab !== "saved") Object.assign(match, NOT_QUIET);
  // Recommendations have a tab of their own on a profile.
  if (q.tab === "posts") match.kind = { $ne: "pick" };
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (q.company) match["placement.company"] = { $regex: `^${esc(q.company.trim().slice(0, 120))}$`, $options: "i" };
  if (q.subject) match["placement.subject"] = { $regex: `^${esc(q.subject.trim().slice(0, 100))}$`, $options: "i" };
  if (q.tab === "teachers") match.author = { $in: (await cached("community:teachers", 60_000, () => User.distinct("_id", { $or: [{ role: { $in: ["teacher", "admin"] } }, { email: { $in: adminEmails() } }] }))).filter((id) => !hidden.includes(String(id))) };
  // Posters of films have a tab of their own.
  if (q.tab === "photos") { match.image = { $ne: null }; match.kind = { $ne: "pick" }; }
  if (q.tab === "saved") match.saves = oid(user.id);
  if (q.tab === "following") {
    const [me, myGroups] = await Promise.all([memberOf(user.id), Group.find({ members: user.id }).distinct("_id")]);
    const people = [oid(user.id), ...(me?.following ?? [])];
    match.$and = [...((match.$and as object[]) ?? []), { $or: [{ author: { $in: people } }, ...(myGroups.length ? [{ group: { $in: myGroups } }] : [])] }];
  }
  const rows = await Post.aggregate<Shaped>([{ $match: match }, { $sort: { _id: -1 } }, { $limit: PAGE + 1 }, ...shape(user.id)]);
  const posts = await views(rows.slice(0, PAGE), user);
  return { posts, next: rows.length > PAGE ? String(rows[PAGE - 1]!._id) : null };
}
/** People this user follows, for the circle DP filter bar at the top of Community. */
export async function followingPeople(userId: string): Promise<(Person & { recent: boolean })[]> {
  const me = await memberOf(userId);
  const ids = me?.following ?? [];
  if (!ids.length) return [];
  const since = mongoose.Types.ObjectId.createFromTime(Math.floor(Date.now() / 1000) - 86_400);
  const [who, activeIds] = await Promise.all([
    peopleById(ids),
    Post.distinct("author", { _id: { $gt: since }, author: { $in: ids }, ...OUR_POST }),
  ]);
  const active = new Set(activeIds.map(String));
  return ids.map((id) => who(id)).filter((p) => p.id).map((p) => ({ ...p, recent: active.has(p.id) })).sort((a, b) => Number(b.recent) - Number(a.recent));
}
/** Everyone who teaches here, whether they have posted or not. An invited teacher who never signed in, or one without access, is left out, and so is anyone apart from this person. */
export async function allTeachers(user: ReadyUser): Promise<(Person & { bio: string; followed: boolean })[]> {
  const [rows, apart, me] = await Promise.all([User.find({ $or: [{ role: "teacher", isApproved: true }, { role: "admin" }, { email: { $in: adminEmails() } }] }).select("name email role photo addedAsTeacher auth0Id externalId").lean<UserDoc[]>(), apartFrom(user.id), memberOf(user.id)]);
  const list = rows.filter((u) => u.name && !apart.includes(String(u._id)) && (!u.addedAsTeacher || u.auth0Id || u.externalId)), bios = new Map((await Member.find({ _id: { $in: list.map((u) => u._id) } }).select("bio").lean<MemberDoc[]>()).map((m) => [String(m._id), m.bio]));
  return list.map((u) => ({ id: String(u._id), name: u.name, role: roleOf(u) ?? "teacher", photo: u.photo, bio: bios.get(String(u._id)) ?? "", followed: Boolean(me?.following.some((f) => String(f) === String(u._id))) })).sort((a, b) => Number(a.role === "admin") - Number(b.role === "admin") || a.name.localeCompare(b.name));
}
/** Who has posted in the last day, newest first. */
export const recentAuthors = (page: FeedPage) => { const since = new Date(Date.now() - 86_400_000).toISOString(); return [...new Map(page.posts.filter((p) => p.at > since && p.author.id).map((p) => [p.author.id, p.author])).values()]; };
export async function onePost(id: string, user: ReadyUser) {
  if (!isValidObjectId(id)) return null;
  const [[post], hidden] = await Promise.all([Post.aggregate<Shaped>([{ $match: { _id: oid(id), ...OUR_POST } }, ...shape(user.id)]).then((rows) => views(rows, user)), hiddenFrom(user)]);
  return post && !hidden.includes(post.author.id) ? post : null;
}

/** Distinct companies & subjects for the Placement filter bar, plus all institute subjects for the composer dropdown. */
export async function placementMeta() {
  const [companies, postSubjects, allSubjects] = await Promise.all([
    Post.distinct("placement.company", { kind: "placement", ...OUR_POST }),
    Post.distinct("placement.subject", { kind: "placement", ...OUR_POST }),
    Subject.distinct("name"),
  ]);
  const clean = (arr: unknown[]) => [...new Set(arr.map((x) => String(x ?? "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  return {
    companies: clean(companies),
    subjects: clean(postSubjects),
    allSubjects: clean([...allSubjects, ...postSubjects]),
  };
}
async function replyViews(rows: ReplyDoc[], user: ReadyUser): Promise<ReplyView[]> {
  const who = await peopleById(rows.flatMap((r) => [r.author, ...(r.whom ? [r.whom] : [])]));
  return rows.map((r) => { const author = who(r.author), to = r.whom && who(r.whom); return { id: String(r._id), author, text: r.text, ...(r.mentions?.length && { mentions: r.mentions }), at: new Date(r.createdAt).toISOString(), canDelete: mayDelete(user, author.id), reported: r.reports.some((x) => String(x) === user.id), reports: isStaff(user) ? r.reports.length : 0, reacted: tally(r.reacts, user.id), ...(r.under && { under: String(r.under) }), ...(to?.id && { to: { id: to.id, name: to.name } }) }; });
}
/** Every comment in one list, for the phone app. Of a very long one it is the newest. */
export const repliesTo = async (postId: string, user: ReadyUser) => replyViews((await Reply.find({ post: postId, author: { $nin: await hiddenFrom(user) } }).sort({ _id: -1 }).limit(300).lean<ReplyDoc[]>()).reverse(), user);
/** Comments a page starts with, and how many come at a time after that. Their answers come along. */
export const THREADS = 20;
export interface CommentPage { list: ReplyView[]; /** There are earlier ones. */ more: boolean; /** All of them, also those not in the list. */ total: number }
/** The newest comments, or the ones before `before`. With `from` it is all that a page already shows: everything from that comment on. */
export async function commentsOf(postId: string, user: ReadyUser, { before, from }: { before?: string; from?: string } = {}): Promise<CommentPage> {
  const hidden = await hiddenFrom(user), here = { post: postId, author: { $nin: hidden } };
  // An answer to a comment this person can't see stands on its own, so it counts as a comment.
  const unseen = hidden.length ? await Reply.distinct("_id", { post: postId, author: { $in: hidden } }) : [];
  const [rows, total] = await Promise.all([
    Reply.find({ ...here, under: { $in: [null, ...unseen] }, ...((before || from) && { _id: before ? { $lt: before } : { $gte: from } }) } as object).sort({ _id: -1 }).limit(from ? 300 : THREADS + 1).lean<ReplyDoc[]>(),
    Reply.countDocuments(here),
  ]);
  const tops = from ? rows : rows.slice(0, THREADS), answers = tops.length ? await Reply.find({ ...here, under: { $in: tops.map((r) => r._id) } }).sort({ _id: -1 }).limit(300).lean<ReplyDoc[]>() : [];
  return { list: await replyViews([...tops, ...answers].sort((a, b) => (String(a._id) < String(b._id) ? -1 : 1)), user), more: !from && rows.length > THREADS, total };
}

export async function profile(id: string, user: ReadyUser) {
  if (!isValidObjectId(id)) return null;
  const [blocked, found, member, me, followers, posts] = await Promise.all([Block.exists({ _id: `${user.id}:${id}` }), User.findById(id).select("name role email photo isApproved createdAt").lean<UserDoc>(), Member.findById(id).lean<MemberDoc>(), Member.findById(user.id).select("following").lean<MemberDoc>(), Member.countDocuments({ following: id }), Post.countDocuments({ author: id, ...OUR_POST })]);
  const person = found && { ...found, role: roleOf(found) };
  if (!person?.role || (person.role === "teacher" && !person.isApproved)) return null;
  return { id, name: person.name, photo: person.photo, role: person.role, ai: isAethria(person), since: person.createdAt, bio: isAethria(person) ? bioOf(dayKey(new Date())) : (member?.bio ?? ""), link: member?.link ?? "", picks: member?.picks?.title ? { title: member.picks.title, about: member.picks.about ?? "" } : null, socials: { github: member?.socials?.github ?? "", linkedin: member?.socials?.linkedin ?? "", x: member?.socials?.x ?? "", instagram: member?.socials?.instagram ?? "" }, paused: Boolean(member?.paused), removed: Boolean(member?.removed), followers, following: member?.following.length ?? 0, posts, isFollowed: Boolean(me?.following.some((f) => String(f) === id)), isMe: id === user.id, blocked: Boolean(blocked), canModerate: id !== user.id && canModerate(user, person.role), canRemove: id !== user.id && isStaff(user) && person.role === "student" };
}
export type Profile = NonNullable<Awaited<ReturnType<typeof profile>>>;

const recent = (days: number) => ({ $match: { _id: { $gt: mongoose.Types.ObjectId.createFromTime(Math.floor(Date.now() / 1000) - days * 86_400) } } });
/** What the side column shows: popular topics, people worth following, and whether anything new has happened. */
export async function around(user: ReadyUser) {
  const [tags, active, me, unread, classes] = await Promise.all([
    cached("community:tags", 60_000, () => Post.aggregate<{ _id: string; n: number }>([recent(30), { $unwind: "$tags" }, { $group: { _id: "$tags", n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 8 }])),
    cached("community:active", 60_000, () => Post.aggregate<{ _id: Id }>([recent(60), { $match: OUR_POST }, { $group: { _id: "$author", n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 30 }])),
    memberOf(user.id), unreadCount(user.id),
    isStaff(user) ? [] : classesOf(user.id),
  ]);
  const known = new Set([user.id, ...(await apartFrom(user.id)), ...(me?.following ?? []).map(String)]);
  const ids = [...new Set([...classes.map((c) => c.teacherId), ...active.map((a) => a._id)].map(String))].filter((id) => !known.has(id)).slice(0, 5), [who, bios] = await Promise.all([peopleById(ids as unknown as Id[]), Member.find({ _id: { $in: ids } }).select("bio").lean<MemberDoc[]>()]);
  return { tags: tags.map((t) => ({ tag: t._id, count: t.n })), people: ids.map((id) => { const p = who(id as unknown as Id); return { ...p, bio: p.ai ? bioOf(dayKey(new Date())) : (bios.find((b) => String(b._id) === id)?.bio ?? "") }; }).filter((p) => p.id), bio: me?.bio ?? "", paused: Boolean(me?.paused), news: unread > 0 };
}

/** The menu and the side column both ask. */
export const unreadCount = cache(async (userId: string): Promise<number> => {
  await connectDb();
  // What a blocked person did earlier isn't shown, so it isn't counted either.
  const [me, apart] = await Promise.all([memberOf(userId), apartFrom(userId)]);
  return Notice.countDocuments({ to: userId, ...(me?.seenAt && { at: { $gt: me.seenAt } }), ...(apart.length && { from: { $nin: apart } }) });
});

const NO_POST_KIND = new Set<NoticeDoc["kind"]>(["follow", "praise", "praise_like", "praise_cheer"]);

export async function activity(user: ReadyUser) {
  const [rows, me] = await Promise.all([Notice.find({ to: user.id }).sort({ at: -1 }).limit(60).lean<NoticeDoc[]>(), Member.findById(user.id).select("seenAt").lean<MemberDoc>()]);
  const [who, posts] = await Promise.all([peopleById(rows.map((r) => r.from)), Post.find({ _id: { $in: rows.filter((r) => !NO_POST_KIND.has(r.kind) && r.post).map((r) => r.post) } }).select("text author").lean<PostDoc[]>()]);
  const hidden = await hiddenFrom(user);
  return rows.filter((r) => !hidden.includes(String(r.from))).filter((r) => NO_POST_KIND.has(r.kind) || posts.some((p) => String(p._id) === String(r.post))).map((r) => ({ id: String(r._id), kind: r.kind, from: who(r.from), at: r.at, isNew: !me?.seenAt || r.at > me.seenAt, /** False for an answer under someone else's post. */ mine: posts.some((p) => String(p._id) === String(r.post) && String(p.author) === user.id), post: r.post ? String(r.post) : "", text: r.text || (posts.find((p) => String(p._id) === String(r.post))?.text ?? "") }));
}

export interface NewsItem { id: string; kind: NoticeDoc["kind"]; from: Person; /** False for an answer under someone else's post. */ mine: boolean; post: string; text: string }
export interface News { at: string; /** How many wait under Activity, when that has changed. */ unread: number | null; news: NewsItem[]; /** People waiting for a yes to a battle. */ battles?: AskView[]; /** Chats with something new in them. */ mail?: number; /** What waits in their classes. Null during an exam. */ classes?: ClassNews | null; /** A teacher asking who is here. */ roll?: { live: boolean; asks: RollAsk[] } }
/** As many as an open page hears of at once. It puts them in line itself, and beyond ten it only says "10+". */
const BURST = 50;
/** What an open page asks for now and then: whatever happened since it last asked, oldest first. Usually nothing, and then it is one small look in the database. */
export async function newsSince(user: ReadyUser, since: Date): Promise<News> {
  await connectDb();
  // Asked about a little twice, so nothing written at the same moment is missed. The page skips what it has shown.
  const at = new Date(Date.now() - 3000).toISOString(), rows = await Notice.find({ to: user.id, at: { $gt: since } }).sort({ at: -1 }).limit(BURST).lean<NoticeDoc[]>();
  if (!rows.length) return { at, unread: null, news: [] };
  // Nothing may pop up over an exam. It is under Activity afterwards.
  if ((await inExam(user)) || (await isRemovedFromCommunity(user))) return { at, unread: null, news: [] };
  const apart = await apartFrom(user.id), mine = rows.filter((r) => !apart.includes(String(r.from))), [who, posts, unread] = await Promise.all([peopleById(mine.map((r) => r.from)), Post.find({ _id: { $in: mine.filter((r) => !NO_POST_KIND.has(r.kind) && r.post).map((r) => r.post) }, ...OUR_POST }).select("text author").lean<PostDoc[]>(), unreadCount(user.id)]);
  const about = new Map(posts.map((p) => [String(p._id), p]));
  return { at, unread, news: mine.filter((r) => NO_POST_KIND.has(r.kind) || about.has(String(r.post))).map((r) => ({ id: `${String(r._id)}:${+r.at}`, kind: r.kind, from: who(r.from), mine: String(about.get(String(r.post))?.author) === user.id, post: r.post ? String(r.post) : "", text: (r.text || about.get(String(r.post))?.text || "").slice(0, 200) })).reverse() };
}

export async function reported(user: ReadyUser) {
  const [posts, replies] = await Promise.all([
    Post.aggregate<Shaped>([{ $match: { "reports.0": { $exists: true }, ...OUR_POST } }, { $sort: { _id: -1 } }, { $limit: 50 }, ...shape(user.id)]),
    Reply.find({ "reports.0": { $exists: true } }).sort({ _id: -1 }).limit(50).lean<ReplyDoc[]>(),
  ]);
  const views2 = await replyViews(replies, user);
  return { posts: (await views(posts, user)).filter((p) => canModerate(user, p.author.role)), replies: views2.map((r, i) => ({ ...r, post: String(replies[i]!.post) })).filter((r) => canModerate(user, r.author.role)) };
}
