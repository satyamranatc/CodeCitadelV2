import { NextResponse } from "next/server";
import { UserError } from "@/lib/action";
import { createLivekitToken, livekitConfigured, livekitRoomName, livekitUrl } from "@/lib/livekit";
import { rateLimit } from "@/lib/rate-limit";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import { classForAction } from "@/server/classes";
import { activeSession } from "@/server/live";

/**
 * POST /api/classrooms/[id]/live/token
 * Mints a short-lived LiveKit token for an authenticated, enrolled classroom member
 * while a live session is active. Never exposes LiveKit API keys or secrets.
 */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const { canTeach } = await classForAction(id, user, false);
    await rateLimit("lk-token", user.id, 30, 300);

    if (!livekitConfigured()) {
      return NextResponse.json(
        { error: "Citadel Live Video is not configured yet (add LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET)." },
        { status: 503 },
      );
    }

    const session = await activeSession(id);
    if (!session) {
      return NextResponse.json({ error: "No active live class right now." }, { status: 409 });
    }

    const token = await createLivekitToken({
      classId: id,
      userId: user.id,
      name: user.name,
      canTeach,
    });

    return NextResponse.json({
      token,
      url: livekitUrl(),
      roomName: livekitRoomName(id),
      role: canTeach ? "teacher" : "student",
      sessionId: String(session._id),
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Could not issue live video token." }, { status: 500 });
  }
}
