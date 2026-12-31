import "server-only";
import { selectCanonicalAttempts } from "@/lib/exam-report-analytics";
import { Attempt, Batch, ExamNote } from "@/lib/models";
import type { AttemptDoc, BatchDoc, ExamDoc, ExamNoteDoc } from "@/lib/types";

export interface ExamNoteView { id: string; from: string; text: string; at: Date }
/** What a teacher or the office wrote to this student about this exam, the newest first. Who else got it is never sent along. */
export async function examNotes(exam: string, student: string): Promise<ExamNoteView[]> {
  const rows = await ExamNote.find({ exam, to: student }).select("fromName text at").sort({ at: -1 }).limit(10).lean<ExamNoteDoc[]>();
  return rows.map((n) => ({ id: String(n._id), from: n.fromName, text: n.text, at: n.at }));
}

export type ExamAudience = "all" | "submitted" | "passed" | "failed" | "not_taken";
/**
 * Who a message about an exam goes to, and the paper that counts for each of them, which is the one the results show.
 * Whoever is writing at this moment is left in peace: they haven't missed the exam, and nothing should disturb them.
 */
export async function examAudience(exam: Pick<ExamDoc, "_id" | "examType" | "batches" | "passingMarks">, audience: ExamAudience, sender: string) {
  const [attempts, classes] = await Promise.all([
    Attempt.find({ examId: exam._id }).select("studentId status attemptNo score totalMarks percentage answers.needsReview").lean<AttemptDoc[]>(),
    exam.examType === "classroom" && exam.batches?.length ? Batch.find({ _id: { $in: exam.batches } }).select("students").lean<BatchDoc[]>() : [],
  ]);
  const writing = new Set(attempts.filter((a) => a.status === "in-progress").map((a) => String(a.studentId)));
  const papers = new Map([...selectCanonicalAttempts(attempts)].filter(([, a]) => a.status !== "in-progress"));
  const waits = (a: AttemptDoc) => (a.answers ?? []).some((x) => x.needsReview), everyone = new Set([...classes.flatMap((c) => c.students.map(String)), ...papers.keys()]);
  const ids = [...everyone].filter((id) => {
    if (id === sender || writing.has(id)) return false;
    const a = papers.get(id);
    if (audience === "all") return true;
    if (audience === "not_taken" || !a) return audience === "not_taken" && !a;
    return audience === "submitted" || (!waits(a) && a.score >= (exam.passingMarks ?? 0) === (audience === "passed"));
  });
  return { ids, papers };
}
