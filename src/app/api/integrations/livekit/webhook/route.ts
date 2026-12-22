import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { readRoom, readWebhook } from "@/lib/livekit";
import { Batch, LiveSession } from "@/lib/models";
import type { LiveSessionDoc } from "@/lib/types";
import { noteVideo } from "@/server/live-video";

/** The same person in a second tab: LiveKit closes the first one, but nobody left. */
const DUPLICATE_IDENTITY = 2;
/** LiveKit tells us who came and went, so attendance is right even when a laptop is shut in the middle of a class. */
export async function POST(req: Request) {
  let event;
  try { event = await readWebhook(await req.text(), req.headers.get("authorization") ?? ""); } catch { event = null; }
  if (!event) return Response.json({ message: "Not allowed." }, { status: 401 });
  try {
    const p = event.participant, room = readRoom(event.room?.name ?? ""), came = event.event === "participant_joined", left = event.event === "participant_left";
    if (!p || !room || !(came || left) || !isValidObjectId(p.identity) || (left && Number(p.disconnectReason) === DUPLICATE_IDENTITY)) return Response.json({ ok: true });
    await connectDb();
    const session = await LiveSession.findOne({ _id: room.sessionId, batch: room.classId, ...(came && { status: "live" }) }).select("batch teacher").lean<LiveSessionDoc>();
    // Only the class's own students are counted: not its teacher, and nobody who was taken out a moment ago.
    if (session && (await Batch.exists({ _id: room.classId, students: p.identity }))) await noteVideo(session, p.identity, p.name, came);
    return Response.json({ ok: true });
  } catch (err) {
    // An error answer makes LiveKit send it again.
    console.error("[livekit webhook]", err instanceof Error ? err.message : err);
    return Response.json({ message: "Try again." }, { status: 500 });
  }
}
