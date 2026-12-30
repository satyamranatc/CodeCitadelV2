import "server-only";
import { cache } from "react";
import { after } from "next/server";
import { UserError } from "@/lib/action";
import { AiBusy, aiConfigured, writeFeedback } from "@/lib/ai";
import type { FeedbackView } from "@/lib/app-api";
import { attemptsAllowed, deadlineOf, isOverdue } from "@/lib/exam-core";
import { basisOf, feedbackMode } from "@/lib/feedback-core";
import { AethriaNote, Attempt, Batch, Exam, Feedback, User } from "@/lib/models";
import { dayLimit, rateLimit, REPORTS_A_DAY } from "@/lib/rate-limit";
import type { ReadyUser } from "@/lib/session";
import type { AttemptDoc, BatchDoc, ExamDoc, FeedbackDoc, UserDoc } from "@/lib/types";
import { examKey, writeExamNote } from "./aethria-notes";
import { resultsForStudent } from "./dashboard";
import { finalize, gradePendingCode, withWriting } from "./exams";
import { attemptForPage } from "./results";

/** All AI tries together must finish inside the 60 second server limit. After STUCK_MS the server that was writing is gone. */
const BUDGET_MS = 45_000, STUCK_MS = 75_000, RETRY_MS = 10 * 60_000, MAX_TRIES = 6, DAY = 86_400_000;
type Page = NonNullable<Awaited<ReturnType<typeof attemptForPage>>>;

const modeOf = ({ exam, attempt, latestNo }: Page) => feedbackMode(exam, attempt.status, latestNo < attemptsAllowed(exam));
const age = (d: FeedbackDoc) => Date.now() - +new Date(d.startedAt);
/** Being told "full" is nobody's mistake, so it never uses up the tries. It only waits longer each time, up to five minutes. */
const canTry = (d: FeedbackDoc) => d.status === "busy" || d.tries < MAX_TRIES || age(d) > DAY;
const resting = (d: FeedbackDoc) => d.status === "busy" && age(d) < Math.min(10, d.tries) * 30_000;

/**
 * Who a student should ask about this exam: the teacher of the class it was set for, then a teacher of
 * any class they are in, and for someone in no class, whoever made the exam.
 */
export async function teacherFor(exam: Pick<ExamDoc, "teacherId" | "batches" | "subject">, studentId: string) {
  const classes = await Batch.find({ students: studentId }).select("teacherId archivedAt").populate("subjectId", "name").sort({ createdAt: -1 }).lean<(BatchDoc & { subjectId?: { name: string } | null })[]>();
  const setFor = new Set((exam.batches ?? []).map(String)), maker = String(exam.teacherId);
  const fit = (b: (typeof classes)[number]) => (setFor.has(String(b._id)) ? 8 : 0) + (String(b.teacherId) === maker ? 4 : 0) + (b.subjectId?.name === exam.subject ? 2 : 0) + (b.archivedAt ? 0 : 1);
  const best = classes.sort((a, b) => fit(b) - fit(a))[0];
  const people = await User.find({ _id: { $in: [best?.teacherId, exam.teacherId].filter(Boolean) } }).select("name").lean<UserDoc[]>();
  const name = (id?: unknown) => people.find((u) => String(u._id) === String(id))?.name;
  return name(best?.teacherId) ?? name(exam.teacherId) ?? "";
}

/** What the result page should show: the saved feedback, or plainly why there is none yet. */
export async function feedbackFor(page: Page): Promise<FeedbackView> {
  const view = await stateOf(page);
  return view.content ? { ...view, teacher: await teacherFor(page.exam, String(page.attempt.studentId)) } : view;
}
async function stateOf(page: Page): Promise<FeedbackView> {
  const nothing = (state: FeedbackView["state"]): FeedbackView => ({ state, content: null, at: null });
  const { attempt, staff, items } = page;
  if (attempt.status === "in-progress" || !items.length) return nothing("none");
  const doc = await Feedback.findById(attempt._id).lean<FeedbackDoc>();
  const saved = doc?.content ? { content: doc.content, at: doc.readyAt ? new Date(doc.readyAt).toISOString() : null } : null;
  if (staff) return saved ? { state: "ready", ...saved } : nothing("none");

  const mode = modeOf(page);
  // A reopened exam hides saved feedback that explains the answers, until it closes again.
  if (!mode || (doc?.withAnswers && mode !== "full")) return nothing("later");
  if (items.some((x) => x.a.needsReview)) return saved ? { state: "ready", ...saved } : nothing("marking");
  const show = (state: FeedbackView["state"]) => ({ state, content: saved?.content ?? null, at: saved?.at ?? null });
  if (doc?.status === "ready" && doc.basis === basisOf(items)) return show("ready");
  if (!aiConfigured()) return saved ? show("ready") : nothing("none");
  if (!doc) return nothing("todo");
  if (doc.status === "working" && age(doc) < STUCK_MS) return show("working");
  if (doc.status === "busy") return show(resting(doc) ? "busy" : "todo");
  if (!canTry(doc)) return show(saved ? "ready" : "failed");
  // Marks changed since it was written, or an old failure: start again without being asked.
  return show(doc.status === "ready" || age(doc) > RETRY_MS ? "todo" : "failed");
}

