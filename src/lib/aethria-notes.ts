import type { FeedbackContent } from "./types";

/** What Aethria writes to one student after an exam or a course. Every number comes from the real marks, and the plan is the one already on the result page, so the two never disagree. No AI and no database in here. */

/** A chat message holds this much. */
export const NOTE_MAX = 1000;
/** Whole lines only: what doesn't fit is left out from the end, but the last line always stays. */
export function lines(all: (string | false | null | undefined)[], end = "") {
  const tail = end ? `\n\n${end}` : ""; let text = "";
  for (const l of all) { if (!l) continue; const next = text ? `${text}\n${l}` : l; if (next.length + tail.length > NOTE_MAX) break; text = next; }
  return `${text}${tail}`.trim().slice(0, NOTE_MAX);
}
const first = (name: string) => name.trim().split(/\s+/)[0] || "Hi";
const short = (s: string, n: number) => { const t = s.replace(/\s+/g, " ").trim(); if (t.length <= n) return t; const cut = t.slice(0, n - 1), at = cut.lastIndexOf(" "); return `${at > n / 2 ? cut.slice(0, at) : cut}…`; };

export interface ExamNote { name: string; title: string; score: number; total: number; percentage: number; passed: boolean; right: number; wrong: number; skipped: number; /** Null while nobody could write it. */ report: FeedbackContent | null; link: string }
/** Three messages: how it went, the report, and the plan. Only the first one when there is no report. */
export function examNote({ name, title, score, total, percentage, passed, right, wrong, skipped, report: r, link }: ExamNote): string[] {
  const who = first(name), exam = short(title, 90), got = `${score} of ${total} marks (${Math.round(percentage)}%)`;
  const hello = percentage >= 75 ? `Congratulations, ${who}! You got ${got} in ${exam}. That is real work showing.` : passed ? `Well done, ${who}! You passed ${exam} with ${got}.` : `Hi ${who}, your result for ${exam} is here: ${got}. This one was hard, and you still finished it. Now we know exactly what to work on.`;
  if (!r) return [lines([hello, "", `${right} right, ${wrong} not fully right, ${skipped} skipped.`], `Go through your answers here: ${link}\nIf something isn't clear, ask me right here.`)];
  const topics = r.topics.slice(0, 6).map((t) => `- ${short(t.name, 40)}: ${t.right} of ${t.total} right`), wrongs = r.mistakes.slice(0, 3).map((m) => `- Question ${m.question}: ${short(m.remember, 170)}`);
  const days = r.roadmap.reduce((n, s) => n + s.days, 0);
  return [
    lines([hello, "", short(r.summary, 600)]),
    lines(["**Your report**", `${right} right, ${wrong} not fully right, ${skipped} skipped.`, ...(r.goodAt.length ? ["", "What went well:", ...r.goodAt.map((g) => `- ${short(g, 160)}`)] : []), ...(topics.length ? ["", "Topic by topic:", ...topics] : []), ...(wrongs.length ? ["", "Worth remembering:", ...wrongs] : [])]),
    lines([`**Your plan, about ${days} ${days === 1 ? "day" : "days"}**`, ...r.roadmap.map((s, i) => `${i + 1}. ${short(s.title, 80)} (${s.days} ${s.days === 1 ? "day" : "days"}): ${short(s.practice, 170)}`), ...(r.nextGoal ? ["", `Next goal: ${short(r.nextGoal, 160)}`] : [])], `Everything in full: ${link}\nStuck on a step? Ask me right here.`),
  ];
}

export interface CourseNote { name: string; course: string; /** "24 chapters and 5 level tests" */ did: string; /** Chapters with the lowest marks, worst first. Empty when all went well, or when the course has no tests. */ weak: { title: string; percent: number }[]; next: { name: string; link: string } | null; /** Where the certificate waits, when there is one. */ certificate: string; link: string }
/** Two messages: the congratulations, and what to do now. */
export function courseNote({ name, course, did, weak, next, certificate, link }: CourseNote): string[] {
  return [
    lines([`Congratulations, ${first(name)}! You finished ${short(course, 90)}: ${did}. Many people start a course. You ended one.`], certificate && `Your certificate is ready here: ${certificate}`),
    lines(["**What to do now**", ...(weak.length ? ["Read these once more, they had your lowest marks:", ...weak.slice(0, 3).map((w) => `- ${short(w.title, 80)} (${w.percent}%)`), ""] : []), "Make one small thing with what you learnt this week. You remember what you use.", next && `Then try ${short(next.name, 90)}: ${next.link}`], `The course stays open: ${link}\nWant an idea for what to make? Ask me right here.`),
  ];
}
