import { NextResponse, type NextRequest } from "next/server";
import { UserError } from "@/lib/action";
import { LiveSession, User } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import type { LiveSessionDoc, UserDoc } from "@/lib/types";
import { classForAction } from "@/server/classes";
import { syncMeetAttendance } from "@/server/google-meet";

/** GET /api/classrooms/[id]/live/attendance — Returns Google Meet join attempts and verified participant records for the latest or requested session. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser("teacher", "admin");
    const { id } = await params;
    await classForAction(id, user, true);

    const sessionId = req.nextUrl.searchParams.get("sessionId");
    const session = sessionId
      ? await LiveSession.findOne({ _id: sessionId, batch: id }).lean<LiveSessionDoc>()
      : await LiveSession.findOne({ batch: id }).sort({ startedAt: -1 }).lean<LiveSessionDoc>();

    if (!session) {
      return NextResponse.json({ session: null, records: [] });
    }

    const joins = session.meetJoins ?? [];
    const students = joins.length
      ? await User.find({ _id: { $in: joins.map((j) => j.student) } }).select("name email").lean<UserDoc[]>()
      : [];
    const byId = new Map(students.map((s) => [String(s._id), s]));

    return NextResponse.json({
      session: {
        id: String(session._id),
        title: session.title,
        status: session.status,
        startedAt: session.startedAt,
        endedAt: session.endedAt,
        conferenceRecordName: session.conferenceRecordName || null,
      },
      records: joins.map((j) => {
        const s = byId.get(String(j.student));
        return {
          studentId: String(j.student),
          name: s?.name ?? "Student",
          status: j.status,
          requestedAt: j.requestedAt,
          redirectedAt: j.redirectedAt ?? null,
          verifiedJoinedAt: j.verifiedJoinedAt ?? null,
          verifiedLeftAt: j.verifiedLeftAt ?? null,
          source: j.source,
        };
      }),
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Could not load live attendance." }, { status: 500 });
  }
}

/** POST /api/classrooms/[id]/live/attendance — Queries Google Meet Conference Records API to verify actual participant attendance. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser("teacher", "admin");
    const { id } = await params;
    await classForAction(id, user, true);
    await rateLimit("meet-sync", user.id, 12, 300);

    const body = (await req.json().catch(() => ({}))) as { sessionId?: string };
    const result = await syncMeetAttendance(id, body.sessionId);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 400 });
    return NextResponse.json({ error: "Could not sync Google Meet attendance." }, { status: 500 });
  }
}