export async function beginFeedback(attemptId: string, user: ReadyUser) {
  const go = await claim(attemptId, user);
  if (go) after(async () => { await go(); await tell(attemptId).catch(warn); });
}
/** Only one writer at a time per attempt, however many tabs or phones have the page open. Gives back the writing itself, or null when there is nothing to write. */
async function claim(attemptId: string, user: Pick<ReadyUser, "id" | "role">): Promise<(() => Promise<void>) | null> {
  const page = await attemptForPage(attemptId, user as ReadyUser);
  if (!page || page.staff) throw new UserError("That result isn't available.");
  const { exam, items } = page, mode = modeOf(page);
  if (!mode) throw new UserError("Feedback opens after the exam closes.");
  if (!items.length) throw new UserError("The questions of this exam were removed, so there is nothing to look at.");
  if (items.some((x) => x.a.needsReview)) throw new UserError("Feedback comes after all your answers are marked.");
  if (!aiConfigured()) throw new UserError("Feedback isn't switched on yet.");
  const existing = await Feedback.findById(attemptId).lean<FeedbackDoc>(), basis = basisOf(items), startedAt = new Date();
  if (existing?.status === "ready" && existing.basis === basis) return null;
  if (existing && !canTry(existing)) throw new UserError("This didn't work several times. Try again tomorrow.");
  if (existing && ((existing.status === "working" && age(existing) < STUCK_MS) || resting(existing))) return null;
  await rateLimit("feedback", user.id, 40, 3600);
  await dayLimit("feedback-day", user.id, REPORTS_A_DAY, "You’ve had a lot of feedback today. The next one can be written tomorrow.");
  if (existing) {
    const claimed = await Feedback.updateOne({ _id: attemptId, startedAt: existing.startedAt, status: existing.status }, { $set: { status: "working", startedAt }, $inc: { tries: 1 } });
    if (!claimed.modifiedCount) return null; // another tab got there first
  } else {
    try { await Feedback.create({ _id: attemptId, student: user.id, exam: exam._id, subject: exam.subject, status: "working", startedAt, tries: 1 } as object); }
    catch (err) { if ((err as { code?: number }).code === 11000) return null; throw err; }
  }
  return () => write(page, mode === "full", startedAt, basis);
}

