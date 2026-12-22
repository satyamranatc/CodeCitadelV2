import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { UserError } from "@/lib/action";
import { LiveSession } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import { classForAction } from "@/server/classes";
import { publishLiveStreamAnnouncement } from "@/server/google-meet";
import { activeSession } from "@/server/live";
import { push } from "@/server/push";

/** POST /api/classrooms/[id]/live/start — Starts a Code Citadel live session (idempotent; prevents duplicates) and posts a Stream live card. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser("teacher", "admin");
    const { id } = await params;
    const { batch } = await classForAction(id, user, true);
    await rateLimit("live-start", user.id, 15, 600);

    const body = (await req.json().catch(() => ({}))) as { title?: string };
    const cleanTitle = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";

    let session = await activeSession(id);
    let createdNew = false;
    if (!session) {
      const doc = await LiveSession.create({
        batch: id,
        teacher: user.id,
        title: cleanTitle || `${batch.name} live class`,
        meetingProvider: batch.googleMeet?.spaceName ? "google-meet" : "citadel",
      });
      session = doc.toObject();
      createdNew = true;
      await publishLiveStreamAnnouncement(batch, session, user.id);
      push(batch.students, {
        title: "Your class is live",
        body: cleanTitle ? `${cleanTitle}, ${batch.name}` : batch.name,
        href: `/classes/${id}/live`,
        channel: "reminders",
        tag: `live:${id}`,
      });
      revalidatePath(`/classes/${id}`, "layout");
    }

    return NextResponse.json({
      ok: true,
      created: createdNew,
      sessionId: String(session._id),
      title: session.title,
      startedAt: session.startedAt,
      meetConfigured: Boolean(batch.googleMeet?.spaceName),
      launchPath: batch.googleMeet?.spaceName ? `/api/classrooms/${id}/live/join` : null,
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 400 });
    return NextResponse.json({ error: "Could not start live class." }, { status: 500 });
  }
}
