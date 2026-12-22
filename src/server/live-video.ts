import "server-only";
import { LiveSession } from "@/lib/models";
import type { AnyId, LiveSessionDoc } from "@/lib/types";
import { markLiveAttendance } from "./attendance";
import { touch } from "./live";
import { poke } from "./live-hub";

/**
 * Notes when a student came into the video or left it. Their browser says so, and so does LiveKit, which also notices a closed
 * laptop. Both can arrive together, so each step is one write that can't make a second row.
 */
export async function noteVideo(session: Pick<LiveSessionDoc, "_id" | "batch" | "teacher">, student: string, name: string, joined: boolean) {
  const now = new Date(), id = session._id, classId = String(session.batch);
  if (!joined) {
    const r = await LiveSession.updateOne({ _id: id, meetJoins: { $elemMatch: { student, status: "verified_joined" } } }, { $set: { "meetJoins.$.status": "verified_left", "meetJoins.$.verifiedLeftAt": now } }, { timestamps: false });
    return r.modifiedCount > 0;
  }
  const first = await LiveSession.updateOne({ _id: id, "meetJoins.student": { $ne: student } }, { $push: { meetJoins: { student, requestedAt: now, redirectedAt: now, status: "verified_joined", verifiedJoinedAt: now, verifiedLeftAt: null, participantName: name, source: "citadel-live" } } } as object, { timestamps: false });
  // The time they first came in is kept: coming back after a lost connection isn't coming late.
  if (!first.modifiedCount) await LiveSession.updateOne({ _id: id, "meetJoins.student": student }, { $set: { "meetJoins.$.status": "verified_joined", "meetJoins.$.verifiedLeftAt": null } }, { timestamps: false });
  const here = await LiveSession.updateOne({ _id: id, "attendance.student": { $ne: student } }, { $push: { attendance: { student, joinedAt: now } } } as object);
  if (here.modifiedCount) { await markLiveAttendance(classId, student, session.teacher); await touch(id); poke(classId); }
  return true;
}

/** A forgotten tab can't keep a class going for ever, and with it the video that is paid for by the minute. */
const LONGEST_MS = 5 * 3600_000;
/** The teacher is still there, teaching over video, even if nobody has asked or answered anything for a while. */
export const stillTeaching = (id: AnyId) => LiveSession.updateOne({ _id: id, status: "live", startedAt: { $gt: new Date(Date.now() - LONGEST_MS) } }, { lastActivityAt: new Date() }, { timestamps: false });
