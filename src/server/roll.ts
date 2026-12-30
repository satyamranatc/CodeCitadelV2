import "server-only";
import { Types } from "mongoose";
import { isAttended, type Here, type Mark } from "@/lib/attendance";
import { dayKey } from "@/lib/format";
import { AutoRoll, LiveSession } from "@/lib/models";
import { isLearnerRole } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { AutoRollDoc, LiveSessionDoc, RollDoc } from "@/lib/types";
import { markHere, registerId } from "./attendance";
import { classesNow } from "./class-news";
import { stillLive } from "./classes";
import { inExam } from "./community";

/**
 * Asking for attendance, in a live class or, when it takes itself (auto-roll.ts), in one that is only in the room. The register stays the one record of who came. What is kept here, on the live class, is
 * only who has answered, so that nobody answers twice and nothing a student does later changes their mark.
 */
export interface RollAsk { /** New each time the teacher asks. */ key: string; classId: string; className: string }

/** Starts asking, or asks again those who haven't answered. False when it is open already. `auto` is for the card that comes by itself: when it closes, and who has a mark already. */
export async function openRoll(session: LiveSessionDoc, by: string, auto?: { until: Date; marks: RollDoc["marks"] | { student: string; at: Date; how: Here }[]; shut: string[] }) {
  const at = new Date(), key = String(new Types.ObjectId()), old = session.roll;
  if (old && !old.closedAt) return false;
  // Someone the teacher marked absent for being late may answer now. Someone who had tapped, and was then corrected, may not.
  const tapped = new Set(old?.marks.map((m) => String(m.student))), shut = old?.shut.filter((s) => tapped.has(String(s))) ?? [];
  const r = await LiveSession.updateOne({ _id: session._id, status: "live", ...(old ? { "roll.key": old.key, "roll.closedAt": { $ne: null } } : { roll: null }) } as object, old
    ? { $set: { "roll.key": key, "roll.by": by, "roll.openedAt": at, "roll.closedAt": null, "roll.until": null, "roll.shut": shut, lastActivityAt: at } }
    : { $set: { roll: { key, by, openedAt: at, closedAt: null, marks: [], shut: [], ...auto }, ...(!auto && { lastActivityAt: at }) } } as object);
  return r.modifiedCount > 0;
}

/** The same card for a class without a live class. It is kept on its own row, see auto-roll.ts. */
const inRoom = (classId: string) => ({ _id: registerId(classId, dayKey(new Date())), session: null });
const asked = (classId: string) => ({ batch: classId, status: "live", roll: { $ne: null } }) as object;
/** The teacher has marked today's register by hand. Whoever they marked as not here can't tap themselves back in. */
export async function teacherMarked(classId: string, given: Map<string, Mark>) {
  const all = [...given.keys()], here = all.filter((s) => isAttended(given.get(s)!)), away = all.filter((s) => !isAttended(given.get(s)!));
  if (here.length) await Promise.all([LiveSession.updateOne(asked(classId), { $pullAll: { "roll.shut": here } } as object), AutoRoll.updateOne(inRoom(classId), { $pullAll: { shut: here } } as object)]);
  if (away.length) await Promise.all([LiveSession.updateOne(asked(classId), { $addToSet: { "roll.shut": { $each: away } } } as object), AutoRoll.updateOne(inRoom(classId), { $addToSet: { shut: { $each: away } } } as object)]);
}
/** Today's register was thrown away, or there is no class, so the answers go with it and nothing happens by itself any more today. The teacher can ask again. */
export const dropRoll = (classId: string) => Promise.all([
  LiveSession.updateOne(asked(classId), { $set: { "roll.marks": [], "roll.shut": [], "roll.closedAt": new Date() } }), LiveSession.updateOne({ batch: classId, status: "live" }, { $unset: { rollDue: 1 } }),
  AutoRoll.updateOne({ _id: registerId(classId, dayKey(new Date())) }, { $set: { status: "off", marks: [], shut: [] }, $unset: { claimedAt: 1 } }),
]);
/** One tap in a class without a live class. Null when nobody is asked there. */
export async function tapInRoom(classId: string, student: string, teacher: string): Promise<{ at: number; how: Here } | "shut" | null> {
  const p = await AutoRoll.findOne(inRoom(classId)).lean<AutoRollDoc>(), done = p?.marks.find((m) => String(m.student) === student);
  if (done) return { at: +new Date(done.at), how: done.how };
  if (p?.status !== "open") return null;
  if (p.shut.some((s) => String(s) === student)) return "shut";
  const how = await markHere(classId, student, teacher, "offline"), at = new Date();
  await AutoRoll.updateOne({ _id: p._id, "marks.student": { $ne: student } } as object, { $push: { marks: { student, at, how } } } as object);
  return { at: +at, how };
}

/** What one person is asked right now, and whether any class of theirs is live, so an open page knows to look more often. Nothing during an exam. */
export async function rollsFor(user: ReadyUser): Promise<{ live: boolean; asks: RollAsk[] }> {
  const classes = isLearnerRole(user.role) ? await classesNow(user.id) : []; if (!classes.length) return { live: false, asks: [] };
  const [live, room] = await Promise.all([LiveSession.find({ batch: { $in: classes.map((c) => c._id) }, ...stillLive() } as object).select("batch roll").lean<LiveSessionDoc[]>(), AutoRoll.find({ _id: { $in: classes.map((c) => registerId(String(c._id), dayKey(new Date()))) }, status: "open", session: null }).select("batch key marks shut").lean<AutoRollDoc[]>()]), nameOf = new Map(classes.map((c) => [String(c._id), c.name]));
  const ask = (batch: unknown, r: Pick<RollDoc, "key" | "marks" | "shut"> | null | undefined, open: boolean): RollAsk[] => (r && open && unanswered(r, user.id) ? [{ key: r.key, classId: String(batch), className: nameOf.get(String(batch))! }] : []);
  const asks = [...live.flatMap((s) => ask(s.batch, s.roll, !s.roll?.closedAt)), ...room.flatMap((r) => ask(r.batch, r, true))];
  return { live: live.length > 0, asks: asks.length && (await inExam(user)) ? [] : asks };
}
/** Whether this student still has something to answer. */
export const asking = (s: Pick<LiveSessionDoc, "roll">, student: string) => Boolean(s.roll && !s.roll.closedAt && unanswered(s.roll, student));
const unanswered = (r: Pick<RollDoc, "marks" | "shut">, student: string) => ![...r.marks.map((m) => m.student), ...r.shut].some((x) => String(x) === student);
