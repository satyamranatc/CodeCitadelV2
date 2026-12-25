import "server-only";
import type { Report, ReportRow } from "@/lib/app-api";
import { cached } from "@/lib/cached";
import { Attempt, Feedback } from "@/lib/models";
import { COUNTS } from "@/lib/labs";
import { bestTries, buildReport, CLASS_MIN, type Deeds } from "@/lib/report-core";
import type { Performance } from "@/lib/performance";
import type { ReadyUser } from "@/lib/session";
import type { AnyId, FeedbackDoc } from "@/lib/types";
import { resultsForStudent } from "./dashboard";
import { closeOverdue } from "./feedback";

/** Averages change slowly, and reading a whole class costs the most here, so they are kept for ten minutes. */
const classAverage = (examId: AnyId) => cached(`average:${examId}`, 600_000, async () => {
  const [r] = await Attempt.aggregate<{ n: number; avg: number }>([{ $match: { examId, status: { $ne: "in-progress" }, "answers.needsReview": { $ne: true } } }, { $group: { _id: null, n: { $sum: 1 }, avg: { $avg: "$percentage" } } }]);
  return { value: r && r.n >= CLASS_MIN ? Math.round(r.avg) : null };
});

/** Everything on a student's own report card. `subject` narrows it to one. */
export async function reportFor(user: ReadyUser, subject?: string): Promise<Report> {
  await closeOverdue(user.id);
  const [results, notes] = await Promise.all([
    resultsForStudent(user.id),
    Feedback.find({ student: user.id, content: { $ne: null } }).select("subject content.topics").lean<FeedbackDoc[]>(),
  ]);
  const written = new Set(notes.map((n) => String(n._id)));
  const recent = [...new Map(results.filter((r) => r.exam && !r.pending && (!subject || r.exam.subject === subject)).slice(0, 12).map((r) => [String(r.attempt.examId), r.attempt.examId])).values()];
  const averages = new Map(await Promise.all(recent.map(async (id) => [String(id), (await classAverage(id)).value] as const)));
  const rows = results.map(({ attempt: a, exam: e, pending }): ReportRow => ({
    id: String(a._id), exam: String(a.examId), practice: Boolean(e?.selfPractice), title: e?.title ?? "Removed exam", subject: e?.subject ?? "", kind: e?.kind === "quiz" ? "Quiz" : "Exam", percentage: Math.round(a.percentage), score: a.score, total: a.totalMarks,
    at: a.submittedAt ? new Date(a.submittedAt).toISOString() : null, attemptNo: a.attemptNo ?? 1, pending, open: Boolean(e), passed: e && !pending ? a.score >= e.passingMarks : null,
    correct: a.correctCount ?? 0, wrong: a.wrongCount ?? 0, skipped: a.skippedCount ?? 0, seconds: a.timeTaken ?? 0, minutes: e?.duration ?? null, classAverage: averages.get(String(a.examId)) ?? null, feedback: written.has(String(a._id)),
  }));
  return buildReport({ name: user.name, roll: user.rollNumber, className: user.className }, rows, notes.map((n) => ({ subject: n.subject, topics: n.content?.topics ?? [] })), subject);
}

/** What a student has put in across exams, class, Labs and practice, for the medals on their report card. */
export const effortOf = (p: Performance, rows: ReportRow[]): Deeds => ({
  exams: rows.length, high: bestTries(rows.filter((r) => !r.pending)).filter((r) => r.percentage >= 80).length, attended: p.days.filter((d) => d.came).length, coded: p.days.filter((d) => d.code >= COUNTS).length, solved: p.points.solved, streak: p.streak,
});
