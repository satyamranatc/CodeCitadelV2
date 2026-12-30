"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { run, UserError, zId, zOptional, zText } from "@/lib/action";
import { draftLiveCode, draftLiveMcq } from "@/lib/ai";
import { langOf } from "@/lib/labs";
import { DIRECT_MOST } from "@/lib/live-direct";
import { livekitConfigured, muteMics, roomOf } from "@/lib/livekit";
import { deed, fault } from "@/lib/log";
import { LiveActivity, LiveMessage, LiveResponse, LiveSession, User } from "@/lib/models";
import { dayLimit, LIVE_MARKS_A_DAY, rateLimit } from "@/lib/rate-limit";
import type { LiveActivityDoc, LiveResponseDoc, LiveSessionDoc, UserDoc } from "@/lib/types";
import { markHere, markLiveAttendance } from "../attendance";
import { planLive } from "../auto-roll";
import { EMPTY_MS, classForAction } from "../classes";
import { postLiveCard } from "../live-card";
import { refuseBadWords } from "../moderate";
import { inExam } from "../community";
import { activeSession, endSession, gradeLiveCode, touch } from "../live";
import { poke } from "../live-hub";
import { push } from "../push";
import { openRoll, tapInRoom } from "../roll";

const STAFF = ["teacher", "admin"] as const;
async function currentSession(id: string) {
  const session = await activeSession(id);
  if (!session) throw new UserError("The live class has ended.");
  return session;
}

