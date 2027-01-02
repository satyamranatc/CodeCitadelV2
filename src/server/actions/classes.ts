"use server";
import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { run, UserError, zId, zLinks, zOptional, zText, zUrl } from "@/lib/action";
import { BLANK, FARTHEST, MOST_CLASSES, NEWS_KIND_IDS } from "@/lib/announcement";
import { aiConfigured, evaluateNotebook } from "@/lib/ai";
import { fmtDateTime, fromLocalInput } from "@/lib/format";
import { roleOf } from "@/lib/admins";
import { canCheck } from "@/lib/checks";
import { putOut, roomOf } from "@/lib/livekit";
import { deed } from "@/lib/log";
import { Announcement, Batch, ClassPlan, Classwork, Comment, Course, LiveSession, Member, Submission, Subject, User } from "@/lib/models";
import { prepareCopiedLectures } from "@/lib/lecture-playlist";
import { notebookHtmlToText, sanitizeNotebookHtml } from "@/lib/notebook-templates";
import { callsAethria, personIn, zMentions } from "@/lib/mentions";
import { filesInWords, MOST_FILES, MOST_LINKS, resourcesInWords } from "@/lib/post-files";
import { dayLimit, NOTEBOOK_LOOKS, NOTEBOOK_LOOKS_A_DAY, rateLimit } from "@/lib/rate-limit";
import type { AnnouncementDoc, BatchDoc, ClassPlanDoc, ClassworkDoc, LiveSessionDoc, SubmissionDoc, UserDoc } from "@/lib/types";
import { MOST } from "@/lib/homework";
import { aethriaInClass } from "../aethria";
import { cancelPlan, keyIn, plan, postNow, roomToWait, sendPlanNow, wentThrough } from "../announcements";
import { noCallsAt } from "../calls";
import { dropFilesOf, filesToPost } from "../class-files";
import { classForAction } from "../classes";
import { inExam } from "../community";
import { keepMentions, kept } from "../mentions";
import { joinedCourseHomework, publishedCoursesCatalogue, syncCourseHomework } from "../course-homework";
import { joinedHomework, syncHomework, tidy } from "../homework";

import { refuseBadWords } from "../moderate";
import { mailReturned } from "../email-notify";
import { push } from "../push";
import { startPlan } from "./plan";

const STAFF = ["teacher", "admin"] as const;
const refresh = (id: string) => revalidatePath(`/classes/${id}`, "layout");
const zDate = z.union([z.literal(""), z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, "Enter a valid date and time.")]).default("");

async function newCode() {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L: codes get read aloud in class
  for (;;) {
    const code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
    if (!(await Batch.exists({ code }))) return code;
  }
}

const classFields = { name: zText(100, "Class name"), section: zOptional(60), room: zOptional(60), description: zOptional(500), subjectId: z.union([zId, z.literal("")]).default("") };
const PLAN = /^plan:/;
/** The admin makes classes and gives each one its teacher. */
async function teacherNamed(id: string) {
  const u = await User.findById(id).select("role isApproved email").lean<UserDoc>(), role = u && roleOf(u);
  if (!u || !(role === "admin" || (role === "teacher" && u.isApproved))) throw new UserError("Pick a teacher from the list.");
  return id;
}
const tell = (teacher: string, admin: string, id: string, name: string) => { if (teacher !== admin) push([teacher], { title: "You have a new class", body: name, href: `/classes/${id}`, channel: "reminders" }); };
export async function createClass(input: unknown) {
  return run(["admin"], z.object({ ...classFields, teacherId: zId.optional(), subjectId: z.union([zId, z.literal(""), z.string().max(40).regex(PLAN)]).default("") }), input, async ({ subjectId: chosen, teacherId, ...d }, user) => {
    const teacher = teacherId ? await teacherNamed(teacherId) : user.id;
    const key = PLAN.test(chosen) ? chosen.slice(5) : "", subjectId = key ? "" : chosen;
    const batch = await Batch.create({ ...d, code: await newCode(), teacherId: teacher, subjectId: subjectId || undefined, studentsCanComment: true });
    tell(teacher, user.id, String(batch._id), batch.name);
    if (key) { const added = await startPlan({ id: String(batch._id), key }); if (!added.ok) return { message: "Class created. Add its syllabus from the Syllabus tab.", data: { id: String(batch._id) } }; }
    revalidatePath("/classes");
    return { message: "Class created", data: { id: String(batch._id) } };
  });
}
export async function updateClass(input: unknown) {
  return run([...STAFF], z.object({ id: zId, ...classFields, teacherId: zId.optional(), studentsCanComment: z.boolean() }), input, async ({ id, subjectId, teacherId, ...d }, user) => {
    const { batch } = await classForAction(id, user, true), admin = user.role === "admin", moved = admin && teacherId && teacherId !== String(batch.teacherId) ? await teacherNamed(teacherId) : null;
    // What is taught and who teaches it are the admin's to choose. From a teacher both are left as they were.
    await Batch.updateOne({ _id: id }, { $set: { ...d, ...(moved && { teacherId: moved }), ...(admin && subjectId && { subjectId }) }, ...(admin && !subjectId && { $unset: { subjectId: 1 } }) });
    if (moved) tell(moved, user.id, id, d.name);
    refresh(id);
    return { message: "Class saved" };
  });
}
export async function resetCode(input: unknown) {
  return run([...STAFF], z.object({ id: zId }), input, async ({ id }, user) => {
    await classForAction(id, user, true);
    await Batch.updateOne({ _id: id }, { code: await newCode() });
    refresh(id);
    return { message: "New class code created. The old code and invite link no longer work." };
  });
}
export async function setArchived(input: unknown) {
  return run([...STAFF], z.object({ id: zId, archived: z.boolean() }), input, async ({ id, archived }, user) => {
    const { batch } = await classForAction(id, user, true);
    await Batch.updateOne({ _id: id }, { archivedAt: archived ? new Date() : null });
    await deed(user, `${archived ? "Archived" : "Restored"} the class ${batch.name}`);
    revalidatePath("/classes", "layout");
    return { message: archived ? "Class archived" : "Class restored" };
  });
}

