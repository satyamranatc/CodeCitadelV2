import "server-only";
import { Types } from "mongoose";
import { isAttended, type Mark } from "@/lib/attendance";
import { LiveSession } from "@/lib/models";
import { isLearnerRole } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { LiveSessionDoc } from "@/lib/types";
import { classesNow } from "./class-news";
import { IDLE_LIMIT_MS } from "./classes";
import { inExam } from "./community";

/**
 * Asking for attendance in a live class. The register stays the one record of who came. What is kept here, on the live class, is
 * only who has answered, so that nobody answers twice and nothing a student does later changes their mark.
 */
export interface RollAsk { /** New each time the teacher asks. */ key: string; classId: string; className: string }

/** Starts asking, or asks again those who haven't answered. False when it is open already. */
export async function openRoll(session: LiveSessionDoc, by: string) {
  const at = new Date(), key = String(new Types.ObjectId()), old = session.roll;
  if (old && !old.closedAt) return false;
  // Someone the teacher marked absent for being late may answer now. Someone who had tapped, and was then corrected, may not.
  const tapped = new Set(old?.marks.map((m) => String(m.student))), shut = old?.shut.filter((s) => tapped.has(String(s))) ?? [];
  const r = await LiveSession.updateOne({ _id: session._id, status: "live", ...(old ? { "roll.key": old.key, "roll.closedAt": { $ne: null } } : { roll: null }) } as object, old
    ? { $set: { "roll.key": key, "roll.by": by, "roll.openedAt": at, "roll.closedAt": null, "roll.shut": shut, lastActivityAt: at } }
    : { $set: { roll: { key, by, openedAt: at, closedAt: null, marks: [], shut: [] }, lastActivityAt: at } } as object);
  return r.modifiedCount > 0;
}

const asked = (classId: string) => ({ batch: classId, status: "live", roll: { $ne: null } }) as object;
/** The teacher has marked today's register by hand. Whoever they marked as not here can't tap themselves back in. */
export async function teacherMarked(classId: string, given: Map<string, Mark>) {
  const all = [...given.keys()], here = all.filter((s) => isAttended(given.get(s)!)), away = all.filter((s) => !isAttended(given.get(s)!));
  if (here.length) await LiveSession.updateOne(asked(classId), { $pullAll: { "roll.shut": here } } as object);
  if (away.length) await LiveSession.updateOne(asked(classId), { $addToSet: { "roll.shut": { $each: away } } } as object);
}
/** Today's register was thrown away, so the answers go with it. The teacher can ask again. */
export const dropRoll = (classId: string) => LiveSession.updateOne(asked(classId), { $set: { "roll.marks": [], "roll.shut": [], "roll.closedAt": new Date() } });

/** What one person is asked right now, and whether any class of theirs is live, so an open page knows to look more often. Nothing during an exam. */
export async function rollsFor(user: ReadyUser): Promise<{ live: boolean; asks: RollAsk[] }> {
  const classes = isLearnerRole(user.role) ? await classesNow(user.id) : []; if (!classes.length) return { live: false, asks: [] };
  const live = await LiveSession.find({ batch: { $in: classes.map((c) => c._id) }, status: "live", lastActivityAt: { $gt: new Date(Date.now() - IDLE_LIMIT_MS) } }).select("batch roll").lean<LiveSessionDoc[]>(), nameOf = new Map(classes.map((c) => [String(c._id), c.name]));
  const asks = live.flatMap((s) => (asking(s, user.id) ? [{ key: s.roll!.key, classId: String(s.batch), className: nameOf.get(String(s.batch))! }] : []));
  return { live: live.length > 0, asks: asks.length && (await inExam(user)) ? [] : asks };
}
/** Whether this student still has something to answer. */
export const asking = (s: Pick<LiveSessionDoc, "roll">, student: string) => Boolean(s.roll && !s.roll.closedAt && ![...s.roll.marks.map((m) => m.student), ...s.roll.shut].some((x) => String(x) === student));