/* ---- Aethria tells the student ---- */
const warn = (err: unknown) => console.warn("[report]", err instanceof Error ? err.message : err);
/** Sends the report by private message, once the student may see it and it is written. `late` sends the marks without a report, for when the AI couldn't write one. Practice quizzes stay quiet: people take them many times a day. */
async function tell(attemptId: string, late = false) {
  const attempt = await Attempt.findById(attemptId).lean<AttemptDoc>(), found = attempt && (await Exam.findById(attempt.examId).lean<ExamDoc>()), exam = found && (await withWriting(found));
  if (!attempt || !exam || exam.selfPractice || attempt.answers.some((a) => a.needsReview)) return;
  const mode = feedbackMode(exam, attempt.status, (attempt.attemptNo ?? 1) < attemptsAllowed(exam)); if (!mode) return;
  const doc = await Feedback.findById(attemptId).lean<FeedbackDoc>(), ready = doc?.status === "ready" && doc.content && (mode === "full" || !doc.withAnswers) ? doc : null;
  if (ready || late || !aiConfigured()) await writeExamNote(attempt, exam, ready);
}
/** Writes the report of one attempt if it isn't there, then has Aethria send it. False when the AI is too busy to go on. */
async function report(attemptId: string, late = false) {
  const attempt = await Attempt.findById(attemptId).select("studentId examId status answers.needsReview").lean<AttemptDoc>();
  if (!attempt || attempt.status === "in-progress" || attempt.answers.some((a) => a.needsReview) || (await AethriaNote.exists({ _id: examKey(attemptId) }))) return true;
  if (!(await Exam.exists({ _id: attempt.examId, selfPractice: { $ne: true } }))) return true;
  // "Not yet" and "not possible" are ordinary answers here. Whatever is there afterwards is what gets sent.
  const go = await claim(attemptId, { id: String(attempt.studentId), role: "student" }).catch((err) => { if (!(err instanceof UserError)) warn(err); return null; });
  await go?.(); await tell(attemptId, late);
  return !go || (await Feedback.exists({ _id: attemptId, status: "busy" })) === null;
}
/** For after an exam is handed in: marks what is waiting, then the report. When this was the last one of a class, its results have just opened for everybody. */
export async function finishExam(attemptId: string) {
  const until = Date.now() + 30_000;
  try {
    await gradePendingCode(attemptId); await report(attemptId);
    const a = await Attempt.findById(attemptId).select("examId").lean<AttemptDoc>();
    if (a && (await Exam.exists({ _id: a.examId, answerVisibility: "after-close", status: "expired" }))) await reportRecent({ exam: String(a.examId), until });
  } catch (err) { warn(err); }
}
const RECENT = 2 * DAY, LATE = 12 * 3600_000;
/** Everybody who hasn't heard yet: results that opened when an exam closed, and those the AI was too busy for. Stops when time is up or the AI is full, and goes on next time. */
export async function reportRecent({ exam, until = Date.now() + 10_000 }: { exam?: string; until?: number } = {}) {
  try {
    if (!(await rateLimit("aethria-reports", exam ?? "all", 1, 60).then(() => true, () => false))) return 0;
    const since = new Date(Date.now() - RECENT), closed = exam ? [exam] : (await Exam.find({ status: "expired", updatedAt: { $gt: since } }).select("_id").lean<ExamDoc[]>()).map((e) => e._id);
    const rows = await Attempt.find({ status: { $ne: "in-progress" }, submittedAt: { $gt: new Date(Date.now() - 30 * DAY) }, $or: [...(exam ? [] : [{ submittedAt: { $gt: since } }]), { examId: { $in: closed } }] }).select("examId status attemptNo submittedAt").sort({ submittedAt: 1 }).limit(1000).lean<AttemptDoc[]>();
    const [told, exams] = await Promise.all([AethriaNote.distinct("_id", { _id: { $in: rows.map((r) => examKey(r._id)) } }), Exam.find({ _id: { $in: rows.map((r) => r.examId) }, selfPractice: { $ne: true } }).select("status startDate endDate duration answerVisibility maxAttempts selfPractice answersOpen updatedAt").lean<(ExamDoc & { updatedAt: Date })[]>()]), had = new Set(told as string[]);
    const by = new Map(await Promise.all(exams.map(async (e) => [String(e._id), { ...e, ...(await withWriting(e)) }] as const)));
    let done = 0;
    for (const r of rows) {
      const e = by.get(String(r.examId));
      if (!e || had.has(examKey(r._id)) || !feedbackMode(e, r.status, (r.attemptNo ?? 1) < attemptsAllowed(e))) continue;
      if (Date.now() > until) break;
      const open = e.answerVisibility === "after-close" ? Math.max(+new Date(r.submittedAt ?? 0), +new Date(e.updatedAt)) : +new Date(r.submittedAt ?? 0);
      if (!(await report(String(r._id), Date.now() - open > LATE))) break;
      done++;
    }
    return done;
  } catch (err) { warn(err); return 0; }
}

async function write({ attempt, exam, items }: Page, full: boolean, startedAt: Date, basis: string) {
  // If this ran so long that someone else took over, their result stands.
  const mine = { _id: attempt._id, startedAt };
  try {
    const student = String(attempt.studentId), ended = +new Date(attempt.submittedAt ?? Date.now());
    const [results, notes] = await Promise.all([
      resultsForStudent(student),
      Feedback.find({ student, subject: exam.subject, _id: { $ne: attempt._id }, "content.topics": { $exists: true } }).sort({ readyAt: -1 }).limit(8).select("content.topics.name").lean<FeedbackDoc[]>(),
    ]);
    const past = results.filter((r) => !r.pending && r.exam?.subject === exam.subject && String(r.attempt._id) !== String(attempt._id) && +new Date(r.attempt.submittedAt ?? 0) < ended)
      .slice(0, 5).reverse().map((r) => ({ title: r.exam!.title, percentage: r.attempt.percentage }));
    const topics = [...new Set(notes.flatMap((n) => n.content?.topics.map((t) => t.name) ?? []))].slice(0, 15);
    const content = await writeFeedback({ exam, attempt, items, past, topics, full }, BUDGET_MS);
    await Feedback.updateOne(mine, { $set: { status: "ready", content, withAnswers: full, basis, readyAt: new Date(), tries: 0 } });
  } catch (err) {
    console.warn("[feedback]", err instanceof Error ? err.message : err);
    await Feedback.updateOne(mine, { $set: { status: err instanceof AiBusy ? "busy" : "failed" } }).catch(() => {});
  }
}

/** An exam left open when the browser closed is handed in with its saved answers, so history is complete. */
export const closeOverdue = cache(async (studentId: string) => {
  const open = await Attempt.find({ studentId, status: "in-progress" }).select("examId startedAt extraMinutes").lean<AttemptDoc[]>();
  if (!open.length) return;
  const minutes = new Map((await Exam.find({ _id: { $in: open.map((a) => a.examId) } }).select("duration").lean<ExamDoc[]>()).map((e) => [String(e._id), e.duration]));
  const late = open.filter((a) => { const m = minutes.get(String(a.examId)); return m !== undefined && isOverdue(deadlineOf(a, m)); }).map((a) => String(a._id));
  if (!late.length) return;
  await Promise.all(late.map((id) => finalize(id, "time")));
  after(() => Promise.all(late.map(finishExam)));
});