async function enrol(batch: Pick<BatchDoc, "_id" | "subjectId">, studentId: string) {
  await Batch.updateOne({ _id: batch._id }, { $addToSet: { students: studentId } });
  const subject = batch.subjectId && (await Subject.findById(batch.subjectId).select("name").lean());
  if (subject) await User.updateOne({ _id: studentId }, { $addToSet: { enrolledSubjects: subject.name } });
  await Promise.all([joinedHomework(batch._id, studentId), joinedCourseHomework(batch._id, studentId)]);
}
export async function joinClass(input: unknown) {
  return run(["student"], z.object({ code: zText(12, "Class code") }), input, async ({ code }, user) => {
    await rateLimit("join", user.id, 10, 600);
    const batch = await Batch.findOne({ code: code.replace(/\s/g, "").toUpperCase(), archivedAt: null }).lean<BatchDoc>();
    if (!batch) throw new UserError("No class uses that code. Check it with your teacher.");
    await enrol(batch, user.id);
    revalidatePath("/classes");
    return { message: `You joined ${batch.name}`, data: { id: String(batch._id) } };
  });
}
export async function leaveClass(input: unknown) {
  return run(["student"], z.object({ id: zId }), input, async ({ id }, user) => {
    await Batch.updateOne({ _id: id }, { $pull: { students: user.id } });
    revalidatePath("/classes");
    return { message: "You left the class" };
  });
}
export async function addStudent(input: unknown) {
  return run([...STAFF], z.object({ id: zId, email: z.email("Enter a valid email address.") }), input, async ({ id, email }, user) => {
    const { batch } = await classForAction(id, user, true);
    await rateLimit("add-student", user.id, 100, 3600);
    const student = await User.findOne({ email: email.toLowerCase(), role: "student" }).select("name").lean();
    if (!student) throw new UserError("No student account uses that email. Share the class code so they can join after signing up.");
    await enrol(batch, String(student._id));
    push([student._id], { title: "You were added to a class", body: batch.name, href: `/classes/${id}`, channel: "reminders" });
    refresh(id);
    return { message: `${student.name} added` };
  });
}
export async function removeStudent(input: unknown) {
  return run([...STAFF], z.object({ id: zId, studentId: zId }), input, async ({ id, studentId }, user) => {
    const { batch } = await classForAction(id, user, true);
    await Batch.updateOne({ _id: id }, { $pull: { students: studentId } });
    await deed(user, `Removed a student from ${batch.name}`);
    // If a class is on right now, they leave its video too.
    const live = await LiveSession.findOne({ batch: id, status: "live" }).select("_id").lean<LiveSessionDoc>();
    if (live) await putOut(roomOf(id, String(live._id)), studentId);
    refresh(id);
    return { message: "Student removed. Their past work is kept." };
  });
}

