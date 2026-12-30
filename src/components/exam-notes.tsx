import { fmtDateTime } from "@/lib/format";
import type { ExamNoteView } from "@/server/exam-notes";
import { Panel } from "./ui";

/** What management wrote after the exam. It stays here when the chat message is long gone. */
export function ExamNotes({ notes }: { notes: ExamNoteView[] }) {
  if (!notes.length) return null;
  return (
    <Panel className="mb-6 p-5 sm:p-7">
      <h2>From management</h2>
      <ul className="mt-4 divide-y divide-line">{notes.map((n) => <li key={n.id} className="py-4 first:pt-0 last:pb-0"><p className="prose-text">{n.text}</p><p className="mt-2 text-sm text-muted">{n.from}, {fmtDateTime(n.at)}</p></li>)}</ul>
    </Panel>
  );
}
