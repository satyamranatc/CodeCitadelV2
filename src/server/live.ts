import "server-only";
import { cache } from "react";
import { isValidObjectId } from "mongoose";
import { aiConfigured, gradeCode } from "@/lib/ai";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import { Batch, LiveActivity, LiveMessage, LiveResponse, LiveSession, User } from "@/lib/models";
import type { AnyId, BatchDoc, LiveActivityDoc, LiveMessageDoc, LiveResponseDoc, LiveSessionDoc, UserDoc } from "@/lib/types";
import { IDLE_LIMIT_MS } from "./classes";
import { markLiveStreamAnnouncementEnded } from "./google-meet";
import { clearSignals } from "./live-peers";

export async function endSession(id: AnyId, reason: "manual" | "idle-timeout") {
  const now = new Date();
  await LiveSession.updateOne({ _id: id, status: "live" }, { status: "ended", endedAt: now, endReason: reason });
  await LiveActivity.updateMany({ session: id, status: "open" }, { status: "closed", closedAt: now });
  await Promise.all([clearSignals(id), markLiveStreamAnnouncementEnded(id)]);
}
export async function activeSession(batchId: AnyId) {
  const session = await LiveSession.findOne({ batch: batchId, status: "live" }).lean<LiveSessionDoc>();
  if (session && Date.now() - +new Date(session.lastActivityAt ?? session.startedAt) > IDLE_LIMIT_MS) {
    await endSession(session._id, "idle-timeout");
    return null;
  }
  return session;
}
/** For pages: asked alongside the class itself, and once for the layout and the page together. */
export const liveNow = cache(async (id: string) => (isValidObjectId(id) ? (await connectDb(), activeSession(id)) : null));
/** Also how open screens learn that something changed: the live hub watches `updatedAt`. */
export const touch = (id: AnyId) => LiveSession.updateOne({ _id: id }, { lastActivityAt: new Date() });

/** Looked up by question, which is indexed. By session, the database would read every answer ever given. */
const answersTo = (questions: LiveActivityDoc[]) => LiveResponse.find({ activity: { $in: questions.map((q) => q._id) } }).lean<LiveResponseDoc[]>().exec();

/** Everything in a live class, read once and then shown to each person through `viewLive`. */
export async function loadLive(batchId: AnyId) {
  const session = await activeSession(batchId);
  if (!session) return null;
  const questions = LiveActivity.find({ session: session._id }).sort({ createdAt: -1 }).lean<LiveActivityDoc[]>().exec();
  const [activities, responses, students, messages, batchMeta] = await Promise.all([
    questions, questions.then(answersTo),
    cached(`roster:${batchId}`, 20_000, async () => {
      const batch = await Batch.findById(batchId).select("students").lean<BatchDoc>();
      return User.find({ _id: { $in: batch?.students ?? [] } }).select("name photo").sort({ name: 1 }).lean<UserDoc[]>().exec();
    }),
    LiveMessage.find({ _id: { $gte: `${session._id}:`, $lt: `${session._id};` } }).sort({ _id: -1 }).limit(100).lean<LiveMessageDoc[]>().exec(),
    Batch.findById(batchId).select("googleMeet.spaceName").lean<Pick<BatchDoc, "googleMeet">>(),
  ]);
  const byActivity = Map.groupBy(responses, (r) => String(r.activity));
  return {
    session, activities, byActivity, students, messages: messages.sort((a, b) => +a.at - +b.at), names: new Map(students.map((s) => [String(s._id), s.name])),
    present: new Set(session.attendance.map((a) => String(a.student))),
    meetConfigured: Boolean(batchMeta?.googleMeet?.spaceName),
  };
}
/** Whose code the whole class sees. */
export const labHost = (s: LiveSessionDoc) => s.lab?.by ?? String(s.teacher);
export type LiveData = NonNullable<Awaited<ReturnType<typeof loadLive>>>;

