import type { Metadata } from "next";
import { LiveClass } from "@/components/live-room";
import { TableWrap, td, th } from "@/components/ui";
import { aiConfigured } from "@/lib/ai";
import { fmtDateTime } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { plain } from "@/lib/types";
import { classForPage } from "@/server/classes";
import { liveState, pastSessions, type LiveState } from "@/server/live";
export const metadata: Metadata = { title: "Live class" };
export default async function Live({ params }: PageProps<"/classes/[id]/live">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  const [state, past] = await Promise.all([liveState(batch._id, user.id, canTeach), pastSessions(id, user.id)]);
  return (
    <><LiveClass classId={id} initial={plain(state) as LiveState} canTeach={canTeach} hasAi={aiConfigured()} archived={Boolean(batch.archivedAt)} />
      {past.length > 0 && <section className="mt-14"><h2 className="mb-3">Past live classes</h2><TableWrap><thead><tr>{["Class", "Date", "Questions", ...(canTeach ? ["Attended", "Correct answers"] : ["You", "Your marks"])].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{past.map((s) => <tr key={s.id}><th scope="row" className={`${td} text-left font-medium`}>{s.title}</th><td className={td}>{fmtDateTime(s.startedAt)}</td><td className={td}>{s.questions}</td>{canTeach ? <><td className={td}>{s.attendance}</td><td className={td}>{s.accuracy === null ? <span className="text-muted">No answers</span> : `${s.accuracy}%`}</td></> : <><td className={td}>{s.attended ? "Present" : <span className="text-muted">Absent</span>}</td><td className={td}>{s.myMarks} of {s.possible}</td></>}</tr>)}</tbody></TableWrap></section>}</>
  );
}
