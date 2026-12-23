"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { run, UserError, zId, zLinks, zOptional, zText } from "@/lib/action";
import { draftNotes as askForNotes } from "@/lib/ai";
import { cloudPhotos, dropPhoto, putPhoto } from "@/lib/cloud-photos";
import { COURSE_ART, inOrder, MAX_LESSONS, moved, NOTES_MAX, percentOf, picturesIn, TOPICS, videoOf } from "@/lib/courses";
import { Course, CourseProgress, PostImage, User } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import type { ArtName } from "@/lib/roadmaps";
import type { ReadyUser } from "@/lib/session";
import type { CourseDoc, Id, LessonDoc } from "@/lib/types";
import { cheerCourse } from "../aethria-notes";
import { push } from "../push";
import { syncCourseHomeworkForStudent } from "../course-homework";
import { mayEditCourse, progressId, topicNames } from "../courses";

/** Courses are the institute's own material, so only the admin makes or changes them. */
const MAKERS = ["admin"] as const;
const refresh = () => revalidatePath("/learn", "layout");
const zLesson = z.string().regex(/^[\w-]{4,20}$/, "That lesson isn't here any more.");
const zVideo = z.string().trim().max(300).transform((v, ctx) => { if (!v) return ""; const id = videoOf(v); if (!id) { ctx.addIssue({ code: "custom", message: "That isn't a YouTube link. Copy it from the Share button on YouTube." }); return z.NEVER; } return id; });

async function own(id: string, user: ReadyUser) {
  const c = await Course.findById(id).lean<CourseDoc>();
  if (!c) throw new UserError("That course has been deleted.");
  if (!mayEditCourse(user)) throw new UserError("Only the admin can change courses.");
  return c;
}
/** Writes the lessons back only if nobody changed the course meanwhile, so two open tabs can't undo each other. */
async function keep(c: CourseDoc, lessons: LessonDoc[]) {
  const r = await Course.updateOne({ _id: c._id, updatedAt: c.updatedAt }, { $set: { lessons } });
  if (!r.modifiedCount) throw new UserError("This course was changed in another tab. Open the page again.");
}

const details = z.object({ topic: zText(60, "The topic"), title: zText(100, "The title"), summary: zOptional(600), level: z.union([z.literal(1), z.literal(2), z.literal(3)]), art: z.enum(COURSE_ART as [ArtName, ...ArtName[]]).default("rocket"), learn: z.array(z.string().trim().max(160, "Each point can be at most 160 characters.")).transform((l) => l.filter(Boolean)).pipe(z.array(z.string()).max(10, "Use at most 10 points.")).default([]) });
export async function saveCourse(input: unknown) {
  return run([...MAKERS], details.extend({ id: zId.optional() }), input, async ({ id, ...d }, user) => {
    // "git" and "Git" are one topic, spelt the way it was first written.
    d.topic = (await topicNames(TOPICS)).find((n) => n.toLowerCase() === d.topic.toLowerCase()) ?? d.topic;
    if (id) { await own(id, user); await Course.updateOne({ _id: id }, { $set: d }); }
    else { await rateLimit("course", user.id, 30, 3600); id = String((await Course.create({ ...d, author: user.id, lessons: [], published: false }))._id); }
    refresh();
    return { message: "Saved", data: { id } };
  });
}
export async function publishCourse(input: unknown) {
  return run([...MAKERS], z.object({ id: zId, on: z.boolean() }), input, async ({ id, on }, user) => {
    const c = await own(id, user);
    if (on && !c.lessons.some((l) => l.video || l.notes.trim())) throw new UserError("Add at least one lesson with a video or notes before you publish.");
    await Course.updateOne({ _id: id }, { $set: { published: on, ...(on && { told: true }) } }); refresh();
    if (on && !c.told) push(() => User.distinct("_id", { role: "student" }), { title: `New course: ${c.title}`, body: c.summary || `${c.topic}, ${c.lessons.length} ${c.lessons.length === 1 ? "lesson" : "lessons"}`, href: `/learn/${id}`, channel: "community", tag: `course:${id}` });
    return { message: on ? "Published. Every student can see it now." : "Hidden. Students can't see it until you publish it again." };
  });
}
async function dropPictures(ids: string[], owner: Id) {
  for (const id of ids) { const gone = await PostImage.findOneAndDelete({ _id: id, owner }).lean<{ cloud?: boolean }>(); if (gone?.cloud) await dropPhoto(id).catch(() => {}); }
}
export async function deleteCourse(input: unknown) {
  return run([...MAKERS], z.object({ id: zId }), input, async ({ id }, user) => {
    const c = await own(id, user);
    await Course.deleteOne({ _id: id }); await CourseProgress.deleteMany({ course: id }); await dropPictures(c.lessons.flatMap((l) => picturesIn(l.notes)), c.author); refresh();
    return { message: "Course deleted" };
  });
}

