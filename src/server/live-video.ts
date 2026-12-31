import "server-only";
import type { JoinStep } from "@/lib/live-direct";
import { fault } from "@/lib/log";
import { LiveSession } from "@/lib/models";
import type { AnyId, LiveSessionDoc } from "@/lib/types";
import { markLiveAttendance } from "./attendance";
import { enterMeeting, touch } from "./live";
import { poke } from "./live-hub";

/**
 * Notes when a student came into the video or left it. Their browser says so, and so does LiveKit, which also notices a closed
 * laptop. Both can arrive together, so each step is one write that can't make a second row.
 */
export async function noteVideo(session: Pick<LiveSessionDoc, "_id" | "batch" | "teacher" | "open">, student: string, name: string, joined: boolean) {
  // A meeting keeps no attendance. It only has to know who is here, for the teacher's list.
  if (session.open) { if (joined && (await enterMeeting(session, { id: student, name }))) poke(String(session.batch), 250); return joined; }
  const now = new Date(), id = session._id, classId = String(session.batch);
  if (!joined) {
    const r = await LiveSession.updateOne({ _id: id, meetJoins: { $elemMatch: { student, status: "verified_joined" } } }, { $set: { "meetJoins.$.status": "verified_left", "meetJoins.$.verifiedLeftAt": now } }, { timestamps: false });
    return r.modifiedCount > 0;
  }
  const first = await LiveSession.updateOne({ _id: id, "meetJoins.student": { $ne: student } }, { $push: { meetJoins: { student, requestedAt: now, redirectedAt: now, status: "verified_joined", verifiedJoinedAt: now, verifiedLeftAt: null, participantName: name, source: "citadel-live" } } } as object, { timestamps: false });
  // The time they first came in is kept: coming back after a lost connection isn't coming late.
  if (!first.modifiedCount) await LiveSession.updateOne({ _id: id, "meetJoins.student": student }, { $set: { "meetJoins.$.status": "verified_joined", "meetJoins.$.verifiedLeftAt": null } }, { timestamps: false });
  const here = await LiveSession.updateOne({ _id: id, "attendance.student": { $ne: student } }, { $push: { attendance: { student, joinedAt: now } } } as object);
  if (here.modifiedCount) { await markLiveAttendance(session, student); await touch(id); poke(classId); }
  return true;
}

/** A forgotten tab can't keep a class going for ever, and with it the video that is paid for by the minute. */
const LONGEST_MS = 5 * 3600_000;
/** The teacher is still there, teaching over video, even if nobody has asked or answered anything for a while. */
export const stillTeaching = (id: AnyId) => LiveSession.updateOne({ _id: id, status: "live", startedAt: { $gt: new Date(Date.now() - LONGEST_MS) } }, { lastActivityAt: new Date() }, { timestamps: false });

/** "Android, Chrome": enough to see that one kind of phone has trouble, and nothing that points at a person. */
export function deviceOf(agent: string) {
  const first = (all: [RegExp, string][]) => all.find(([like]) => like.test(agent))?.[1] ?? "other";
  return `${first([[/iPhone|iPad/, "iPhone"], [/Android/, "Android"], [/Windows/, "Windows"], [/Macintosh/, "Mac"], [/Linux|CrOS/, "Linux"]])}, ${first([[/; wv\)|Instagram|FBAN|FBAV|WhatsApp/, "inside another app"], [/Edg/, "Edge"], [/SamsungBrowser/, "Samsung"], [/OPR/, "Opera"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"]])}`;
}
/**
 * Which step of joining kept somebody waiting. No name, id or address. The host keeps its log for a short time only, so real
 * trouble is also counted where The Architect sees it. Waiting for a teacher who isn't there yet isn't trouble.
 */
export async function noteSlow(o: { step: JoinStep; tries: number; secs: number; inside: boolean; teacher: boolean; agent: string }) {
  const who = `${o.teacher ? "teacher" : "student"} on ${deviceOf(o.agent)}`, relay = process.env.TURN_KEY_ID?.trim() ? "relay" : "no relay";
  console.warn(`[live join] ${o.inside ? "in at last" : "slow"} step=${o.step} secs=${o.secs} tries=${o.tries} ${who}, ${relay}`);
  if (!o.inside && o.step !== "teacher") await fault("live join", new Error(`Slow at "${o.step}": ${who}, ${relay}`));
}
