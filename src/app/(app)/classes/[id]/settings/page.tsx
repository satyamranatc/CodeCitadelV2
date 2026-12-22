import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ClassSettingsForm } from "@/components/class-forms";
import { TimingsForm } from "@/components/attendance";
import { ActionButton } from "@/components/client";
import { GoogleMeetSettings } from "@/components/google-meet-ui";
import { requirePageUser } from "@/lib/session";
import { resetCode, setArchived } from "@/server/actions/classes";
import { classForPage, subjectOptions, teacherOptions } from "@/server/classes";
import { classroomMeetStatus } from "@/server/google-meet";
export const metadata: Metadata = { title: "Class settings" };
export default async function ClassSettings({ params, searchParams }: PageProps<"/classes/[id]/settings">) {
  const user = await requirePageUser("teacher", "admin");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { batch, canTeach } = await classForPage(id, user);
  if (!canTeach) redirect(`/classes/${id}`);
  const admin = user.role === "admin", archived = Boolean(batch.archivedAt);
  const meetStatus = await classroomMeetStatus(batch, user.id);
  const meetNotice = sp.meetConnected === "1"
    ? { ok: true, text: "Google account connected! Click 'Create classroom Meet space' below to finish setup." }
    : typeof sp.meetError === "string"
      ? { ok: false, text: `Google connection failed (${sp.meetError}). Please try again.` }
      : null;
  return (
    <div className="max-w-xl space-y-12">
      <ClassSettingsForm id={id} subjects={admin ? await subjectOptions() : []} teachers={admin ? await teacherOptions() : undefined} studentsCanComment={batch.studentsCanComment !== false} value={{ name: batch.name, section: batch.section ?? "", room: batch.room ?? "", description: batch.description ?? "", subjectId: String(batch.subjectId ?? ""), teacherId: String(batch.teacherId) }} />
      <section id="live-meeting" className="scroll-mt-32"><h2>Live Meeting Configuration</h2><p className="mt-1 mb-5 text-muted">Connect Google Meet once so every live session in this classroom reuses the same dedicated space.</p><GoogleMeetSettings classId={id} initial={meetStatus} notice={meetNotice} /></section>
      <section id="timings" className="scroll-mt-32"><h2>Timings</h2><p className="mt-1 mb-5 text-muted">These fill the timetable and tell you when to take attendance.</p><TimingsForm id={id} slots={(batch.slots ?? []).map(({ day, start, end }) => ({ day, start, end }))} /></section>
      <section><h2>Class code</h2><p className="mt-1 mb-4 text-muted">Current code: <strong className="font-semibold text-ink">{batch.code}</strong>. Reset it if it has been shared outside the class.</p><ActionButton variant="secondary" action={resetCode.bind(null, { id })} confirm={{ title: "Reset the class code?", body: "The current code stops working. Students already in the class are not affected.", cta: "Reset code" }}>Reset code</ActionButton></section>
      <section><h2>{archived ? "Restore class" : "Archive class"}</h2><p className="mt-1 mb-4 text-muted">{archived ? "Puts the class back in everyone's list." : "Hides the class from everyone's list. Nothing is deleted and you can restore it."}</p><ActionButton variant="secondary" action={setArchived.bind(null, { id, archived: !archived })}>{archived ? "Restore class" : "Archive class"}</ActionButton></section>
    </div>
  );
}
