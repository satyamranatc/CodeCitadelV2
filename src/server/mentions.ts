import "server-only";
import { isValidObjectId } from "mongoose";
import { AETHRIA } from "@/lib/aethria";
import { roleOf } from "@/lib/admins";
import { aethriaTyped, best, MOST_MENTIONS, namedIn, personHref, personIn, type Mention, type Suggestion } from "@/lib/mentions";
import { Batch, Course, Group, Member, Notice, User } from "@/lib/models";
import { can, isManagementRole, roleLabel } from "@/lib/rbac";
import { rateLimit } from "@/lib/rate-limit";
import { RESOURCES } from "@/lib/resources";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, CourseDoc, GroupDoc, MemberDoc, ReplyDoc, UserDoc } from "@/lib/types";
import { apartFrom, isAethria } from "./community";
import { canBeFound, PERSON_FIELDS } from "./messages";
import { needsClass } from "./once";
import { push } from "./push";

/** Pages everybody has in their menu. What only staff can open isn't here, so a link never leads a student to a closed door. */
const PAGES: Suggestion[] = ([
  ["/community", "Community", "Posts from everybody"], ["/community/groups", "Groups", "People with one interest"], ["/companion", "Talk to Aethria", "The AI friend on CodeCitadel"], ["/learn", "Courses", "Every course"], ["/notes", "Notes", "Every subject"],
  ["/news", "Tech news", "What is new in technology"], ["/labs", "Labs", "Write and run code"], ["/lectures", "Lectures", "Videos of past classes"], ["/classes", "Classes", "The classes you are in"], ["/timetable", "Timetable", "When classes are"],
  ["/exams", "Exams", "Tests and results"], ["/leaderboard", "Leaderboard", "Points and streaks"], ["/problems/battle", "Battle", "Solve against a friend"], ["/problems/dsa", "DSA practice", "Data structures, step by step"], ["/settings", "Settings", "Your account"],
] as const).map(([href, name, about]) => ({ href, name, about, what: "Page" }));
const KIND = { Notes: "Notes", Interview: "Career", Practice: "Practice", Courses: "Course", Career: "Career" } as const;
/** Everything written into the site. The long list of chapters stands last, so "Python" finds the subject before its chapters. */
const PLACES: Suggestion[] = [...PAGES, ...RESOURCES.map((r): Suggestion => ({ href: r.href, name: r.title, about: r.deep ? "Chapter" : r.about, what: KIND[r.kind] }))];
const AT = new Map(PLACES.map((p) => [p.href, p]));

const inWord = (words: string) => `(^|\\s)${words.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+")}`;
const card = (u: UserDoc): Suggestion => { const role = roleOf(u) ?? "student"; return { href: personHref(String(u._id)), name: u.name, what: "Person", about: isAethria(u) ? "Mention her and she answers" : roleLabel(role), photo: u.photo, ...(isAethria(u) && { ai: true as const }) }; };
const seen = (user: ReadyUser) => (can(user, "courses:manage") ? {} : { published: true });
/** Who is in a class: its students and its teacher. Nobody, for someone who isn't in it. */
async function classmates(user: ReadyUser, id: string) {
  const b = await Batch.findById(id).select("students teacherId").lean<BatchDoc>(), all = b ? [String(b.teacherId), ...b.students.map(String)] : [];
  return all.includes(user.id) || user.role === "admin" || isManagementRole(user.role) ? all : [];
}

/** People first, then courses, notes and pages. In a class only the people of that class are offered, because nobody else can open it. Aethria is at home everywhere. */
export async function suggest(user: ReadyUser, typed: string, classId?: string): Promise<Suggestion[]> {
  const words = typed.trim(), name = words && { name: { $regex: inWord(words), $options: "i" } }, outside = user.role === "tester" || (await needsClass(user));
  const [apart, near, me] = await Promise.all([apartFrom(user.id), classId ? classmates(user, classId) : null, words || classId ? null : Member.findById(user.id).select("following").lean<MemberDoc>()]);
  const among = near ?? (words ? null : (me?.following ?? []).map(String));
  const [people, her, courses, groups] = await Promise.all([
    outside ? [] : User.find({ ...canBeFound(), ...name, email: { $ne: AETHRIA.email }, _id: { $nin: [user.id, ...apart], ...(among && { $in: among }) } }).sort({ name: 1 }).limit(words ? 30 : 5).select(PERSON_FIELDS).lean<UserDoc[]>(),
    User.findOne({ email: AETHRIA.email }).select(PERSON_FIELDS).lean<UserDoc>(),
    Course.find({ ...seen(user), ...(words && { title: name && name.name }) }).select("title").sort({ _id: -1 }).limit(words ? 20 : 1).lean<CourseDoc[]>(),
    words && !outside ? Group.find({ ...name }).select("name").limit(10).lean<GroupDoc[]>() : [],
  ]);
  const aethria = her && !apart.includes(String(her._id)) && best([card(her)], words, 1);
  const places = [...courses.map((c): Suggestion => ({ href: `/learn/${String(c._id)}`, name: c.title, about: "Course", what: "Course" })), ...groups.map((g): Suggestion => ({ href: `/community/groups/${String(g._id)}`, name: g.name, about: "Group", what: "Page" })), ...PLACES];
  return [...(aethria || []), ...best(people.map(card), words, 5), ...best(places, words, words ? 6 : 3)].slice(0, 9);
}

