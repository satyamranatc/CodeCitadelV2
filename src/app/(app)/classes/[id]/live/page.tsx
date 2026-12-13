import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LiveLobby } from "@/components/live-room";
import { TableWrap, td, th } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { classForPage } from "@/server/classes";
import { activeSession, pastSessions } from "@/server/live";
export const metadata: Metadata = { title: "Live class" };
/** Where a live class starts, or is waited for. Once it is live, everything happens in its own room. */
export default async function Live({ params }: PageProps<"/classes/[id]/live">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  if (await activeSession(batch._id)) redirect(`/live/${id}`);
  const past = await pastSessions(id, user.id);
  return (
    <><LiveLobby classId={id} canTeach={canTeach} archived={Boolean(batch.archivedAt)} />
      {past.length > 0 && <section className="mt-14"><h2 className="mb-3">Past live classes</h2><TableWrap><thead><tr>{["Class", "Date", "Questions", ...(canTeach ? ["Attended", "Correct answers"] : ["You", "Your marks"])].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{past.map((s) => <tr key={s.id}><th scope="row" className={`${td} text-left font-medium`}>{s.title}</th><td className={td}>{fmtDateTime(s.startedAt)}</td><td className={td}>{s.questions}</td>{canTeach ? <><td className={td}>{s.attendance}</td><td className={td}>{s.accuracy === null ? <span className="text-muted">No answers</span> : `${s.accuracy}%`}</td></> : <><td className={td}>{s.attended ? "Present" : <span className="text-muted">Absent</span>}</td><td className={td}>{s.myMarks} of {s.possible}</td></>}</tr>)}</tbody></TableWrap></section>}</>
  );
}
