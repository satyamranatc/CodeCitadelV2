/** What a teacher wants to know after an exam, worked out from the marked answers. No database in here, so it can be unit tested. */
interface Given { questionId: unknown; selectedAnswer?: string | null; submittedCode?: string | null; isCorrect?: boolean; needsReview?: boolean }
interface Asked { _id: unknown; question: string; questionType: string; correctAnswer?: string; options: { id: string; text: string }[] }

export interface QuestionStat {
  id: string; n: number; text: string; practical: boolean;
  /** Marked answers, how many of them were not right, and how many of those were left empty. */
  marked: number; wrong: number; skipped: number; wrongPercent: number | null;
  /** The wrong option most of them chose, when at least two did. */
  trap: { id: string; text: string; count: number } | null;
}
export function questionStats(attempts: { answers: Given[] }[], questions: Asked[]): QuestionStat[] {
  const by = new Map<string, Given[]>();
  for (const a of attempts) for (const x of a.answers) if (!x.needsReview) { const k = String(x.questionId); by.set(k, [...(by.get(k) ?? []), x]); }
  return questions.map((q, i) => {
    const all = by.get(String(q._id)) ?? [], practical = q.questionType === "practical", bad = all.filter((x) => !x.isCorrect), picked = new Map<string, number>();
    for (const x of bad) if (!practical && x.selectedAnswer) picked.set(x.selectedAnswer, (picked.get(x.selectedAnswer) ?? 0) + 1);
    const [id, count] = [...picked].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
    return {
      id: String(q._id), n: i + 1, text: q.question, practical, marked: all.length, wrong: bad.length, skipped: bad.filter((x) => !(practical ? x.submittedCode?.trim() : x.selectedAnswer)).length,
      wrongPercent: all.length ? Math.round((bad.length / all.length) * 100) : null, trap: count >= 2 ? { id, count, text: q.options.find((o) => o.id === id)?.text ?? "" } : null,
    };
  });
}
/** The questions to go over in class: most wrong first, and only those somebody got wrong. */
export const mostWrong = (stats: QuestionStat[]) => stats.filter((s) => s.wrong > 0).sort((a, b) => b.wrongPercent! - a.wrongPercent! || b.wrong - a.wrong || a.n - b.n);

export const BANDS = ["0 to 19", "20 to 39", "40 to 59", "60 to 79", "80 to 100"] as const;
/** How many students are in each part of the scale. Full marks belong to the last part. */
export function spread(percents: number[]) {
  const out = BANDS.map(() => 0);
  for (const p of percents) out[Math.min(4, Math.max(0, Math.floor(p / 20)))]!++;
  return out;
}
export const average = (n: number[]) => (n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length) : null);