/**
 * The links that are really kept. The browser only says what was picked, so each one is looked up again: the person has to be there
 * under that name, and the place has to exist. What doesn't fit stays in the text as plain words.
 */
export async function keepMentions(user: ReadyUser, text: string, given: readonly Mention[]): Promise<Mention[]> {
  const typed = aethriaTyped(text), asked = namedIn(text, given).filter((m) => !typed || m.name.toLowerCase() !== "aethria");
  const ids = (at: RegExp) => asked.flatMap((m) => { const id = at.exec(m.href)?.[1]; return id && isValidObjectId(id) ? [id] : []; });
  const people = asked.flatMap((m) => personIn(m) ?? []), courses = ids(/^\/learn\/([a-f\d]{24})$/i), groups = ids(/^\/community\/groups\/([a-f\d]{24})$/i);
  const [found, her, made, open, apart] = await Promise.all([
    people.length ? User.find({ ...canBeFound(), _id: { $in: people } }).select("name").lean<UserDoc[]>() : [],
    typed ? User.findOne({ email: AETHRIA.email }).select("_id").lean<UserDoc>() : null,
    courses.length ? Course.find({ ...seen(user), _id: { $in: courses } }).select("title").lean<CourseDoc[]>() : [],
    groups.length ? Group.find({ _id: { $in: groups } }).select("name").lean<GroupDoc[]>() : [],
    people.length ? apartFrom(user.id) : ([] as string[]),
  ]);
  const real = new Map<string, string>([
    ...found.filter((u) => !apart.includes(String(u._id))).map((u) => [personHref(String(u._id)), u.name] as const),
    ...made.map((c) => [`/learn/${String(c._id)}`, c.title] as const), ...open.map((g) => [`/community/groups/${String(g._id)}`, g.name] as const),
  ]);
  return [...(her ? [{ name: typed!, href: personHref(String(her._id)) }] : []), ...asked.filter((m) => (real.get(m.href) ?? AT.get(m.href)?.name)?.trim() === m.name).map(({ name, href }) => ({ name, href }))].slice(0, MOST_MENTIONS);
}
const clip = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 200);
/** The words of a deleted comment leave Activity too, for whoever was named in it. */
export const forgetMentions = (gone: Pick<ReplyDoc, "author" | "post" | "text">[]) => Notice.deleteMany({ $or: gone.map((r) => ({ from: r.author, post: r.post, kind: "mention", text: clip(r.text) })) } as object);
/** What is written into the database: nothing at all when nobody was named. */
export const kept = (all: Mention[]) => (all.length ? { mentions: all } : {});

/** Tells the people named in a post or a comment, once each. `told` have already heard of it for another reason, such as being answered. */
export async function tellMentioned({ from, post, text, mentions, told = [] }: { from: { id: string; name: string }; post: string; text: string; mentions: Mention[]; told?: string[] }) {
  try {
    const all = mentions.flatMap((m) => personIn(m) ?? []); if (!all.length) return;
    const apart = await apartFrom(from.id), her = await User.findOne({ email: AETHRIA.email }).select("_id").lean<UserDoc>();
    const to = [...new Set(all)].filter((id) => id !== from.id && id !== String(her?._id) && !told.includes(id) && !apart.includes(id));
    // Naming the same people over and over is not a way to ring their phones.
    if (!to.length || !(await rateLimit("mention", from.id, 30, 3600).then(() => true, () => false))) return;
    await Promise.all(to.map((id) => Notice.updateOne({ to: id, from: from.id, kind: "mention", post } as object, { $set: { at: new Date(), text: clip(text) } }, { upsert: true })));
    push(to, { title: `${from.name} mentioned you`, body: text, href: `/community/${post}`, channel: "community", tag: `mention:${post}`, card: true });
  } catch (err) { console.warn("[mentions]", err instanceof Error ? err.message : err); }
}
