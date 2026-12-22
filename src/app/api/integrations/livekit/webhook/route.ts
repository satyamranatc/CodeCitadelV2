import { NextResponse, type NextRequest } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectDb } from "@/lib/db";
import { classIdFromRoomName, verifyLivekitWebhook } from "@/lib/livekit";
import { LiveSession } from "@/lib/models";
import { markLiveAttendance } from "@/server/attendance";
import { activeSession, touch } from "@/server/live";
import { poke } from "@/server/live-hub";

/**
 * POST /api/integrations/livekit/webhook
 * Server-to-server LiveKit webhook for 100% reliable join/leave attendance tracking
 * (captures disconnects even when a student closes their browser tab abruptly).
 */
export async function POST(req: NextRequest) {
  try {
    const raw = await req.text();
    const auth = req.headers.get("authorization") ?? "";
    const event = await verifyLivekitWebhook(raw, auth);
    if (!event) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const roomName = event.room?.name ?? "";
    const classId = classIdFromRoomName(roomName);
    const userId = event.participant?.identity ?? "";
    if (!classId || !userId || !isValidObjectId(userId)) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const meta = (() => {
      try {
        return JSON.parse(event.participant?.metadata || "{}") as { role?: string };
      } catch {
        return {};
      }
    })();
    if (meta.role === "teacher") {
      return NextResponse.json({ ok: true, ignored: true });
    }

    await connectDb();
    const session = await activeSession(classId);
    if (!session) return NextResponse.json({ ok: true, ignored: true });

    const now = new Date();
    if (event.event === "participant_joined") {
      await Promise.all([
        LiveSession.updateOne(
          { _id: session._id, "attendance.student": { $ne: userId } },
          { $push: { attendance: { student: userId, joinedAt: now } }, $set: { lastActivityAt: now } },
        ),
        markLiveAttendance(classId, userId, session.teacher),
      ]);
      const updated = await LiveSession.updateOne(
        { _id: session._id, "meetJoins.student": userId },
        {
          $set: {
            "meetJoins.$.status": "verified_joined",
            "meetJoins.$.verifiedJoinedAt": now,
            "meetJoins.$.verifiedLeftAt": null,
            "meetJoins.$.participantName": event.participant?.name ?? "",
            "meetJoins.$.source": "citadel-live",
          },
        },
      );
      if (!updated.matchedCount) {
        await LiveSession.updateOne(
          { _id: session._id },
          {
            $push: {
              meetJoins: {
                student: userId,
                requestedAt: now,
                redirectedAt: now,
                status: "verified_joined",
                verifiedJoinedAt: now,
                verifiedLeftAt: null,
                participantName: event.participant?.name ?? "",
                source: "citadel-live",
              },
            },
          },
        );
      }
      await touch(session._id);
      poke(classId);
    } else if (event.event === "participant_left") {
      await LiveSession.updateOne(
        { _id: session._id, "meetJoins.student": userId },
        {
          $set: {
            "meetJoins.$.status": "verified_left",
            "meetJoins.$.verifiedLeftAt": now,
          },
        },
      );
      await touch(session._id);
      poke(classId);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[livekit webhook]", err);
    return NextResponse.json({ error: "Invalid webhook" }, { status: 400 });
  }
}
