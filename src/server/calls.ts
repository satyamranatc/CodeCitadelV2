import "server-only";
import { CALLED, callsReady, ring } from "@/lib/fast2sms";
import { hourInIndia, plural } from "@/lib/format";
import { fault } from "@/lib/log";
import { CallNumber } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import type { BatchDoc, CallNumberDoc, Id, Role } from "@/lib/types";
import { writersAmong } from "./community";

/** The recording always says the same, so a teacher who adds something a moment later doesn't make every phone ring again. */
const QUIET_S = 10 * 60;
/** From 9 PM Fast2SMS keeps a call until the next morning, when "off today" would be about the wrong day. */
const FROM = 10, TOO_LATE = 21;
/** Somebody who can be called, and whose number isn't here yet. */
export const lacksNumber = async (user: { id: Id | string; role?: Role | null }) => callsReady() && Boolean(user.role && CALLED.includes(user.role)) && !(await CallNumber.exists({ _id: user.id }));
export const keepNumber = (user: Id | string, number: string) => CallNumber.updateOne({ _id: user }, { $set: { number, at: new Date() } }, { upsert: true });
/** What a teacher reads when a Class Off goes out at a time without calls. Empty when phones can ring then. */
export const noCallsAt = (at?: Date) => (callsReady() && hourInIndia(at) >= TOO_LATE ? "No phone rings, because calls stop at 9 PM. For tomorrow's class, schedule a Class cancelled for the morning." : "");
/**
 * For a Class Off. Rings those of the class who gave their number for it, never during an exam, and gives back what the teacher should
 * know. A call that isn't made is noticed by nobody otherwise. Never throws: the announcement is out already.
 */
export async function callClass(batch: Pick<BatchDoc, "_id" | "students">) {
  if (!callsReady()) return "";
  const late = noCallsAt(); if (late) return late;
  try {
    const all = await CallNumber.find({ _id: { $in: batch.students } }).lean<CallNumberDoc[]>();
    if (!all.length) return "No phone rings, because nobody in this class has turned calls on in Settings yet.";
    const busy = await writersAmong(all.map((c) => c._id)), free = all.filter((c) => !busy.has(String(c._id)));
    if (!free.length) return "No phone rings, because those who turned calls on are writing an exam.";
    if (!(await rateLimit("call", String(batch._id), 1, QUIET_S).then(() => true, () => false))) return "No phone rings again, because a class is called at most once in 10 minutes.";
    // Somebody in two of the classes that are off hears it once: the recording names no class.
    const fresh = await Promise.all(free.map((c) => rateLimit("call-person", String(c._id), 1, QUIET_S).then(() => true, () => false))), numbers = [...new Set(free.filter((_, i) => fresh[i]).map((c) => c.number))];
    if (!numbers.length) return "No phone rings again, because everybody here was called in the last 10 minutes.";
    const called = await ring(numbers), left = numbers.length - called;
    return [called > 0 ? `${plural(called, "phone")} will ring ${hourInIndia() < FROM ? "at 10 AM" : "within a minute"}.` : "No phone rings.", left > 0 ? `${plural(left, "number")} can't be called, most likely because of Do Not Disturb.` : ""].filter(Boolean).join(" ");
  } catch (e) { await fault("class calls", e); return "The calls didn't go through. The Architect can see why under Activity."; }
}
