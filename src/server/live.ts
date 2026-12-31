import "server-only";
import { cache } from "react";
import { isValidObjectId, Types } from "mongoose";
import { aiConfigured, gradeCode } from "@/lib/ai";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import { closeRoom, roomOf } from "@/lib/livekit";
import { Batch, LiveActivity, LiveMessage, LiveResponse, LiveSession, User } from "@/lib/models";
import type { AnyId, BatchDoc, LiveActivityDoc, LiveMessageDoc, LiveResponseDoc, LiveSessionDoc, UserDoc } from "@/lib/types";
import { finalizeSessionAttendance } from "./attendance";
import { EMPTY_MS, IDLE_LIMIT_MS } from "./classes";
import { closeLiveCard } from "./live-card";
import { clearSignals } from "./live-peers";
import { asking } from "./roll";

export async function endSession(id: AnyId, reason: "manual" | "idle-timeout" | "empty", at?: Date) {
  const now = new Date();
  const endedAt = at ?? now;
  const s = await LiveSession.findOneAndUpdate(
    { _id: id, status: "live" },
    { status: "ended", endedAt, endReason: reason },
  )
    .select("batch teacher direct startedAt attendance roll open")
    .lean<LiveSessionDoc>();
  await LiveActivity.updateMany({ session: id, status: "open" }, { status: "closed", closedAt: now });
  // Closing the room sends everybody out of the video. Otherwise it would run on, minute by minute, in every open tab.
  await Promise.all([
    clearSignals(id),
    closeLiveCard(id),
    s && !s.direct && closeRoom(roomOf(String(s.batch), String(id))),
    // A meeting has no register to write into.
    s && !s.open && finalizeSessionAttendance(s),
  ]);
}
/** Starts a live class or a meeting. Two taps, or two screens, can both find none and start one: the first stays, and the other goes. */
export async function beginSession(d: Pick<LiveSessionDoc, "title" | "direct"> & { batch: string; teacher: string; open?: true }) {
  const mine = (await LiveSession.create({ ...d, meetingProvider: "citadel", emptyAt: later(Date.now()) } as object)) as unknown as { _id: AnyId; toObject: () => LiveSessionDoc };
  const first = await LiveSession.findOne({ batch: d.batch, status: "live" }).sort({ _id: 1 }).lean<LiveSessionDoc>();
  if (!first || String(first._id) === String(mine._id)) return { session: mine.toObject(), fresh: true };
  await LiveSession.deleteOne({ _id: mine._id });
  return { session: first, fresh: false };
}
export async function activeSession(batchId: AnyId) {
  const session = await LiveSession.findOne({ batch: batchId, status: "live" }).lean<LiveSessionDoc>();
  if (session?.emptyAt && Date.now() >= +new Date(session.emptyAt)) { await endAsEmpty(session); return null; }
  if (session && Date.now() - +new Date(session.lastActivityAt ?? session.startedAt) > IDLE_LIMIT_MS) {
    await endSession(session._id, "idle-timeout");
    return null;
  }
  return session;
}

/* ---- Nobody there ---- */
type Left = Pick<LiveSessionDoc, "_id" | "startedAt" | "emptyAt">;
/** It may be noticed much later, so the end that is written down is when the last person was there. Reports count the hours from it. */
const endAsEmpty = (s: Left) => endSession(s._id, "empty", new Date(Math.max(+new Date(s.startedAt), +new Date(s.emptyAt!) - EMPTY_MS)));
const later = (now: number) => new Date(now + EMPTY_MS);
const MARK_MS = 60_000, marked = new Map<string, number>();
/**
 * Somebody is in this live class, so its end moves on: the teacher, or a student who has joined. Looking around isn't being there. Every
 * open screen says so again and again, and it is written down once a minute. A class whose time ran out stays over: whoever comes then finds it ended, like everybody else.
 */
