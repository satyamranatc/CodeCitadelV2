import { NextResponse, type NextRequest } from "next/server";
import { UserError } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import { classForAction } from "@/server/classes";
import { recordMeetJoinRedirect, resolveServerMeetUri } from "@/server/google-meet";
import { activeSession } from "@/server/live";

async function authorizeAndResolve(id: string) {
  const user = await requireUser();
  const { batch, canTeach } = await classForAction(id, user, false);
  await rateLimit("meet-join", user.id, 25, 300);

  const session = await activeSession(id);
  if (!session) {
    return { error: NextResponse.json({ error: "No active live class right now. Wait for your teacher to start." }, { status: 409 }) };
  }

  const uri = await resolveServerMeetUri(batch);
  if (!uri) {
    return { error: NextResponse.json({ error: "Google Meet is not configured for this classroom yet." }, { status: 404 }) };
  }

  // Record join attempt & redirect for students (unverified until Google Meet conference record confirms participation)
  if (!canTeach) {
    await recordMeetJoinRedirect(session._id, user.id);
  }

  return { uri, sessionId: String(session._id) };
}

/**
 * GET /api/classrooms/[id]/live/join
 * Authenticated launch endpoint opened in a dedicated full-screen browser window.
 * Redirects directly to Google Meet server-side without ever exposing the raw URL in classroom UI or public APIs.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const res = await authorizeAndResolve(id);
    if ("error" in res) {
      return NextResponse.redirect(new URL(`/classes/${id}/live`, req.url));
    }
    return NextResponse.redirect(res.uri, { status: 302 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    return NextResponse.json({ error: err instanceof UserError ? err.message : "Access denied." }, { status: 403 });
  }
}

/**
 * POST /api/classrooms/[id]/live/join
 * Validates access and returns the authenticated server launch path (never returns raw meeting URL in JSON).
 */
export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const res = await authorizeAndResolve(id);
    if ("error" in res) return res.error;
    return NextResponse.json({
      ok: true,
      sessionId: res.sessionId,
      launchPath: `/api/classrooms/${id}/live/join`,
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Could not join live class." }, { status: 500 });
  }
}