export async function startLive(input: unknown) {
  return run([...STAFF], z.object({ id: zId, title: zOptional(120) }), input, async ({ id, title }, user) => {
    const { batch } = await classForAction(id, user, true);
    let session = await activeSession(id);
    if (!session) {
      const created = await LiveSession.create({
        batch: id,
        teacher: user.id,
        title: title || `${batch.name} live class`,
        meetingProvider: "citadel",
        emptyAt: new Date(Date.now() + EMPTY_MS),
        // A small class needs no video company. A large one would ask too much of the teacher's internet.
        direct: batch.students.length <= DIRECT_MOST || !livekitConfigured(),
      });
      session = created.toObject();
      // Two taps, or two screens, can both find no class and start one. The first stays and the other goes.
      const first = await LiveSession.findOne({ batch: id, status: "live" }).sort({ _id: 1 }).lean<LiveSessionDoc>();
      if (first && String(first._id) !== String(session._id)) { await LiveSession.deleteOne({ _id: session._id }); return { message: "Class is live", data: { sessionId: String(first._id) } }; }
      await Promise.all([postLiveCard(batch, session, user.id), planLive(batch, session).catch((e) => fault("attendance", e))]);
      push(batch.students, { title: "Your class is live", body: title ? `${title}, ${batch.name}` : batch.name, href: `/classes/${id}/live`, channel: "reminders", tag: `live:${id}` });
    }
    revalidatePath(`/classes/${id}`, "layout");
    return { message: "Class is live", data: { sessionId: String(session._id) } };
  });
}
export async function endLive(input: unknown) {
  return run([...STAFF], z.object({ id: zId }), input, async ({ id }, user) => {
    await classForAction(id, user, true);
    await endSession((await currentSession(id))._id, "manual");
    revalidatePath(`/classes/${id}`, "layout");
    return { message: "Live class ended" };
  });
}
export async function joinLive(input: unknown) {
  return run(["student", "tester"], z.object({ id: zId }), input, async ({ id }, user) => {
    await classForAction(id, user);
    const session = await currentSession(id);
    await Promise.all([
      LiveSession.updateOne({ _id: session._id, "attendance.student": { $ne: user.id } }, { $push: { attendance: { student: user.id, joinedAt: new Date() } }, $set: { lastActivityAt: new Date() } }),
      markLiveAttendance(session, user.id),
    ]);
  });
}
/** A card comes up for everyone in the class, in the room or at home: on any page of the site, in the live class, and in the phone app. */
export async function askAttendance(input: unknown) {
  return run([...STAFF], z.object({ id: zId }), input, async ({ id }, user) => {
    const { batch } = await classForAction(id, user, true), session = await currentSession(id);
    await rateLimit("roll", user.id, 12, 600);
    // Two taps, or two screens, ask once.
    if (!(await openRoll(session, user.id))) return { message: "Your class can see it already" };
    poke(id);
    const done = new Set(session.roll?.marks.map((m) => String(m.student))), left = batch.students.filter((s) => !done.has(String(s)));
    // The class's own page, and not the live class: opening that would mark someone in the room as online.
    push(left, { title: "Mark your attendance", body: `${batch.name}: your teacher is taking attendance now.`, href: `/classes/${id}?attendance=1`, channel: "reminders", tag: `roll:${id}`, card: true });
    return { message: "Your class can see it now" };
  });
}
export async function stopAttendance(input: unknown) {
  return run([...STAFF], z.object({ id: zId }), input, async ({ id }, user) => {
    await classForAction(id, user, true);
    await LiveSession.updateOne({ _id: (await currentSession(id))._id, "roll.closedAt": null, roll: { $ne: null } } as object, { $set: { "roll.closedAt": new Date(), lastActivityAt: new Date() } });
    poke(id);
    return { message: "The card is gone from their screens" };
  });
}
/** A student's one tap. It goes into today's register at once, and from then on only the teacher can change it. */
export async function markMyAttendance(input: unknown) {
  return run(["student", "tester"], z.object({ id: zId }), input, async ({ id }, user) => {
    const { batch } = await classForAction(id, user), session = await activeSession(id), roll = session?.roll, is = (s: unknown) => String(s) === user.id, done = roll?.marks.find((m) => is(m.student));
    // A second tap, or another tab. What was sent first stands.
    if (done) return { data: { at: +new Date(done.at), how: done.how } };
    if (!session || !roll || roll.closedAt) {
      const room = await tapInRoom(id, user.id, String(batch.teacherId));
      if (room === "shut") throw new UserError("Your teacher has marked your attendance already. Only they can change it.");
      if (!room) throw new UserError("Attendance is closed now. If you are in class, tell your teacher.");
      return { data: room };
    }
    if (roll.shut.some(is)) throw new UserError("Your teacher has marked your attendance already. Only they can change it.");
    // The register comes first: should the next write fail, they can simply tap again.
    const how = await markHere(id, user.id, session.teacher, session.attendance.some((a) => is(a.student)) ? "online" : "offline"), at = new Date();
    await LiveSession.updateOne({ _id: session._id, "roll.marks.student": { $ne: user.id } } as object, { $push: { "roll.marks": { student: user.id, at, how } }, $set: { lastActivityAt: at } } as object);
    poke(id, 250);
    return { data: { at: +at, how } };
  });
}
/** LiveKit couldn't be reached from the teacher's browser. The same class goes on from browser to browser. */
export async function sendDirect(input: unknown) {
  return run([...STAFF], z.object({ id: zId }), input, async ({ id }, user) => {
    await classForAction(id, user, true);
    await LiveSession.updateOne({ _id: (await currentSession(id))._id }, { direct: true, lastActivityAt: new Date() });
    poke(id);
  });
}
/** Turns off one student's microphone, or everybody's. They can turn it on again when it's their turn. */
export async function muteStudents(input: unknown) {
  return run([...STAFF], z.object({ id: zId, student: zId.optional() }), input, async ({ id, student }, user) => {
    const { batch } = await classForAction(id, user, true), session = await currentSession(id);
    if (!(await muteMics(roomOf(id, String(session._id)), [user.id, String(batch.teacherId)], student))) throw new UserError("That didn't work just now. Try again.");
    return { message: student ? "Microphone turned off" : "Everyone else is muted" };
  });
}
export async function askQuestion(input: unknown) {
  const base = { id: zId, question: zText(4000, "Question"), marks: z.number().min(1).max(50).default(1), explanation: zOptional(2000) };
  const schema = z.discriminatedUnion("type", [
    z.object({ type: z.literal("mcq"), ...base, options: z.array(z.object({ id: z.enum(["A", "B", "C", "D"]), text: zText(500, "Each option") })).min(2, "Add at least two options."), correctAnswer: z.enum(["A", "B", "C", "D"], "Mark which option is correct.") }),
    z.object({ type: z.literal("practical"), ...base, language: zText(30), starterCode: z.string().max(8000).default(""), testCases: z.array(z.object({ input: z.string().max(2000), output: zText(2000, "Expected output") })).min(1, "Add at least one test case.").max(5) }),
  ]);
  return run([...STAFF], schema, input, async ({ id, ...d }, user) => {
    await classForAction(id, user, true);
    if (d.type === "mcq" && !d.options.some((o) => o.id === d.correctAnswer)) throw new UserError("Mark which option is correct.");
    const session = await currentSession(id);
    await LiveActivity.updateMany({ session: session._id, status: "open" }, { status: "closed", closedAt: new Date() });
    await LiveActivity.create({ ...d, session: session._id, batch: id });
    await touch(session._id);
    poke(id);
    // A phone in a pocket or a tab behind others hears of it too. Whoever is looking at the class gets it over the video.
    push(session.attendance.map((a) => a.student), { title: "Your teacher asked a question", body: d.question.slice(0, 140), href: `/live/${id}?tab=discussion`, channel: "reminders", tag: `ask:${id}` });
    return { message: "Question sent to the class" };
  });
}
export async function closeQuestion(input: unknown) {
  return run([...STAFF], z.object({ id: zId, activityId: zId }), input, async ({ id, activityId }, user) => {
    await classForAction(id, user, true);
    await LiveActivity.updateOne({ _id: activityId, batch: id }, { status: "closed", closedAt: new Date() });
    await touch((await currentSession(id))._id);
    poke(id);
    return { message: "Answers are in. The class can see the result." };
  });
}
export async function answerLive(input: unknown) {
  return run(["student"], z.object({ id: zId, activityId: zId, option: z.enum(["A", "B", "C", "D"]).optional(), code: z.string().max(20_000).optional() }), input, async ({ id, activityId, option, code }, user) => {
    await classForAction(id, user);
    const session = await currentSession(id);
    const activity = await LiveActivity.findOne({ _id: activityId, session: session._id }).lean<LiveActivityDoc>();
    if (!activity || activity.status !== "open") throw new UserError("This question is closed.");
    const key = { activity: activityId, student: user.id };
    const prior = await LiveResponse.findOne(key).lean<LiveResponseDoc>();
    const base = { session: session._id, batch: id, submittedAt: new Date(), timeTakenMs: Date.now() - +new Date(activity.openedAt) };

    if (activity.type === "mcq") {
      if (!option || !activity.options.some((o) => o.id === option)) throw new UserError("Choose an option.");
      const changed = prior && prior.selectedOption !== option;
      if (changed && prior.changeCount >= 2) throw new UserError("Your answer is locked after two changes.");
      const isCorrect = option === activity.correctAnswer;
      await LiveResponse.updateOne({ ...key, ...(changed && { changeCount: { $lt: 2 } }) }, {
        $set: { ...base, selectedOption: option, isCorrect, marksEarned: isCorrect ? activity.marks : 0 },
        ...(changed && { $inc: { changeCount: 1 }, $push: { answerHistory: { from: prior.selectedOption, to: option, changedAt: new Date() } } }),
      }, { upsert: !prior });
    } else {
      if (!code?.trim()) throw new UserError("Write your solution before sending it.");
      await rateLimit("livecode", user.id, 15, 600);
      const saved = await LiveResponse.findOneAndUpdate(key, { $set: { ...base, submittedCode: code, pendingReview: true, isCorrect: false, marksEarned: 0, aiFeedback: "" } }, { upsert: true, returnDocument: "after" }).lean<LiveResponseDoc>();
      // The answer is in either way. Past the limit it waits for the teacher.
      if (saved && (await dayLimit("livecode-day", user.id, LIVE_MARKS_A_DAY, "").then(() => true, () => false))) after(() => gradeLiveCode(String(saved._id)));
    }
    await touch(session._id);
    poke(id, 250);
    return { message: "Answer sent" };
  });
}
/** Opens a lab for everyone in the class. Each student gets their own program, which the teacher can watch. */
export async function openLiveLab(input: unknown) {
  const schema = z.object({ id: zId, lang: z.string().refine((k) => Boolean(langOf(k)), "Pick a language from the list."), task: zOptional(1000) });
  return run([...STAFF], schema, input, async ({ id, lang, task }, user) => {
    await classForAction(id, user, true);
    const session = await currentSession(id);
    await LiveSession.updateOne({ _id: session._id }, { lab: { key: String(new Types.ObjectId()), lang, task: task ?? "", openedAt: new Date(), by: user.id }, lastActivityAt: new Date() });
    poke(id);
    return { message: "Lab opened for the class" };
  });
}
export async function closeLiveLab(input: unknown) {
  return run([...STAFF], z.object({ id: zId }), input, async ({ id }, user) => {
    await classForAction(id, user, true);
    const session = await currentSession(id);
    // Students' programs stay saved in their Labs. Only the class's link to them closes.
    await LiveSession.updateOne({ _id: session._id }, { lab: null, lastActivityAt: new Date() });
    poke(id);
    return { message: "Lab closed" };
  });
}
/** Anyone in the class can ask or answer out loud. Students writing an exam can't, as in the community. */
export async function sayLive(input: unknown) {
  return run([], z.object({ id: zId, text: zText(1000, "Your message") }), input, async ({ id, text }, user) => {
    const { canTeach } = await classForAction(id, user), session = await currentSession(id);
    if (await inExam(user)) throw new UserError("The discussion is closed to you until your exam ends.");
    refuseBadWords(text);
    await rateLimit("livesay", user.id, 40, 300);
    await LiveMessage.create({ _id: `${session._id}:${new Types.ObjectId()}`, by: user.id, name: user.name, staff: canTeach, text, at: new Date() } as object);
    await touch(session._id);
    poke(id);
  });
}
export async function unsayLive(input: unknown) {
  return run([], z.object({ id: zId, messageId: zId }), input, async ({ id, messageId }, user) => {
    const { canTeach } = await classForAction(id, user), session = await currentSession(id);
    await LiveMessage.deleteOne({ _id: `${session._id}:${messageId}`, ...(!canTeach && { by: user.id }) } as object);
    await touch(session._id);
    poke(id);
    return { message: "Message removed" };
  });
}
export async function markLiveAnswer(input: unknown) {
  return run([...STAFF], z.object({ id: zId, responseId: zId, marks: z.number().min(0) }), input, async ({ id, responseId, marks }, user) => {
    await classForAction(id, user, true);
    const r = await LiveResponse.findOne({ _id: responseId, batch: id }).lean<LiveResponseDoc>();
    const a = r && (await LiveActivity.findById(r.activity).lean<LiveActivityDoc>());
    if (!a) throw new UserError("That answer was removed.");
    if (marks > a.marks) throw new UserError(`The most this question can score is ${a.marks}.`);
    if (!r.pendingReview && r.marksEarned !== marks) await deed(user, `Changed a mark of ${(await User.findById(r.student).select("name").lean<UserDoc>())?.name ?? "a student"} in a live class from ${r.marksEarned} to ${marks}`);
    await LiveResponse.updateOne({ _id: responseId }, { marksEarned: marks, isCorrect: marks >= a.marks * 0.8, pendingReview: false });
    await touch(r.session);
    poke(id);
    return { message: "Marks saved" };
  });
}
export async function draftWithAi(input: unknown) {
  return run([...STAFF], z.object({ type: z.enum(["mcq", "practical"]), prompt: zText(2000, "Prompt"), language: z.string().max(30).default("python") }), input, async ({ type, prompt, language }, user) => {
    await rateLimit("ai", user.id, 60, 3600);
    return { data: type === "mcq" ? { type, ...(await draftLiveMcq(prompt)) } : { type, ...(await draftLiveCode(prompt, language)) } };
  });
}