/* ---- Stream ---- */
const zAttached = z.union([zId.transform((id) => ({ id, title: "" })), z.object({ id: zId, title: zOptional(120) })]);
const zAnnouncement = z.object({
  id: zId, /** More classes of the same teacher that get it too. */ also: z.array(zId).max(MOST_CLASSES, `Choose at most ${MOST_CLASSES} more classes.`).default([]), /** Made once for each draft, so pressing Post twice still posts it once. */ key: zId.optional(), message: zOptional(4000), kind: z.enum(NEWS_KIND_IDS, "Choose Resource, Casual or Class time.").optional(),
  files: z.array(zAttached).max(MOST_FILES, `Add at most ${MOST_FILES} files.`).default([]), links: z.array(z.object({ label: zText(120, "The name of each link"), url: zUrl })).max(MOST_LINKS, `Add at most ${MOST_LINKS} links.`).default([]),
  /** When it goes out, in India's time. Empty means now. */ at: zDate, mentions: zMentions,
});
const POSTED = "Announcement posted", withCalls = (calls: string) => ({ message: `${POSTED}. ${calls}` });
export async function postAnnouncement(input: unknown) {
  return run([...STAFF], zAnnouncement, input, async ({ id, also, key, message: words, kind, files: asked, links, at, mentions }, user) => {
    // Each class is checked like the one that is open, and nothing goes out before all of them are.
    const classes = [...new Map((await Promise.all([id, ...also].map((c) => classForAction(c, user, true)))).map(({ batch }) => [String(batch._id), batch])).values()], batch = classes[0]!, closed = classes.slice(1).find((b) => b.archivedAt);
    if (closed) throw new UserError(`${closed.name} is archived. Untick it and post again.`);
    const when = at ? fromLocalInput(at) : null, quiet = when && kind === "off" ? noCallsAt(when) : "", many = classes.length > 1 ? ` in ${classes.length} classes` : "", done = { message: when ? `It goes out on ${fmtDateTime(when)}${many}${quiet && `. ${quiet}`}` : `${POSTED}${many}` };
    const all = classes.map((b, i) => ({ b, key: key && i ? keyIn(key, b._id) : key })), sent = await Promise.all(all.map(({ b, key }) => key && wentThrough(key, b._id, user.id))), left = all.filter((_, i) => !sent[i]);
    if (!left.length) return done;
    if (words.includes(BLANK)) throw new UserError(`Write the time where it says ${BLANK}.`);
    if (links.length && kind !== "resource") throw new UserError("Links with a name go on a Resource.");
    if (when && +when < Date.now() + 30_000) throw new UserError("Choose a time that is still to come.");
    if (when && +when > Date.now() + FARTHEST * 86_400_000) throw new UserError(`Choose a time in the next ${FARTHEST} days.`);
    const files = await filesToPost(batch._id, user.id, [...new Map(asked.map((f) => [f.id, f])).values()], left.length < all.length);
    if (!words && !files.length && !links.length) throw new UserError("Write something, or add a file or a link.");
    const added = !files.length && !links.length ? "" : kind === "resource" ? resourcesInWords([...files.map((f) => f.title ?? f.name), ...links.map((l) => l.label)]) : filesInWords(files);
    const draft = { kind, message: words || added, ...kept(await keepMentions(user, words, mentions)), files, links, ...(words && files.length && { told: `${words}\n\n${added}` }) };
    if (when) await roomToWait(left.map(({ b }) => b));
    const calls = (await Promise.all(left.map(async ({ b, key }) => { const c = (when ? await plan(b, user, draft, when, key) : await postNow(b, user, draft, key)) ?? ""; return c && many ? `${b.name}: ${c}` : c; }))).filter(Boolean);
    classes.forEach((b) => refresh(String(b._id)));
    return calls.length ? { message: `${done.message}. ${calls.join(" ")}` } : done;
  }, "announcements:class");
}
const onePlan = z.object({ id: zId, planId: zId });
export async function cancelAnnouncement(input: unknown) {
  return run([...STAFF], onePlan, input, async ({ id, planId }, user) => { const { batch } = await classForAction(id, user, true); await cancelPlan(batch._id, planId); refresh(id); return { message: "Cancelled. Nobody was told." }; });
}
export async function sendAnnouncementNow(input: unknown) {
  return run([...STAFF], onePlan, input, async ({ id, planId }, user) => { const { batch } = await classForAction(id, user, true); const calls = await sendPlanNow(batch._id, planId); refresh(id); return calls ? withCalls(calls) : { message: POSTED }; }, "announcements:class");
}
/** They opened the class, so nothing in it is new any more. */
export async function sawClass(input: unknown) {
  return run([], z.object({ id: zId }), input, async ({ id }, user) => {
    await classForAction(id, user);
    await Member.updateOne({ _id: user.id }, { $set: { [`classSeen.${id}`]: new Date() } }, { upsert: true });
  });
}
export async function deleteAnnouncement(input: unknown) {
  return run([...STAFF], z.object({ id: zId, announcementId: zId }), input, async ({ id, announcementId }, user) => {
    await classForAction(id, user, true);
    const gone = await Announcement.findOneAndDelete({ _id: announcementId, batchId: id }).lean<AnnouncementDoc>();
    after(() => dropFilesOf(gone));
    if (gone) await Comment.deleteMany({ parent: announcementId, batch: id });
    refresh(id);
    return { message: "Announcement deleted" };
  });
}
export async function addComment(input: unknown) {
  return run([], z.object({ id: zId, parent: zId, text: zText(2000, "Comment"), privateFor: zId.optional(), mentions: zMentions }), input, async ({ id, parent, text, privateFor, mentions }, user) => {
    const { batch, canTeach } = await classForAction(id, user);
    refuseBadWords(text);
    await rateLimit("comment", user.id, 40, 3600);
    if (privateFor && !canTeach && privateFor !== user.id) throw new UserError("You can't comment there.");
    if (!privateFor && !canTeach && batch.studentsCanComment === false) throw new UserError("Your teacher has turned off comments in this class.");
    const news = await Announcement.exists({ _id: parent, batchId: id }), work = news ? null : await Classwork.findOne({ _id: parent, batch: id, ...(canTeach ? {} : { status: "published" }) }).select("title").lean<ClassworkDoc>();
    if (!news && !work) throw new UserError("That post was removed.");
    const here = new Set([String(batch.teacherId), ...batch.students.map(String)]), names = await keepMentions(user, text, mentions);
    await Comment.create({ batch: id, parent, text, ...kept(names), author: user.id, privateFor: privateFor ?? null });
    // Aethria comes wherever she is called and needs no place in the class. Only a student in the middle of an exam gets no answer.
    if (callsAethria(text) && !(await inExam(user))) after(() => aethriaInClass({ batch, parent, from: { id: user.id, name: user.name }, text, privateFor }));
    // Whoever is named hears that, in place of "commented". In private nobody else can read it, so nobody else is told.
    const named = privateFor ? [] : [...new Set(names.flatMap((m) => personIn(m) ?? []))].filter((p) => p !== user.id && here.has(p));
    const at = { body: work?.title ?? batch.name, href: work ? `/classes/${id}/classwork/${parent}` : `/classes/${id}`, channel: "reminders" as const };
    if (named.length) push(named, { title: `${user.name} mentioned you`, ...at, tag: `comment:${parent}`, card: true });
    // In private, the other one of the two. In front of the class, its teacher and whoever wrote there before. It says who wrote, never what.
    push(async () => {
      const teacher = String(batch.teacherId);
      const who = privateFor ? [canTeach ? privateFor : teacher] : [teacher, ...(await Comment.distinct("author", { parent, privateFor: null })).map(String)];
      return [...new Set(who)].filter((p) => p !== user.id && here.has(p) && !named.includes(p));
    }, { title: `${user.name} commented`, ...at, ...(work && privateFor && !canTeach && { href: `${at.href}?student=${user.id}` }), tag: `comment:${parent}` });
    refresh(id);
  });
}
export async function deleteComment(input: unknown) {
  return run([], z.object({ id: zId, commentId: zId }), input, async ({ id, commentId }, user) => {
    const { canTeach } = await classForAction(id, user);
    await Comment.deleteOne({ _id: commentId, batch: id, ...(canTeach ? {} : { author: user.id }) });
    refresh(id);
    return { message: "Comment deleted" };
  });
}

