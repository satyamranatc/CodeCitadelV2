import { NextResponse } from "next/server";
import { UserError } from "@/lib/action";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import { classForAction } from "@/server/classes";
import { classroomMeetStatus } from "@/server/google-meet";

/** GET /api/classrooms/[id]/meeting/status — Returns safe Google Meet integration status (never exposes URLs or tokens). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const { batch, canTeach } = await classForAction(id, user, false);
    const status = await classroomMeetStatus(batch, canTeach ? user.id : undefined);
    // Students only see whether Google Meet is ready, never teacher's Google email or space resource name
    if (!canTeach) {
      return NextResponse.json({ provider: status.provider, configured: status.configured });
    }
    return NextResponse.json(status);
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Could not load meeting status." }, { status: 500 });
  }
}
