import "server-only";
import { ExamNote } from "@/lib/models";
import type { ExamNoteDoc } from "@/lib/types";

export interface ExamNoteView { id: string; from: string; text: string; at: Date }
/** What management wrote to this student about this exam, the newest first. Who else got it is never sent along. */
export async function examNotes(exam: string, student: string): Promise<ExamNoteView[]> {
  const rows = await ExamNote.find({ exam, to: student }).select("fromName text at").sort({ at: -1 }).limit(10).lean<ExamNoteDoc[]>();
  return rows.map((n) => ({ id: String(n._id), from: n.fromName, text: n.text, at: n.at }));
}