/* ---- Classwork ---- */
const NOTES_ARE_ADMINS = "Only the admin adds or changes study material.";
const zCode = z.object({
  lang: z.string().refine(canCheck, "Pick a language from the list."), starter: z.string().max(20_000).default(""), solution: z.string().max(20_000).default(""),
  tests: z.array(z.object({ input: z.string().max(2000).default(""), output: z.string().max(3000, "An expected output can be at most 3,000 characters."), hidden: z.boolean().default(false) })).min(1, "Add at least one test.").max(12)
    .refine((t) => t.every((x) => x.output.trim()), "Every test needs an expected output."),
});
const zPaper = z.enum(["classic", "cream", "grid", "sky"]);
const zNotebook = z.object({
  topics: z.array(z.string().trim().min(1).max(240)).max(25).default([]),
  criteria: z.array(z.string().trim().min(1).max(200)).max(12).default([]),
  templateId: z.string().trim().max(80).default(""),
  theme: zPaper.default("cream"),
});
export async function listAssignableCourses() {
  return run([...STAFF], z.object({}).optional(), {}, async () => ({
    data: await publishedCoursesCatalogue(),
  }));
}

export async function saveClasswork(input: unknown) {
  const schema = z.object({
    id: zId, classworkId: zId.optional(), type: z.enum(["assignment", "material"]), title: zText(200, "Title"),
    instructions: zOptional(40_000), topic: zOptional(80), links: zLinks, dueAt: zDate, allowLate: z.boolean().default(true),
    points: z.number().min(1).max(1000).nullable().default(null), status: z.enum(["draft", "published"]),
    // Left out by the phone app, which then keeps the problem as it is.
    code: zCode.nullable().optional(),
    /** Homework picked from Practice. */
    practice: z.array(z.string().max(90)).max(MOST, `Pick at most ${MOST} questions.`).optional(),
    /** Homework assigned from Courses (finish this course). */
    courseId: z.union([zId, z.literal("")]).nullable().optional(),
    /** Theory / writing notebook assignment configuration. */
    notebook: zNotebook.nullable().optional(),
  });
  return run([...STAFF], schema, input, async ({ id, classworkId, dueAt, practice: picked, courseId: pickedCourse, notebook, ...d }, user) => {
    const { batch } = await classForAction(id, user, true), old = classworkId ? await Classwork.findOne({ _id: classworkId, batch: id }).select("type status practice courseId").lean<ClassworkDoc>() : null;
    if (user.role !== "admin" && (d.type === "material" || old?.type === "material")) throw new UserError(NOTES_ARE_ADMINS);
    const isAssignment = d.type === "assignment";
    const resolvedCourseId = isAssignment && pickedCourse ? pickedCourse : null;
    if (resolvedCourseId) {
      const exists = await Course.exists({ _id: resolvedCourseId, published: true });
      if (!exists) throw new UserError("Pick a published course from the list.");
    }
    const practice = isAssignment && !resolvedCourseId ? picked && tidy(picked) : [];
    if (!resolvedCourseId && picked?.length && !practice?.length) throw new UserError("Those questions aren't in Practice any more. Pick again.");
    const cleanInstructions = notebook ? sanitizeNotebookHtml(d.instructions) : d.instructions;
    const notebookField = notebook !== undefined ? { notebook: isAssignment && !resolvedCourseId && !practice?.length && !d.code ? notebook : null } : {};
    const courseField = pickedCourse !== undefined ? { courseId: resolvedCourseId } : {};
    const doc = {
      ...d,
      instructions: cleanInstructions,
      ...(practice && { practice }),
      ...courseField,
      ...notebookField,
      ...(isAssignment && !resolvedCourseId && !practice?.length && !notebook ? {} : { code: null }),
      dueAt: isAssignment && dueAt ? fromLocalInput(dueAt) : null,
      points: isAssignment ? d.points : null,
    };
    if (classworkId) { if (!(await Classwork.updateOne({ _id: classworkId, batch: id }, doc)).matchedCount) throw new UserError("This isn't in this class any more."); }
    else classworkId = String((await Classwork.create({ ...doc, batch: id, createdBy: user.id }))._id);
    if (practice?.length || old?.practice?.length) { const now = await Classwork.findOne({ _id: classworkId, batch: id }).lean<ClassworkDoc>(); if (now) await syncHomework(now, batch.students.map(String)); }
    if (resolvedCourseId || old?.courseId) { const now = await Classwork.findOne({ _id: classworkId, batch: id }).lean<ClassworkDoc>(); if (now) await syncCourseHomework(now, batch.students.map(String)); }
    // Only the first time it is published. Fixing a spelling mistake is no news.
    if (d.status === "published" && old?.status !== "published") push(batch.students, { title: resolvedCourseId ? "New course homework" : practice?.length ? "New homework" : notebook ? "New notebook assignment" : isAssignment ? "New assignment" : "New notes in class", body: `${d.title}, ${batch.name}`, href: `/classes/${id}/classwork/${classworkId}`, channel: "reminders" });
    refresh(id);
    return { message: d.status === "draft" ? "Draft saved" : "Published to the class", data: { id: classworkId } };
  });
}
export async function deleteClasswork(input: unknown) {
  return run([...STAFF], z.object({ id: zId, classworkId: zId }), input, async ({ id, classworkId }, user) => {
    await classForAction(id, user, true);
    if (user.role !== "admin" && (await Classwork.exists({ _id: classworkId, batch: id, type: "material" }))) throw new UserError(NOTES_ARE_ADMINS);
    if (await Submission.exists({ classwork: classworkId, batch: id, status: { $ne: "draft" } }))
      throw new UserError("Students have already turned in work here. Switch it to draft to hide it instead.");
    await Promise.all([
      Classwork.deleteOne({ _id: classworkId, batch: id }), Submission.deleteMany({ classwork: classworkId, batch: id }),
      Comment.deleteMany({ parent: classworkId, batch: id }),
    ]);
    refresh(id);
    return { message: "Deleted" };
  });
}