/** YouTube's own name for a video. It also answers for unlisted ones. Without an answer the teacher types the name. */
async function nameOf(video: string) {
  try {
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${video}`)}`, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    if (r.status === 401 || r.status === 403) return { title: "", closed: true };
    return { title: r.ok ? String(((await r.json()) as { title?: unknown }).title ?? "").trim().slice(0, 120) : "", closed: r.status === 404 || r.status === 400 };
  } catch { return { title: "", closed: false }; }
}
/** Many links at once, one on each line. A line may start with a name of its own: "Why Git? https://youtu.be/…" */
export async function addLessons(input: unknown) {
  return run([...MAKERS], z.object({ id: zId, section: zOptional(80), lines: z.string().trim().min(1, "Paste at least one YouTube link.").max(12_000) }), input, async ({ id, section, lines }, user) => {
    const c = await own(id, user), rows = lines.split("\n").map((l) => l.trim()).filter(Boolean);
    if (rows.length > 40) throw new UserError("Add at most 40 lessons at a time.");
    if (c.lessons.length + rows.length > MAX_LESSONS) throw new UserError(`A course can have at most ${MAX_LESSONS} lessons.`);
    await rateLimit("course-add", user.id, 40, 3600);
    const read = rows.map((row) => { const link = /(https?:\/\/\S+|(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/\S+)/i.exec(row)?.[0] ?? "", video = link && videoOf(link); if (link && !video) throw new UserError(`This isn't a YouTube video link: ${link.slice(0, 80)}`); return { video: video || "", title: row.replace(link, "").replace(/^\d+[.)]\s*|[\s:|–-]+$/g, "").trim().slice(0, 120) }; });
    const found = await Promise.all(read.map(async (r) => (r.video ? nameOf(r.video) : { title: "", closed: false })));
    const start = c.lessons.length, lessons = read.map((r, i): LessonDoc => ({ id: crypto.randomUUID().slice(0, 8), section, title: r.title || found[i]!.title || `Lesson ${start + i + 1}`, video: r.video, seconds: 0, notes: "", links: [] }));
    await keep(c, inOrder([...c.lessons, ...lessons])); refresh();
    const closed = found.filter((f) => f.closed).length;
    return { message: closed ? `Added, but YouTube won't show ${closed === 1 ? "one of them" : `${closed} of them`}. Set those videos to Unlisted, not Private.` : `${lessons.length === 1 ? "Lesson" : `${lessons.length} lessons`} added`, data: { ids: lessons.map((l) => l.id) } };
  });
}
export async function saveLesson(input: unknown) {
  return run([...MAKERS], z.object({ id: zId, lesson: zLesson, title: zText(120, "The name"), section: zOptional(80), video: zVideo, notes: z.string().max(NOTES_MAX, `Notes can be at most ${NOTES_MAX} characters.`), links: zLinks }), input, async ({ id, lesson, ...d }, user) => {
    const c = await own(id, user), old = c.lessons.find((l) => l.id === lesson);
    if (!old) throw new UserError("That lesson has been deleted.");
    await keep(c, inOrder(c.lessons.map((l) => (l.id === lesson ? { ...l, ...d, seconds: l.video === d.video ? l.seconds : 0 } : l))));
    await dropPictures(picturesIn(old.notes).filter((p) => !picturesIn(d.notes).includes(p)), c.author); refresh();
    return { message: "Saved" };
  });
}
export async function moveLesson(input: unknown) {
  return run([...MAKERS], z.object({ id: zId, lesson: zLesson, by: z.union([z.literal(1), z.literal(-1)]) }), input, async ({ id, lesson, by }, user) => { const c = await own(id, user); await keep(c, moved(c.lessons, lesson, by)); refresh(); });
}
export async function deleteLesson(input: unknown) {
  return run([...MAKERS], z.object({ id: zId, lesson: zLesson }), input, async ({ id, lesson }, user) => {
    const c = await own(id, user), old = c.lessons.find((l) => l.id === lesson); if (!old) return;
    if (c.published && c.lessons.length === 1) throw new UserError("A published course needs a lesson. Hide the course first.");
    await keep(c, c.lessons.filter((l) => l.id !== lesson)); await dropPictures(picturesIn(old.notes), c.author); refresh();
    return { message: "Lesson deleted" };
  });
}
/** How long a video is, told by the player the first time its teacher opens it. */
export async function setLength(input: unknown) {
  return run([...MAKERS], z.object({ id: zId, lesson: zLesson, seconds: z.number().min(1).max(86_400) }), input, async ({ id, lesson, seconds }, user) => {
    await own(id, user); await Course.updateOne({ _id: id, lessons: { $elemMatch: { id: lesson, seconds: 0 } } }, { $set: { "lessons.$.seconds": Math.round(seconds) } }, { timestamps: false }); refresh();
  });
}
const MAX_PICTURE = 200_000;
/** A diagram or screenshot for the notes. It was made small in the browser already. */
export async function addPicture(input: unknown) {
  return run([...MAKERS], z.object({ id: zId, data: z.string().max(280_000, "That picture is too large.") }), input, async ({ id, data }, user) => {
    const c = await own(id, user), jpg = Buffer.from(data, "base64");
    if (jpg.length > MAX_PICTURE || jpg.length < 100 || jpg[0] !== 0xff || jpg[1] !== 0xd8 || jpg[2] !== 0xff) throw new UserError("That picture couldn't be read. Try another one.");
    await rateLimit("course-picture", user.id, 100, 86_400);
    const made = new PostImage({ owner: c.author }), pic = String(made._id), cloud = cloudPhotos() && (await putPhoto(pic, jpg).then(() => true, (err: Error) => { console.warn("[photo]", err.message); return false; }));
    await PostImage.create({ _id: made._id, owner: c.author, cloud, ...(!cloud && { data: jpg }) } as object);
    return { data: { id: pic } };
  });
}
export async function draftNotes(input: unknown) {
  return run([...MAKERS], z.object({ id: zId, title: zText(120, "The name"), about: zOptional(3000) }), input, async ({ id, title, about }, user) => {
    const c = await own(id, user); await rateLimit("course-ai", user.id, 30, 3600);
    return { data: await askForNotes({ course: c.title, topic: c.topic, title, about }) };
  });
}