export async function someoneHere(id: AnyId) {
  const key = String(id), now = Date.now();
  if (now - (marked.get(key) ?? 0) < MARK_MS) return;
  if (marked.size > 200) marked.clear();
  marked.set(key, now);
  try { await LiveSession.updateOne({ _id: id, status: "live", emptyAt: { $not: { $lte: new Date(now) } } } as object, { $max: { emptyAt: later(now) } }, { timestamps: false }); }
  catch (e) { marked.delete(key); throw e; }
}
/** Ends the classes that nobody is in any more. Whoever is anywhere on the site brings this along. Only the last two days are read, which the index on _id finds. */
export async function endEmpty() {
  const now = Date.now(), since = Types.ObjectId.createFromTime(Math.floor(now / 1000) - 2 * 86_400);
  for (const s of await LiveSession.find({ _id: { $gt: since }, status: "live", emptyAt: { $lte: new Date(now) } } as object).select("startedAt emptyAt").lean<LiveSessionDoc[]>()) await endAsEmpty(s);
}
/** For pages: asked alongside the class itself, and once for the layout and the page together. */
export const liveNow = cache(async (id: string) => (isValidObjectId(id) ? (await connectDb(), activeSession(id)) : null));
/** Also how open screens learn that something changed: the live hub watches `updatedAt`. */
export const touch = (id: AnyId) => LiveSession.updateOne({ _id: id }, { $set: { lastActivityAt: new Date() }, $max: { emptyAt: later(Date.now()) } });

/** Looked up by question, which is indexed. By session, the database would read every answer ever given. */
const answersTo = (questions: LiveActivityDoc[]) => LiveResponse.find({ activity: { $in: questions.map((q) => q._id) } }).lean<LiveResponseDoc[]>().exec();

/** Everything in a live class, read once and then shown to each person through `viewLive`. */
export async function loadLive(batchId: AnyId) {
  const session = await activeSession(batchId);
  if (!session) return null;
  const questions = LiveActivity.find({ session: session._id }).sort({ createdAt: -1 }).lean<LiveActivityDoc[]>().exec();
  const [activities, responses, students, messages] = await Promise.all([
    questions, questions.then(answersTo),
    // In a meeting the people are whoever came in, by the names they came with.
    session.open ? session.attendance.map((a) => ({ _id: a.student, name: a.name || "Guest" }) as UserDoc) : cached(`roster:${batchId}`, 20_000, async () => {
      const batch = await Batch.findById(batchId).select("students").lean<BatchDoc>();
      return User.find({ _id: { $in: batch?.students ?? [] } }).select("name photo").sort({ name: 1 }).lean<UserDoc[]>().exec();
    }),
    LiveMessage.find({ _id: { $gte: `${session._id}:`, $lt: `${session._id};` } }).sort({ _id: -1 }).limit(100).lean<LiveMessageDoc[]>().exec(),
  ]);
  const byActivity = Map.groupBy(responses, (r) => String(r.activity));
  return {
    session, activities, byActivity, students, messages: messages.sort((a, b) => +a.at - +b.at), names: new Map(students.map((s) => [String(s._id), s.name])),
    present: new Set(session.attendance.map((a) => String(a.student))),
  };
}
/** Room for everybody a video can carry, and an end to it for a script that keeps coming in under new names. */
export const MEETING_MOST = 500;
/** Somebody comes into a meeting. It is only who is here now: no register, and nothing that lasts after it. */
export async function enterMeeting(session: Pick<LiveSessionDoc, "_id">, who: { id: string; name: string }) {
  const came = await LiveSession.updateOne({ _id: session._id, status: "live", "attendance.student": { $ne: who.id }, [`attendance.${MEETING_MOST - 1}`]: { $exists: false } } as object, { $push: { attendance: { student: who.id, joinedAt: new Date(), name: who.name } }, $set: { lastActivityAt: new Date() } } as object);
  return came.modifiedCount > 0 || Boolean(await LiveSession.exists({ _id: session._id, "attendance.student": who.id } as object));
}
/** Whose code the whole class sees. */
export const labHost = (s: LiveSessionDoc) => s.lab?.by ?? String(s.teacher);
export type LiveData = NonNullable<Awaited<ReturnType<typeof loadLive>>>;
export const isIn = (data: LiveData, userId: string, canTeach: boolean) => canTeach || data.present.has(userId);