async function gradeNotebookSubmission(batchId: string, classworkId: string, studentId: string) {
  try {
    const [work, sub] = await Promise.all([
      Classwork.findOne({ _id: classworkId, batch: batchId }).lean<ClassworkDoc>(),
      Submission.findOne({ classwork: classworkId, student: studentId }).lean<SubmissionDoc>(),
    ]);
    if (!work?.notebook || !sub || sub.status === "draft") return null;
    const studentText = sub.notebookHtml ? notebookHtmlToText(sub.notebookHtml) : sub.text;
    if (!studentText.trim()) return null;
    const review = await evaluateNotebook({
      title: work.title,
      instructions: notebookHtmlToText(work.instructions || ""),
      topics: work.notebook.topics ?? [],
      criteria: work.notebook.criteria ?? [],
      maxMarks: work.points ?? 100,
      studentText,
    });
    if (!review) return null;
    await Submission.updateOne({ _id: sub._id }, { $set: { aiReview: review } });
    return review;
  } catch {
    return null;
  }
}

export async function saveWork(input: unknown) {
  const schema = z.object({
    id: zId,
    classworkId: zId,
    text: z.string().max(50_000).default(""),
    notebookHtml: z.string().max(120_000).optional(),
    paper: zPaper.optional(),
    links: zLinks,
    turnIn: z.boolean(),
  });
  return run(["student", "tester"], schema, input, async ({ id, classworkId, text, notebookHtml, paper, links, turnIn }, user) => {
    await classForAction(id, user);
    const work = await Classwork.findOne({ _id: classworkId, batch: id, type: "assignment", status: "published" }).lean<ClassworkDoc>();
    if (!work) throw new UserError("This assignment is no longer available.");
    if (work.practice?.length) throw new UserError("Solve the questions in Practice. This homework hands itself in.");
    if (work.courseId) throw new UserError("Finish the assigned course lessons to complete this homework. It hands itself in automatically.");
    const late = Boolean(work.dueAt && Date.now() > +new Date(work.dueAt));
    if (turnIn && late && !work.allowLate) throw new UserError("The due date has passed and late work isn't accepted.");
    const isNotebook = Boolean(work.notebook);
    // An older phone app sends plain text only. It becomes the page, so notes never end up empty.
    const cleanHtml = isNotebook ? sanitizeNotebookHtml(notebookHtml ?? text.split(/\n+/).filter((l) => l.trim()).map((l) => `<p>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`).join("")) : undefined;
    const finalText = isNotebook ? (notebookHtmlToText(cleanHtml ?? "") || text) : text;
    if (turnIn && !finalText.trim() && !links.length) {
      throw new UserError(isNotebook ? "Write your notes in the notebook before turning in." : "Add your answer or a link before turning in.");
    }
    const key = { classwork: classworkId, student: user.id };
    const current = await Submission.findOne(key).lean<SubmissionDoc>();
    if (current?.status === "turned_in" && !turnIn) throw new UserError("Unsubmit first to change your work.");
    await Submission.updateOne(key, {
      $set: {
        text: finalText,
        ...(isNotebook ? { notebookHtml: cleanHtml, aiReview: null, ...(paper && { paper }) } : {}),
        links,
        ...(turnIn ? { status: "turned_in", turnedInAt: new Date(), late } : { status: "draft" }),
      },
      $setOnInsert: { batch: id },
    }, { upsert: true });
    // Handing in always works. Only the AI's look at it has a limit, because everybody shares the AI.
    const look = turnIn && isNotebook && aiConfigured() && (await (async () => {
      await dayLimit("notebook-look", `${classworkId}:${user.id}`, NOTEBOOK_LOOKS, "");
      await dayLimit("notebook-looks", user.id, NOTEBOOK_LOOKS_A_DAY, "");
    })().then(() => true, () => false));
    if (turnIn && isNotebook) await Submission.updateOne(key, { $set: { noLook: !look } });
    if (look) {
      after(async () => {
        await gradeNotebookSubmission(id, classworkId, user.id);
      });
    }
    refresh(id);
    return { message: turnIn ? (look ? "Turned in. A first look is on its way." : "Turned in") : "Draft saved" };
  });
}
/** Saves a notebook quietly while it is being written. It never touches work that is turned in or already marked. */
export async function keepNotebook(input: unknown) {
  return run(["student", "tester"], z.object({ id: zId, classworkId: zId, notebookHtml: z.string().max(120_000), paper: zPaper, links: zLinks }), input, async ({ id, classworkId, notebookHtml, paper, links }, user) => {
    await classForAction(id, user);
    if (!(await Classwork.exists({ _id: classworkId, batch: id, status: "published", notebook: { $ne: null } }))) throw new UserError("This notebook is no longer available.");
    const key = { classwork: classworkId, student: user.id }, clean = sanitizeNotebookHtml(notebookHtml), kept = { notebookHtml: clean, text: notebookHtmlToText(clean), paper, links };
    if ((await Submission.updateOne({ ...key, status: "draft" }, { $set: kept })).matchedCount) return {};
    if ((await Submission.updateOne(key, { $setOnInsert: { ...kept, batch: id, status: "draft" } }, { upsert: true })).matchedCount) throw new UserError("This notebook is already turned in.");
    return {};
  });
}
export async function unsubmitWork(input: unknown) {
  return run(["student", "tester"], z.object({ id: zId, classworkId: zId }), input, async ({ id, classworkId }, user) => {
    await classForAction(id, user);
    const done = await Submission.updateOne({ classwork: classworkId, student: user.id, status: "turned_in" }, { status: "draft", turnedInAt: null, late: false });
    if (!done.modifiedCount) throw new UserError("Your teacher has already returned this work.");
    refresh(id);
    return { message: "Unsubmitted. Turn it in again when you're ready." };
  });
}
export async function evaluateStudentNotebook(input: unknown) {
  return run([...STAFF], z.object({ id: zId, classworkId: zId, studentId: zId }), input, async ({ id, classworkId, studentId }, user) => {
    await classForAction(id, user, true);
    if (!aiConfigured()) throw new UserError("AI evaluation is not configured on this server.");
    await rateLimit("notebook-ai", user.id, 120, 3600);
    const review = await gradeNotebookSubmission(id, classworkId, studentId);
    if (!review) throw new UserError("Could not evaluate this notebook right now. Make sure the student has turned in written notes.");
    refresh(id);
    return { message: "AI evaluation updated", data: { review } };
  });
}
export async function returnWork(input: unknown) {
  const schema = z.object({ id: zId, classworkId: zId, studentId: zId, grade: z.number().min(0).nullable(), feedback: zOptional(4000) });
  return run([...STAFF], schema, input, async ({ id, classworkId, studentId, grade, feedback }, user) => {
    const { batch } = await classForAction(id, user, true);
    const work = await Classwork.findOne({ _id: classworkId, batch: id }).lean<ClassworkDoc>();
    if (!work || !batch.students.some((s) => String(s) === studentId)) throw new UserError("That student is no longer in this class.");
    if (grade !== null && work.points !== null && grade > work.points) throw new UserError(`The most this assignment can score is ${work.points}.`);
    const before = await Submission.findOne({ classwork: classworkId, student: studentId }).select("status grade").lean<SubmissionDoc>();
    await Submission.updateOne({ classwork: classworkId, student: studentId }, {
      $set: { grade, feedback, status: "returned", returnedAt: new Date(), auto: false }, $setOnInsert: { batch: id },
    }, { upsert: true });
    if (before?.status === "returned" && before.grade !== null && before.grade !== grade) await deed(user, `Changed the marks of ${(await User.findById(studentId).select("name").lean<UserDoc>())?.name ?? "a student"} in “${work.title}” from ${before.grade} to ${grade ?? "none"}`);
    push([studentId], { title: "Your work was returned", body: work.title, href: `/classes/${id}/classwork/${classworkId}`, channel: "reminders", tag: `work:${classworkId}` });
    mailReturned(studentId, user.name, id, work, feedback);
    refresh(id);
    return { message: "Returned to student" };
  });
}

