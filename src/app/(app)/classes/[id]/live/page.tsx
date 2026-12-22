import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LiveLobby } from "@/components/live-room";
import { Code2 } from "@/components/icons";
import { Badge, DateTile, List, Row, Section } from "@/components/ui";
import { fmtDateTime, plural } from "@/lib/format";
import { livekitConfigured } from "@/lib/livekit";
import { User } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { UserDoc } from "@/lib/types";
import { classForPage } from "@/server/classes";
import { classroomMeetStatus, scheduleSummary } from "@/server/google-meet";
import { liveNow, pastSessions } from "@/server/live";
export const metadata: Metadata = { title: "Live class" };
/** Where a live class starts, or is waited for. Once it is live, everything happens in its own room. */
export default async function Live({ params }: PageProps<"/classes/[id]/live">) {
  const user = await requirePageUser();
  const { id } = await params;
  const [{ batch, canTeach }, live] = await Promise.all([classForPage(id, user), liveNow(id)]);
  if (live) redirect(`/live/${id}`);
  const [past, teacher, meet] = await Promise.all([
    pastSessions(id, user.id),
    User.findById(batch.teacherId).select("name").lean<UserDoc>(),
    canTeach ? classroomMeetStatus(batch, user.id) : Promise.resolve(null),
  ]);
  return (
    <div className="space-y-8">
      <LiveLobby
        classId={id}
        className={batch.name}
        teacherName={teacher?.name ?? "Teacher"}
        schedule={scheduleSummary(batch.slots)}
        meetConfigured={Boolean(batch.googleMeet?.spaceName)}
        livekitReady={livekitConfigured()}
        googleConnected={Boolean(meet?.googleConnected)}
        googleEmail={meet?.googleEmail ?? null}
        canTeach={canTeach}
        archived={Boolean(batch.archivedAt)}
      />
      {canTeach && <List><Row href={`/classes/${id}/labs`} lead={<span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Code2 className="size-5" aria-hidden /></span>} title="Students’ saved programs" sub="Code from live labs and their own practice" /></List>}
      {past.length > 0 && <Section title="Past live classes"><List>{past.map((s) => <Row key={s.id} lead={<DateTile date={s.startedAt} />} title={s.title}
        sub={[fmtDateTime(s.startedAt), plural(s.questions, "question"), canTeach && `${s.attendance} attended`].filter(Boolean).join(", ")}
        end={canTeach ? s.accuracy !== null && <><span className="num block font-semibold">{s.accuracy}%</span><span className="text-sm text-muted">correct</span></> : s.attended ? s.possible > 0 ? <><span className="num block font-semibold">{s.myMarks} of {s.possible}</span><span className="text-sm text-muted">marks</span></> : <Badge tone="brand">Present</Badge> : <Badge>Absent</Badge>} />)}</List></Section>}</div>
  );
}