/** What one person may see. Pure, so one read of the class can serve everybody in it. */
export function viewLive(data: LiveData | null, userId: string, canTeach: boolean) {
  if (!data) return { live: false as const };
  const { session, activities, byActivity, names, present } = data, students = canTeach ? data.students : [], roll = session.roll, shut = new Set(roll?.shut.map(String)), marked = new Map(roll?.marks.map((m) => [String(m.student), { at: +new Date(m.at), how: m.how }]));
  return {
    live: true as const, id: String(session._id), title: session.title, ...(session.open && { open: true as const }), startedAt: +new Date(session.startedAt),
    direct: session.direct === true, starter: String(session.teacher), host: labHost(session), presentCount: present.size, joined: present.has(userId),
    // Labs opened before `by` was kept belong to the person who started the class.
    lab: session.lab ? { key: session.lab.key, lang: session.lab.lang, task: session.lab.task, by: labHost(session) } : null,
    messages: data.messages.map((m) => ({ id: m._id.split(":")[1]!, name: m.name, staff: m.staff, text: m.text, at: +new Date(m.at), mine: String(m.by) === userId })),
    // Someone in the room may never open the live class, so `present`, which is about the live class, doesn't say it all. `marked` is their own tap, and `away` the ones the teacher has marked absent or off since asking.
    roster: students.map((s) => { const id = String(s._id); return { id, name: s.name, photo: s.photo, present: present.has(id), marked: (!shut.has(id) && marked.get(id)) || null, away: shut.has(id) }; }),
    // For a student, open means that they still have to answer.
    roll: roll ? { key: roll.key, open: canTeach ? !roll.closedAt : asking(session, userId), at: +new Date(roll.openedAt), ...(roll.until && { until: +new Date(roll.until), byItself: Boolean(roll.closedAt && +new Date(roll.closedAt) >= +new Date(roll.until)) }) } : null,
    /** When the card comes up by itself, for the teacher. */ rollDue: canTeach && !roll && session.rollDue ? +new Date(session.rollDue) : null,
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

/** Everyone who came: into the live class, or by marking themselves from the room. Not the ones the teacher took off again. */
const cameTo = (s: LiveSessionDoc) => { const away = new Set(s.roll?.shut.map(String)); return new Set([...s.attendance, ...(s.roll?.marks ?? [])].map((a) => String(a.student)).filter((id) => !away.has(id))); };
export async function pastSessions(batchId: AnyId, userId: string) {
  const sessions = await LiveSession.find({ batch: batchId, status: "ended" }).sort({ endedAt: -1 }).limit(20).lean<LiveSessionDoc[]>();
  const ids = sessions.map((s) => s._id);
  const acts = await LiveActivity.find({ session: { $in: ids } }).select("session marks").lean<LiveActivityDoc[]>();
  const resps = await LiveResponse.find({ activity: { $in: acts.map((a) => a._id) } }).select("session student isCorrect marksEarned").lean<LiveResponseDoc[]>();
  return sessions.map((s) => {
    const is = (x: { session: unknown }) => String(x.session) === String(s._id);
    const came = cameTo(s), questions = acts.filter(is), all = resps.filter(is), mine = all.filter((r) => String(r.student) === userId);
    return {
      id: String(s._id), title: s.title, startedAt: s.startedAt, endedAt: s.endedAt, attendance: came.size,
      questions: questions.length, possible: questions.reduce((n, a) => n + a.marks, 0),
      accuracy: all.length ? Math.round((all.filter((r) => r.isCorrect).length / all.length) * 100) : null,
      attended: came.has(userId), myMarks: mine.reduce((n, r) => n + r.marksEarned, 0),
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
    // The marks say one thing and the tests another, so it stays with the teacher.
    if (!g.fits) return;
    // Skip if the student has sent newer code meanwhile; that version gets its own grading run.
    await LiveResponse.updateOne({ _id: r._id, submittedCode: r.submittedCode, pendingReview: true }, {
      marksEarned: g.marksEarned, isCorrect: g.isCorrect, aiFeedback: g.feedback, testResults: g.testResults, pendingReview: false,
    });
    await touch(r.session);
  } catch (err) {
    console.warn("[live grading] left for teacher:", err instanceof Error ? err.message : err);
  }
}
