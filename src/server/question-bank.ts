import "server-only";
import { Types } from "mongoose";
import { cache } from "react";
import { Attempt, Exam, Question } from "@/lib/models";
import { groupRepeats, wordsOf, type Asked, type Banked } from "@/lib/question-bank";
import type { ReadyUser } from "@/lib/session";
import type { ExamDoc, Id, QuestionDoc } from "@/lib/types";

const FIELDS = "question questionType codeSnippet imageUrl options correctAnswer marks difficulty examId";
type Row = Pick<QuestionDoc, "_id" | "examId" | "question" | "questionType" | "codeSnippet" | "imageUrl" | "options" | "correctAnswer" | "marks" | "difficulty">;
export type BankExam = Pick<ExamDoc, "_id" | "title" | "subject" | "createdAt">;
const own = (user: ReadyUser) => Exam.find(user.role === "admin" ? {} : { teacherId: user.id }).select("title subject createdAt").sort({ createdAt: -1 }).lean<BankExam[]>();

/** Every question of this teacher once, newest first, with all the tests it was in. */
export const bankOf = cache(async (user: ReadyUser) => {
  const exams = await own(user), rows = await Question.find({ examId: { $in: exams.map((e) => e._id) } }).select(FIELDS).sort({ createdAt: -1 }).lean<Row[]>();
  return { exams, total: rows.length, list: groupRepeats(rows).map((g) => ({ q: g[0]!, ids: g.map((x) => String(x._id)), exams: [...new Set(g.map((x) => String(x.examId)))] })) };
});
export type BankItem = Awaited<ReturnType<typeof bankOf>>["list"][number];

/** How often each question was answered wrongly, counting all its copies together. */
export async function withMisses(list: BankItem[]): Promise<(BankItem & Banked)[]> {
  const ids = new Set(list.flatMap((x) => x.ids)), exams = [...new Set(list.flatMap((x) => x.exams))];
  const rows = await Attempt.aggregate<{ _id: Id; n: number; right: number }>([
    { $match: { examId: { $in: exams.map((e) => new Types.ObjectId(e)) }, status: { $ne: "in-progress" } } }, { $unwind: "$answers" },
    { $group: { _id: "$answers.questionId", n: { $sum: 1 }, right: { $sum: { $cond: ["$answers.isCorrect", 1, 0] } } } },
  ]);
  const by = new Map(rows.filter((r) => ids.has(String(r._id))).map((r) => [String(r._id), r]));
  return list.map((x) => { const got = x.ids.flatMap((i) => by.get(i) ?? []), n = got.reduce((t, r) => t + r.n, 0); return { ...x, wrong: n ? 1 - got.reduce((t, r) => t + r.right, 0) / n : null }; });
}
/** What this teacher has already asked in a subject. The ones closest to the topic come first, for the AI to keep away from. */
export async function askedBefore(user: ReadyUser, subject: string, topic: string) {
  const exams = (await own(user)).filter((e) => e.subject.trim().toLowerCase() === subject.trim().toLowerCase());
  const rows: Asked[] = await Question.find({ examId: { $in: exams.map((e) => e._id) } }).select(FIELDS).sort({ createdAt: -1 }).limit(3000).lean<Row[]>(), about = wordsOf(topic);
  const near = rows.map((q) => [[...wordsOf(q.question)].filter((w) => about.has(w)).length, q] as const).sort((a, b) => b[0] - a[0]).slice(0, 80).map(([, q]) => q.question.replace(/\s+/g, " ").slice(0, 110));
  return { rows, near: [...new Set(near)] };
}
