import { NextResponse, type NextRequest } from "next/server";
import { UserError } from "@/lib/action";
import { LiveSession } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import { markLiveAttendance } from "@/server/attendance";
import { classForAction } from "@/server/classes";
import { activeSession, touch } from "@/server/live";
import { poke } from "@/server/live-hub";

/**
 * POST /api/classrooms/[id]/live/presence
 * Records real-time verified join/leave events directly from Citadel's embedded LiveKit room
 * and automatically marks student attendance (online) on verified connection.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const { canTeach } = await classForAction(id, user, false);
    await rateLimit("lk-presence", user.id, 60, 300);

    const body = (await req.json().catch(() => ({}))) as { event?: "joined" | "left" };
    const event = body.event === "left" ? "left" : "joined";

    const session = await activeSession(id);
    if (!session) return NextResponse.json({ ok: true, ended: true });

    if (!canTeach) {
      const now = new Date();
      if (event === "joined") {
        await Promise.all([
          LiveSession.updateOne(
            { _id: session._id, "attendance.student": { $ne: user.id } },
            { $push: { attendance: { student: user.id, joinedAt: now } }, $set: { lastActivityAt: now } },
          ),
          markLiveAttendance(id, user.id, session.teacher),
        ]);
        const updated = await LiveSession.updateOne(
          { _id: session._id, "meetJoins.student": user.id },
          {
            $set: {
              "meetJoins.$.status": "verified_joined",
              "meetJoins.$.verifiedJoinedAt": now,
              "meetJoins.$.verifiedLeftAt": null,
              "meetJoins.$.participantName": user.name,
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
                  student: user.id,
                  requestedAt: now,
                  redirectedAt: now,
                  status: "verified_joined",
                  verifiedJoinedAt: now,
                  verifiedLeftAt: null,
                  participantName: user.name,
                  source: "citadel-live",
                },
              },
            },
          );
        }
      } else {
        await LiveSession.updateOne(
          { _id: session._id, "meetJoins.student": user.id },
          {
            $set: {
              "meetJoins.$.status": "verified_left",
              "meetJoins.$.verifiedLeftAt": now,
            },
          },
        );
      }
      await touch(session._id);
      poke(id);
    }

    return NextResponse.json({ ok: true, event });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Could not record live presence." }, { status: 500 });
  }
}
