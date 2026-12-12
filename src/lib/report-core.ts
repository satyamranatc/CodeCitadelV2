/** Turns a list of results into a report card. No database in here, so every sentence and number can be unit tested. */
import type { Report, ReportRow, Topic } from "./app-api";

const mean = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0);
const time = (r: ReportRow) => +new Date(r.at ?? 0);
/** Enough classmates that an average says nothing about any one of them. */
export const CLASS_MIN = 5;
const CHART = 12;

export type TopicIn = { subject: string; topics: { name: string; right: number; total: number }[] };
/** The same topic from different exams is added together. Fewer than three questions is too little to judge. */
export function mergeTopics(notes: TopicIn[]) {
  const all = new Map<string, Topic>();
  for (const { subject, topics } of notes) for (const t of topics) {
    const key = `${subject}|${t.name.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim()}`, own = all.get(key);
    if (own) { own.right += t.right; own.total += t.total; } else all.set(key, { name: t.name, subject, right: t.right, total: t.total });
  }
  const known = [...all.values()].filter((t) => t.total >= 3), share = (t: Topic) => t.right / t.total;
  return {
    weak: known.filter((t) => share(t) < 0.6).sort((a, b) => share(a) - share(b) || b.total - a.total).slice(0, 5),
    strong: known.filter((t) => share(t) >= 0.75).sort((a, b) => share(b) - share(a) || b.total - a.total).slice(0, 5),
  };
}

/** Plain sentences about what the numbers show. Each one needs enough exams behind it to be fair. */
export function notesOn(rows: ReportRow[]) {
  const marked = rows.filter((r) => !r.pending).sort((a, b) => time(a) - time(b)), out: string[] = [];
  if (marked.length < 2) return out;
  if (marked.length >= 4) {
    const n = Math.min(3, Math.floor(marked.length / 2)), late = Math.round(mean(marked.slice(-n).map((r) => r.percentage))), early = Math.round(mean(marked.slice(-2 * n, -n).map((r) => r.percentage))), d = late - early;
    out.push(Math.abs(d) < 5 ? `Your scores are steady: about ${late}% in your last ${n} exams, and ${early}% in the ${n} before that.` : `Your scores are going ${d > 0 ? "up" : "down"}: ${late}% on average in your last ${n} exams, ${early}% in the ${n} before that.`);
  }
  const asked = marked.reduce((n, r) => n + r.correct + r.wrong + r.skipped, 0), skipped = marked.reduce((n, r) => n + r.skipped, 0);
  if (asked >= 10 && skipped / asked >= 0.15) out.push(`You left ${skipped} of ${asked} questions empty. Try every question, after checking if the exam takes away marks for wrong answers.`);
  const timed = marked.filter((r) => r.minutes && r.seconds > 0), used = mean(timed.map((r) => Math.min(1, r.seconds / 60 / r.minutes!))), avg = mean(marked.map((r) => r.percentage));
  if (timed.length >= 3 && used < 0.5 && avg < 75) out.push(`You usually finish in ${Math.round(used * 100)}% of the time given. Use some of what is left to check your answers.`);
  else if (timed.length >= 3 && used > 0.93) out.push("You usually need almost all the time given. Do the questions you know first, then come back to the hard ones.");
  const groups = [...Map.groupBy(marked.filter((r) => r.subject), (r) => r.subject)].filter(([, l]) => l.length >= 2).map(([s, l]) => ({ s, a: Math.round(mean(l.map((r) => r.percentage))) })).sort((a, b) => b.a - a.a);
  const top = groups[0], low = groups.at(-1);
  if (top && low && top.a - low.a >= 10) out.push(`You do best in ${top.s} (${top.a}%). ${low.s} (${low.a}%) needs more practice.`);
  const vs = marked.filter((r) => r.classAverage !== null);
  if (vs.length >= 3) { const above = vs.filter((r) => r.percentage > r.classAverage!).length; out.push(`You scored above the class average in ${above} of ${vs.length} exams.`); }
  return out;
}

export function buildReport(student: Report["student"], everything: ReportRow[], notes: TopicIn[], wanted = ""): Report {
  const subjects = [...new Set(everything.map((r) => r.subject).filter(Boolean))].sort(), subject = subjects.includes(wanted) ? wanted : "";
  const rows = everything.filter((r) => !subject || r.subject === subject).sort((a, b) => time(b) - time(a)), marked = rows.filter((r) => !r.pending), sum = (f: (r: ReportRow) => number) => marked.reduce((n, r) => n + f(r), 0);
  const judged = marked.filter((r) => r.passed !== null);
  return {
    student, subjects, subject, rows,
    totals: { marked: marked.length, average: Math.round(mean(marked.map((r) => r.percentage))), best: Math.max(0, ...marked.map((r) => r.percentage)), passed: judged.filter((r) => r.passed).length, judged: judged.length, correct: sum((r) => r.correct), wrong: sum((r) => r.wrong), skipped: sum((r) => r.skipped), seconds: sum((r) => r.seconds) },
    bySubject: [...Map.groupBy(marked.filter((r) => r.subject), (r) => r.subject)].map(([name, l]) => ({ name, average: Math.round(mean(l.map((r) => r.percentage))), best: Math.max(...l.map((r) => r.percentage)), count: l.length })).sort((a, b) => b.average - a.average),
    progress: marked.slice(0, CHART).reverse().map((r) => ({ id: r.id, title: r.title, at: r.at, you: r.percentage, classAverage: r.classAverage })),
    topics: mergeTopics(notes.filter((n) => !subject || n.subject === subject)), notes: notesOn(rows),
  };
}