/** What one person may see. Pure, so one read of the class can serve everybody in it. */
export function viewLive(data: LiveData | null, userId: string, canTeach: boolean) {
  if (!data) return { live: false as const };
  const { session, activities, byActivity, names, present, meetConfigured } = data, students = canTeach ? data.students : [];
  const meetJoins = (session.meetJoins ?? []).map((j) => ({
    student: String(j.student),
    name: names.get(String(j.student)) ?? "Student",
    status: j.status,
    requestedAt: +new Date(j.requestedAt),
    redirectedAt: j.redirectedAt ? +new Date(j.redirectedAt) : null,
    verifiedJoinedAt: j.verifiedJoinedAt ? +new Date(j.verifiedJoinedAt) : null,
    verifiedLeftAt: j.verifiedLeftAt ? +new Date(j.verifiedLeftAt) : null,
    source: j.source,
  }));
  return {
    live: true as const, id: String(session._id), title: session.title, startedAt: +new Date(session.startedAt),
    host: labHost(session), presentCount: present.size, joined: present.has(userId),
    meetConfigured,
    meetJoinCount: meetJoins.length,
    meetJoins: canTeach ? meetJoins : [],
    // Labs opened before `by` was kept belong to the person who started the class.
    lab: session.lab ? { key: session.lab.key, lang: session.lab.lang, task: session.lab.task, by: labHost(session) } : null,
    messages: data.messages.map((m) => ({ id: m._id.split(":")[1]!, name: m.name, staff: m.staff, text: m.text, at: +new Date(m.at), mine: String(m.by) === userId })),
    roster: students.map((s) => ({ id: String(s._id), name: s.name, photo: s.photo, present: present.has(String(s._id)) })),
    activities: activities.map((a) => {
      const own = byActivity.get(String(a._id)) ?? [];
      const mine = own.find((r) => String(r.student) === userId);
      // Students see the split and the answer only once the question closes, so early votes can't sway later ones.
      const reveal = canTeach || a.status === "closed";
      return {
        id: String(a._id), type: a.type, language: a.language, question: a.question, options: a.options, marks: a.marks,
        open: a.status === "open", openedAt: +new Date(a.openedAt), starterCode: a.starterCode,
        samples: a.testCases.filter((t) => t.isSample !== false).map(({ input, output }) => ({ input, output })),
        correctAnswer: reveal ? a.correctAnswer : null, explanation: reveal ? a.explanation : "",
        // Left at 0 for students until it closes: a count that moves with every vote would send the whole class an update each time.
        responses: reveal ? own.length : 0,
        correct: reveal ? own.filter((r) => r.isCorrect).length : null,
        counts: reveal ? Object.fromEntries(a.options.map((o) => [o.id, own.filter((r) => r.selectedOption === o.id).length])) : null,
        answers: canTeach ? own.map((r) => ({
          id: String(r._id), student: String(r.student), name: names.get(String(r.student)) ?? "Student", option: r.selectedOption, code: r.submittedCode,
          isCorrect: r.isCorrect, marks: r.marksEarned, pending: Boolean(r.pendingReview), feedback: r.aiFeedback,
        })) : [],
        mine: mine ? {
          option: mine.selectedOption, code: mine.submittedCode, changesLeft: Math.max(0, 2 - mine.changeCount),
          // Marks on an open multiple-choice question would give the answer away while it can still be changed.
          pending: Boolean(mine.pendingReview), feedback: mine.aiFeedback, marks: reveal || a.type === "practical" ? mine.marksEarned : 0,
          isCorrect: reveal ? mine.isCorrect : null,
        } : null,
      };
    }),
  };
}
export const liveState = async (batchId: AnyId, userId: string, canTeach: boolean) => viewLive(await loadLive(batchId), userId, canTeach);
export type LiveState = Awaited<ReturnType<typeof liveState>>;
export type LiveRoom = Extract<LiveState, { live: true }>;

export async function pastSessions(batchId: AnyId, userId: string) {
  const sessions = await LiveSession.find({ batch: batchId, status: "ended" }).sort({ endedAt: -1 }).limit(20).lean<LiveSessionDoc[]>();
  const ids = sessions.map((s) => s._id);
  const acts = await LiveActivity.find({ session: { $in: ids } }).select("session marks").lean<LiveActivityDoc[]>();
  const resps = await LiveResponse.find({ activity: { $in: acts.map((a) => a._id) } }).select("session student isCorrect marksEarned").lean<LiveResponseDoc[]>();
  return sessions.map((s) => {
    const is = (x: { session: unknown }) => String(x.session) === String(s._id);
    const questions = acts.filter(is), all = resps.filter(is), mine = all.filter((r) => String(r.student) === userId);
    return {
      id: String(s._id), title: s.title, startedAt: s.startedAt, endedAt: s.endedAt, attendance: s.attendance.length,
      questions: questions.length, possible: questions.reduce((n, a) => n + a.marks, 0),
      accuracy: all.length ? Math.round((all.filter((r) => r.isCorrect).length / all.length) * 100) : null,
      attended: s.attendance.some((a) => String(a.student) === userId), myMarks: mine.reduce((n, r) => n + r.marksEarned, 0),
    };
  });
}

export async function gradeLiveCode(responseId: string) {
  if (!aiConfigured()) return;
  const r = await LiveResponse.findById(responseId).lean<LiveResponseDoc>();
  const a = r && (await LiveActivity.findById(r.activity).lean<LiveActivityDoc>());
  if (!r || !a) return;
  try {
    const g = await gradeCode({ question: a.question, language: a.language, code: r.submittedCode, testCases: a.testCases, maxMarks: a.marks });
    // Skip if the student has sent newer code meanwhile; that version gets its own grading run.
    await LiveResponse.updateOne({ _id: r._id, submittedCode: r.submittedCode, pendingReview: true }, {
      marksEarned: g.marksEarned, isCorrect: g.isCorrect, aiFeedback: g.feedback, testResults: g.testResults, pendingReview: false,
    });
    await touch(r.session);
  } catch (err) {
    console.warn("[live grading] left for teacher:", err instanceof Error ? err.message : err);
  }
}