async function open(id: string, lesson: string) {
  const c = await Course.findOne({ _id: id, published: true }).select("lessons.id").lean<CourseDoc>();
  if (!c) throw new UserError("This course isn't open any more.");
  if (!c.lessons.some((l) => l.id === lesson)) throw new UserError("This lesson has been taken away. Open the course again.");
  return c;
}
/** Remembers the lesson that is open and how far into it, so the video goes on from there on any device. */
export async function keepPlace(input: unknown) {
  return run(["student", "tester", "fellowship"], z.object({ id: zId, lesson: zLesson, place: z.number().min(0).max(86_400) }), input, async ({ id, lesson, place }, user) => {
    await open(id, lesson); await rateLimit("course-place", user.id, 600, 3600);
    await CourseProgress.updateOne({ _id: progressId(id, user.id) }, { $set: { last: lesson, place: Math.floor(place), at: new Date() }, $setOnInsert: { course: id, user: user.id, done: [], doneAt: null } }, { upsert: true });
  });
}
export async function markLesson(input: unknown) {
  return run(["student", "tester", "fellowship"], z.object({ id: zId, lesson: zLesson, on: z.boolean() }), input, async ({ id, lesson, on }, user) => {
    const c = await open(id, lesson), _id = progressId(id, user.id); await rateLimit("course-mark", user.id, 300, 3600);
    const write = () => CourseProgress.updateOne({ _id }, { [on ? "$addToSet" : "$pull"]: { done: lesson }, $set: { last: lesson, place: 0, at: new Date() }, $setOnInsert: { course: id, user: user.id, doneAt: null } }, { upsert: true });
    // Two first marks at once both try to make the record. The one that came second finds it there.
    await write().catch((e: { code?: number }) => { if (e.code !== 11000) throw e; return write(); });
    const p = await CourseProgress.findById(_id).lean<{ done: string[]; doneAt: Date | null }>(), percent = percentOf(p?.done ?? [], c.lessons);
    if (percent === 100 && !p?.doneAt) { await CourseProgress.updateOne({ _id }, { $set: { doneAt: new Date() } }); after(() => cheerCourse(user.id, id)); }
    await syncCourseHomeworkForStudent(id, user.id);
    refresh();
    return { data: { percent } };
  });
}
