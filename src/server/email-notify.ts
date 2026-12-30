import "server-only";
import { after } from "next/server";
import { isArchitectEmail } from "@/lib/admins";
import { type NewsKind, withKind } from "@/lib/announcement";
import { emailConfigured, sendEmail, sendEmailBatch, type EmailMessage } from "@/lib/email";
import { fmtDateTime } from "@/lib/format";
import { Batch, Member, Online, User } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import type { BatchDoc, ClassworkDoc, ExamDoc, Id, MemberDoc, UserDoc } from "@/lib/types";
import { apartFrom } from "./community";
import { sendPush, withPhone } from "./push";
import type { ReplyNews } from "./reply-news";

/**
 * An email is sent only for what someone would open the app for: marks, a result, an exam, a class timing, and a
 * teacher's post. The month has only so many emails, so likes, follows and replies wait under Activity, and only the Architect is
 * emailed a reply.
 * Nobody hears the same thing twice: whoever has the phone app got it there, and gets no email.
 */
const DAY = 86_400, HERE_MS = 3 * 60_000;
const clip = (s: string, n = 180) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
const first = (name: string) => name.trim().split(/\s+/)[0] ?? name;
/** True the first time in this many seconds, so a changed mark or a busy post doesn't fill an inbox. */
const once = (what: string, seconds: number) => rateLimit("email", what, 1, seconds).then(() => true, () => false);

type Words = Omit<EmailMessage, "to" | "user">;
/** Everyone of these who still wants emails. */
async function inboxes(ids: string[]) {
  const [users, muted] = await Promise.all([User.find({ _id: { $in: ids } }).select("email").lean<UserDoc[]>(), Member.distinct("_id", { _id: { $in: ids }, emailMuted: true })]), off = new Set(muted.map(String));
  return users.flatMap((u) => (u.email && !off.has(String(u._id)) ? [{ to: u.email, user: String(u._id) }] : []));
}
/** Sent once the answer is on its way. An email that fails never breaks what caused it. */
function mail(to: (Id | string)[] | (() => Promise<(Id | string)[]>), words: Words, only: () => Promise<boolean> = async () => true) {
  if (!emailConfigured()) return;
  after(async () => {
    try {
      if (!(await only())) return;
      const ids = [...new Set((typeof to === "function" ? await to() : to).map(String))], phones = await withPhone(ids);
      await sendEmailBatch((await inboxes(ids.filter((id) => !phones.has(id)))).map((who) => ({ ...words, ...who })));
    } catch (e) { console.warn("[email]", e instanceof Error ? e.message : e); }
  });
}

/* ---- Studies ---- */
export const mailReturned = (student: string, teacher: string, classId: string, work: ClassworkDoc, feedback: string) => mail([student], {
  subject: `${first(teacher)} checked your work: ${clip(work.title, 60)}`, preview: feedback ? clip(feedback, 90) : "Open it to see how you did.", art: "editor",
  heading: "Your work is checked", body: `${work.title} is back from ${teacher}.${feedback ? "" : " Open it to see how you did."}`, ...(feedback && { quote: clip(feedback, 400), from: teacher }),
  ctaLabel: work.points === null ? "See your work" : "See your marks", ctaPath: `/classes/${classId}/classwork/${String(work._id)}`, why: "You get this because you turned in work on CodeCitadel.",
}, () => once(`work:${String(work._id)}:${student}`, DAY));

export const mailResult = (student: Id | string, attemptId: string, title: string) => mail([student], {
  subject: `Your ${clip(title, 60)} result is ready`, preview: "See your score and go through every answer.", art: "trophy", heading: "Your result is ready",
  body: `${title} is fully checked. See your score, and go through the answers you missed while the exam is still fresh.`,
  ctaLabel: "See your result", ctaPath: `/attempts/${attemptId}`, why: "You get this because you took this exam.",
}, () => once(`result:${attemptId}`, DAY));

export function mailExam(exam: ExamDoc) {
  const quiz = exam.kind === "quiz", opens = +new Date(exam.startDate), soon = opens > Date.now(), id = String(exam._id);
  mail(async () => (await Batch.find({ _id: { $in: exam.batches } }).select("students").lean<BatchDoc[]>()).flatMap((b) => b.students), {
    subject: `${clip(exam.title, 60)}: ${soon ? `opens ${fmtDateTime(opens)}` : "open now"}`, preview: `${exam.subject}, ${exam.duration} minutes. ${soon ? "Time to get ready." : "Take it when you have a quiet moment."}`, art: "target",
    heading: soon ? `A new ${quiz ? "quiz" : "exam"} is coming` : `A new ${quiz ? "quiz" : "exam"} is open`, body: exam.title,
    facts: [["Subject", exam.subject], [soon ? "Opens" : "Opened", fmtDateTime(opens)], ["Time you get", `${exam.duration} minutes`]],
    ctaLabel: soon ? "See the details" : `Open the ${quiz ? "quiz" : "exam"}`, ctaPath: `/exams/${id}`, why: "You get this because your class has this exam.",
  }, () => once(`exam:${id}`, DAY));
}

