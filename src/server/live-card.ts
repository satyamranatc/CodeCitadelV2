import "server-only";
import { dayNames, grouped, span } from "@/lib/attendance";
import { Announcement, Batch, LiveSession } from "@/lib/models";
import type { AnyId, BatchDoc, LiveSessionDoc } from "@/lib/types";

/** "Mon, Wed, Fri, 5:00 PM to 6:00 PM", or nothing while no timings are set. */
export const scheduleSummary = (slots: BatchDoc["slots"]) => (slots?.length ? grouped(slots).map((g) => `${dayNames(g.days)}, ${span(g)}`).join("; ") : "");
const words = (first: string, b: Pick<BatchDoc, "name" | "section">, time: string) => [first, "", `Class: ${b.section ? `${b.name} (${b.section})` : b.name}`, ...(time ? [`Time: ${time}`] : [])].join("\n");

/** One card in the Stream says the class is live. When it ends the same card says so, and nothing is posted twice. */
export async function postLiveCard(batch: Pick<BatchDoc, "_id" | "name" | "section" | "slots">, session: Pick<LiveSessionDoc, "_id" | "streamAnnouncementId">, teacher: string) {
  if (session.streamAnnouncementId) return;
  const timeLabel = scheduleSummary(batch.slots);
  const card = await Announcement.create({ title: `${batch.name} is live`, message: words("Your teacher has started today’s live class.", batch, timeLabel), targetRole: "student", createdBy: teacher, batchId: batch._id, liveMeta: { sessionId: session._id, status: "live", timeLabel } });
  await LiveSession.updateOne({ _id: session._id }, { $set: { streamAnnouncementId: card._id } });
}
export async function closeLiveCard(sessionId: AnyId) {
  const s = await LiveSession.findById(sessionId).select("streamAnnouncementId batch").lean<LiveSessionDoc>();
  if (!s?.streamAnnouncementId) return;
  const batch = await Batch.findById(s.batch).select("name section slots").lean<BatchDoc>(), b = batch ?? { name: "Live class", section: "" };
  await Announcement.updateOne({ _id: s.streamAnnouncementId }, { $set: { title: `${b.name}: live class ended`, message: words("Today’s live class has ended. Attendance and answers are saved.", b, scheduleSummary(batch?.slots)), "liveMeta.status": "ended" } });
}