/* ---- Lectures ---- */
export async function saveLecture(input: unknown) {
  const url = z.union([z.literal(""), z.string().trim().max(1000).regex(/^https?:\/\/\S+$/i, "Links must start with http:// or https://")]).default("");
  const schema = z.object({
    id: zId,
    lectureId: zId.optional(),
    title: zText(200, "Title"),
    description: zOptional(4000),
    moduleTitle: zOptional(300),
    tags: z.array(z.string().trim().min(1).max(200)).max(80).default([]),
    youtubeUrl: url,
    notesUrl: url,
    date: z.string().regex(/^\d{4}-\d\d-\d\d$/).optional(),
  });
  return run(["teacher", "admin"], schema, input, async ({ id, lectureId, date, tags, ...d }, user) => {
    await classForAction(id, user, true);
    const when = date ? new Date(`${date}T12:00:00+05:30`) : new Date();
    const cleanTags = [...new Set(tags)];
    if (lectureId) await Batch.updateOne({ _id: id, "lectures._id": lectureId }, { $set: Object.fromEntries(Object.entries({ ...d, tags: cleanTags, ...(date && { date: when }) }).map(([k, v]) => [`lectures.$.${k}`, v])) });
    else await Batch.updateOne({ _id: id }, { $push: { lectures: { ...d, tags: cleanTags, date: when } } });
    refresh(id);
    revalidatePath("/lectures");
    return { message: "Lecture saved" };
  });
}
export async function deleteLecture(input: unknown) {
  return run(["teacher", "admin"], z.object({ id: zId, lectureId: zId }), input, async ({ id, lectureId }, user) => {
    await classForAction(id, user, true);
    await Batch.updateOne({ _id: id }, { $pull: { lectures: { _id: lectureId } } });
    refresh(id);
    revalidatePath("/lectures");
    return { message: "Lecture deleted" };
  });
}

