import type { Metadata } from "next";
import { Empty, Panel } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import { ClassroomNote } from "@/lib/models";
import { requirePageUser } from "@/lib/session";
import type { NoteDoc } from "@/lib/types";
import { UnlockCard } from "@/components/unlock";
import { unlockOf } from "@/server/unlock";
import { classForPage } from "@/server/classes";
export const metadata: Metadata = { title: "Notes" };
/** Shows notes already made on the original site. Writing notes comes with docs/NOTES_MODULE_PLAN.md. */
export default async function Notes({ params }: PageProps<"/classes/[id]/notes">) {
  const user = await requirePageUser();
  const { id } = await params;
  await classForPage(id, user);
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) return <Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Notes" /></Panel>;
  const notes = await ClassroomNote.find({ batch: id, status: "ready", isPublished: { $ne: false } }).sort({ date: -1 }).limit(60).lean<NoteDoc[]>();
  if (!notes.length) return <Empty title="No notes for this class yet">Writing and sharing notes here is planned for a later release. Until then, share notes as study material under Classwork.</Empty>;
  return (
    <div className="max-w-3xl space-y-3">{notes.map((n) => (
      <Panel key={String(n._id)} className="overflow-hidden"><details><summary className="px-5 py-4 marker:text-brand"><span className="font-semibold">{n.title}</span><span className="ml-2 text-sm text-muted">{fmtDate(n.date)}</span></summary>
        <div className="space-y-5 border-t border-line p-5"><p className="prose-text">{n.summary}</p>{n.keyPoints?.length > 0 && <ul className="list-disc space-y-1 pl-5">{n.keyPoints.map((k) => <li key={k}>{k}</li>)}</ul>}{n.codeExamples?.map((c) => <div key={c.title}><h3 className="mb-2">{c.title}</h3><pre className="code-block">{c.code}</pre>{c.explanation && <p className="mt-2 text-muted">{c.explanation}</p>}</div>)}{n.quickRevision?.length > 0 && <div><h3 className="mb-1">Quick revision</h3><ul className="list-disc space-y-1 pl-5">{n.quickRevision.map((k) => <li key={k}>{k}</li>)}</ul></div>}</div></details></Panel>
    ))}</div>
  );
}
