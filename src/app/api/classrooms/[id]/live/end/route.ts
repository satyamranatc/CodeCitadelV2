import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { UserError } from "@/lib/action";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import { classForAction } from "@/server/classes";
import { activeSession, endSession } from "@/server/live";

/** POST /api/classrooms/[id]/live/end — Ends the Code Citadel live session, updates Stream, and preserves the reusable Meet space & attendance. */
export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser("teacher", "admin");
    const { id } = await params;
    await classForAction(id, user, true);

    const session = await activeSession(id);
    if (!session) {
      return NextResponse.json({ ok: true, alreadyEnded: true });
    }

    await endSession(session._id, "manual");
    revalidatePath(`/classes/${id}`, "layout");
    return NextResponse.json({ ok: true, sessionId: String(session._id), endedAt: new Date().toISOString() });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Could not end live class." }, { status: 500 });
  }
}
