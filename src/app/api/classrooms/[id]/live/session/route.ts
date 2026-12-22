import { NextResponse } from "next/server";
import { UserError } from "@/lib/action";
import { User } from "@/lib/models";
import { AuthError, ForbiddenError, requireUser } from "@/lib/session";
import type { UserDoc } from "@/lib/types";
import { classForAction } from "@/server/classes";
import { scheduleSummary } from "@/server/google-meet";
import { activeSession } from "@/server/live";

/** GET /api/classrooms/[id]/live/session — Returns active live session info without ever exposing raw Google Meet URLs. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const { batch, canTeach } = await classForAction(id, user, false);
    const [session, teacher] = await Promise.all([
      activeSession(id),
      User.findById(batch.teacherId).select("name photo").lean<UserDoc>(),
    ]);

    if (!session) {
      return NextResponse.json({
        active: false,
        classroomName: batch.name,
        schedule: scheduleSummary(batch.slots),
        teacherName: teacher?.name ?? "Teacher",
        meetConfigured: Boolean(batch.googleMeet?.spaceName),
      });
    }

    const joins = session.meetJoins ?? [];
    let joinHistory: {
      studentId: string;
      name: string;
      status: string;
      requestedAt: Date;
      redirectedAt: Date | null;
      verifiedJoinedAt: Date | null;
      verifiedLeftAt: Date | null;
      source: string;
    }[] = [];

    if (canTeach && joins.length) {
      const students = await User.find({ _id: { $in: joins.map((j) => j.student) } }).select("name").lean<UserDoc[]>();
      const nameById = new Map(students.map((s) => [String(s._id), s.name]));
      joinHistory = joins.map((j) => ({
        studentId: String(j.student),
        name: nameById.get(String(j.student)) ?? "Student",
        status: j.status,
        requestedAt: j.requestedAt,
        redirectedAt: j.redirectedAt ?? null,
        verifiedJoinedAt: j.verifiedJoinedAt ?? null,
        verifiedLeftAt: j.verifiedLeftAt ?? null,
        source: j.source,
      }));
    }

    return NextResponse.json({
      active: true,
      sessionId: String(session._id),
      title: session.title,
      classroomName: batch.name,
      schedule: scheduleSummary(batch.slots),
      teacherName: teacher?.name ?? "Teacher",
      startedAt: session.startedAt,
      durationSeconds: Math.max(0, Math.floor((Date.now() - +new Date(session.startedAt)) / 1000)),
      meetConfigured: Boolean(batch.googleMeet?.spaceName),
      joinCount: joins.length,
      ...(canTeach ? { joinHistory } : {}),
    });
  } catch (err) {
    if (err instanceof ForbiddenError) return NextResponse.json({ error: err.message }, { status: 403 });
    if (err instanceof AuthError) return NextResponse.json({ error: err.message }, { status: 401 });
    if (err instanceof UserError) return NextResponse.json({ error: err.message }, { status: 403 });
    return NextResponse.json({ error: "Could not load live session." }, { status: 500 });
  }
}
