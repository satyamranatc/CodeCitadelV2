import { NextResponse, type NextRequest } from "next/server";
import { UserError } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import { classForAction } from "@/server/classes";
import { setupClassroomMeetSpace } from "@/server/google-meet";

/** POST /api/classrooms/[id]/meeting/setup — Creates or verifies the classroom's single reusable Google Meet space. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser("teacher", "admin");
    const { id } = await params;
    await classForAction(id, user, true);
    await rateLimit("meet-setup", user.id, 10, 600);
    const body = (await req.json().catch(() => ({}))) as { forceRecreate?: boolean };
    const result = await setupClassroomMeetSpace(id, user.id, Boolean(body.forceRecreate));
    // Never return raw meetingUri or OAuth tokens here
    return NextResponse.json({ ok: true, created: result.created, spaceName: result.spaceName, googleEmail: result.googleEmail });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 400 });
    return NextResponse.json({ error: err instanceof Error ? err.message : "Could not set up Google Meet space." }, { status: 500 });
  }
}