export function mailExamFeedback(params: {
  recipients: string[];
  senderId: string;
  senderName: string;
  examId: string;
  examTitle: string;
  message: string;
}) {
  if (!params.recipients.length) return;
  mail(params.recipients, {
    subject: `Exam feedback: ${clip(params.examTitle, 60)}`,
    preview: clip(params.message, 90),
    art: "bubble",
    heading: `Feedback on ${clip(params.examTitle, 80)}`,
    body: `${params.senderName} from management sent feedback on your exam.`,
    quote: clip(params.message, 500),
    from: params.senderName,
    ctaLabel: "Open in Messages",
    ctaPath: `/messages/${params.senderId}`,
    why: "You get this because management sent feedback for an exam you were part of on CodeCitadel.",
  });
}

/** Class Timing and Class Off, the only announcements that are emailed. The other types wait on CodeCitadel, which keeps the month's emails for what can't. */
export const mailUrgent = (batch: Pick<BatchDoc, "_id" | "name" | "students">, teacher: string, message: string, kind: NewsKind) => mail(batch.students, {
  subject: `${withKind(batch.name, kind)}: ${clip(message, 70)}`, preview: `${teacher} wrote to your class.`, art: "bubble", heading: `${kind === "off" ? "Class off" : "Class timing"}: ${batch.name}`, quote: clip(message, 600), from: teacher,
  ctaLabel: "Open your class", ctaPath: `/classes/${String(batch._id)}`, why: `You get this because you are in ${batch.name}.`,
});

/* ---- Community ---- */
/** What someone wrote under the Architect's post, or back to them. Everyone else sees it under Activity and on their phone. Not while you have the site open, where it shows by itself, and at most one in six hours for each post. */
export async function mailReply({ to, from, post, postText, text, answer }: ReplyNews, says: string) {
  if (!emailConfigured()) return;
  const id = String(to), [who] = await inboxes([id]);
  if (!who || !isArchitectEmail(who.to)) return;
  if ((await withPhone([id])).size || (await Online.exists({ _id: id, at: { $gt: new Date(Date.now() - HERE_MS) } }))) return;
  if (!(await once(`reply:${post}:${id}`, DAY / 4))) return;
  await sendEmail({
    ...who, subject: says, preview: clip(text, 90), art: "bubble", heading: says, from: from.name, quote: clip(text, 600),
    about: postText.trim() ? { label: answer ? "The post" : "Your post", text: clip(postText, 140) } : undefined,
    ctaLabel: `Reply to ${first(from.name)}`, ctaPath: `/community/${post}`, why: answer ? "You get this because you wrote under this post." : "You get this because it is your post.",
  });
}

/** A teacher's post, to every student: the first one of the day. On the phone and in the browser, and by email for those without the app. */
export async function tellTeacherPost(author: { id: string; name: string }, postId: string, text: string) {
  if (!text.trim() || !(await once(`post:${author.id}`, DAY))) return;
  const [silent, apart, students] = await Promise.all([Member.find({ $or: [{ emailMuted: true }, { removed: true }] }).select("removed").lean<MemberDoc[]>(), apartFrom(author.id), User.find({ role: "student" }).select("email").lean<UserDoc[]>()]);
  const far = new Set([...silent.filter((m) => m.removed).map((m) => String(m._id)), ...apart, author.id]), skip = new Set(silent.map((m) => String(m._id))), all = students.filter((u) => !far.has(String(u._id)));
  await sendPush(all.map((u) => u._id), { title: `${author.name} shared something`, body: text, href: `/community/${postId}`, channel: "community", tag: `post:${postId}` }).catch((e) => console.warn("[push]", e instanceof Error ? e.message : e));
  if (!emailConfigured()) return;
  const phones = await withPhone(all.map((u) => String(u._id)));
  await sendEmailBatch(all.filter((u) => u.email && !skip.has(String(u._id)) && !phones.has(String(u._id))).map((u) => ({
    to: u.email, user: String(u._id), subject: `${first(author.name)}: ${clip(text, 70)}`, preview: "A new post from your teacher.", art: "books", heading: `${author.name} shared something`, quote: clip(text, 400), from: author.name,
    ctaLabel: "Read the post", ctaPath: `/community/${postId}`, why: "You get this because you study at The Prime Step.",
  })));
}
