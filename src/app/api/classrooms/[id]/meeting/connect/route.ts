import { NextResponse, type NextRequest } from "next/server";
import { UserError } from "@/lib/action";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import { classForAction } from "@/server/classes";
import { connectUrlForClassroom, disconnectGoogleAuthForUser } from "@/server/google-meet";

function handleError(err: unknown) {
  if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
  if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
  if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 400 });
  return NextResponse.json({ error: err instanceof Error ? err.message : "Could not process Google Meet request." }, { status: 500 });
}

/** POST /api/classrooms/[id]/meeting/connect — Returns the signed Google OAuth 2.0 URL for an authorized teacher/admin. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser("teacher", "admin");
    const { id } = await params;
    await classForAction(id, user, true);
    const authUrl = connectUrlForClassroom(user.id, id, req.nextUrl.origin);
    return NextResponse.json({ authUrl });
  } catch (err) {
    return handleError(err);
  }
}

/** DELETE /api/classrooms/[id]/meeting/connect — Disconnects the teacher/admin's stored Google OAuth tokens. */
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser("teacher", "admin");
    const { id } = await params;
    await classForAction(id, user, true);
    await disconnectGoogleAuthForUser(user.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
