import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LiveLobby } from "@/components/live-room";
import { SavedRecordings } from "@/components/saved-recordings";
import { Code2 } from "@/components/icons";
import { Badge, DateTile, List, Row, Section } from "@/components/ui";
import { scheduleOf, slotTime } from "@/lib/attendance";
import { dayKey, fmtDateTime, plural } from "@/lib/format";
import { User } from "@/lib/models";
import { mayRecord } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import type { UserDoc } from "@/lib/types";
import { classForPage, subjectOf } from "@/server/classes";
import { scheduleSummary } from "@/server/live-card";
import { liveNow, pastSessions } from "@/server/live";
import { linkNow } from "@/server/youtube";
export const metadata: Metadata = { title: "Live class" };
/** Where a live class starts, or is waited for. Once it is live, everything happens in its own room. */
export default async function Live({ params }: PageProps<"/classes/[id]/live">) {
  const user = await requirePageUser();
  const { id } = await params;
  const [{ batch, canTeach }, live] = await Promise.all([classForPage(id, user), liveNow(id)]);
  if (live) redirect(`/live/${id}`);
  const canRecord = mayRecord(user, canTeach), today = scheduleOf(batch.slots), begins = today.bucket < 2 && today.slot ? +slotTime(dayKey(new Date()), today.slot.start) : null;
  const [past, teacher, subject, ytLink] = await Promise.all([
    pastSessions(id, user.id),
    User.findById(batch.teacherId).select("name").lean<UserDoc>(),
    canTeach ? null : subjectOf(batch),
    canRecord ? linkNow() : Promise.resolve(null),
  ]);
  return (
    <div className="space-y-8">
      <LiveLobby
        classId={id}
        teacherName={teacher?.name ?? "Teacher"}
        subject={`${subject?.name ?? ""} ${batch.name}`}
        schedule={scheduleSummary(batch.slots)}
        begins={begins}
        video
        canTeach={canTeach}
        archived={Boolean(batch.archivedAt)}
      />
      {canTeach && <List><Row href={`/classes/${id}/labs`} lead={<span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Code2 className="size-5" aria-hidden /></span>} title="Students’ saved programs" sub="Code from live labs and their own practice" /></List>}
      {canRecord && <SavedRecordings classId={id} youtubeConnected={Boolean(ytLink)} />}
      {past.length > 0 && <Section title="Past live classes"><List>{past.map((s) => <Row key={s.id} lead={<DateTile date={s.startedAt} />} title={s.title}
        sub={[fmtDateTime(s.startedAt), plural(s.questions, "question"), canTeach && `${s.attendance} attended`].filter(Boolean).join(", ")}
        end={canTeach ? s.accuracy !== null && <><span className="num block font-semibold">{s.accuracy}%</span><span className="text-sm text-muted">correct</span></> : s.attended ? s.possible > 0 ? <><span className="num block font-semibold">{s.myMarks} of {s.possible}</span><span className="text-sm text-muted">marks</span></> : <Badge tone="brand">Present</Badge> : <Badge>Absent</Badge>} />)}</List></Section>}</div>
  );
}