/** Copies the entire lecture playlist (manual lectures + recorded class videos) from one classroom into another. */
export async function copyLecturePlaylist(input: unknown) {
  const schema = z.object({
    sourceClassId: zId,
    targetClassId: zId,
    skipDuplicates: z.boolean().default(true),
    preserveDates: z.boolean().default(true),
  });
  return run(["teacher", "admin"], schema, input, async ({ sourceClassId, targetClassId, skipDuplicates, preserveDates }, user) => {
    if (sourceClassId === targetClassId) {
      throw new UserError("Pick a different classroom to paste the playlist into.");
    }
    await rateLimit("copy-playlist", user.id, 30, 3600);
    // Verify teaching permission on BOTH source and target classrooms.
    const [{ batch: sourceBatch }, { batch: targetBatch }, sourcePlan] = await Promise.all([
      classForAction(sourceClassId, user, true),
      classForAction(targetClassId, user, true),
      ClassPlan.findById(sourceClassId).select("days.title days.part days.startedAt days.doneAt days.videos").lean<Pick<ClassPlanDoc, "days"> | null>(),
    ]);

    const { toInsert, skippedCount, sourceCount } = prepareCopiedLectures({
      sourceLectures: sourceBatch.lectures ?? [],
      sourcePlanDays: sourcePlan?.days ?? [],
      targetLectures: targetBatch.lectures ?? [],
      skipDuplicates,
      preserveDates,
    });

    if (sourceCount === 0) {
      throw new UserError(`"${sourceBatch.name}" doesn't have any lectures to copy yet.`);
    }
    if (toInsert.length === 0) {
      return {
        message: `All ${skippedCount} ${skippedCount === 1 ? "lecture is" : "lectures are"} already in ${targetBatch.name}.`,
        data: { copied: 0, skipped: skippedCount, targetClassName: targetBatch.name },
      };
    }

    await Batch.updateOne(
      { _id: targetClassId },
      { $push: { lectures: { $each: toInsert } } },
    );
    refresh(targetClassId);
    revalidatePath("/lectures");

    const skippedNote = skippedCount > 0 ? ` (${skippedCount} already there, skipped)` : "";
    return {
      message: `Copied ${toInsert.length} ${toInsert.length === 1 ? "lecture" : "lectures"} into ${targetBatch.name}${skippedNote}.`,
      data: { copied: toInsert.length, skipped: skippedCount, targetClassName: targetBatch.name },
    };
  });
}
