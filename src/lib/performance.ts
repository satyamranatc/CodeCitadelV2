/** One picture of everything a student does. No database in here, so each number can be unit tested and explained on the page. */
import { plural } from "./format";
import { COUNTS, shiftDay, spent } from "./labs";
import type { LogicSummary } from "./logic";

export type PartKey = "exams" | "homework" | "attendance" | "live" | "practice" | "study" | "interviews" | "community";
/** Each part's share of the overall score. They add up to 100. A part nobody has had a chance to do yet is left out, and the others take its share. */
export const PARTS: { key: PartKey; name: string; weight: number; how: string }[] = [
  { key: "exams", name: "Exams", weight: 30, how: "The average of all marked exams and quizzes." },
  { key: "homework", name: "Homework", weight: 15, how: "Marks for each assignment. Turned in without marks counts full, and not turned in by the due date counts zero." },
  { key: "attendance", name: "Attendance", weight: 15, how: "Classes attended out of classes held." },
  { key: "practice", name: "Practice", weight: 15, how: "Workbook questions solved in the last 30 days. 30 is full marks." },
  { key: "live", name: "Live class", weight: 10, how: "Marks won on questions and polls in live classes." },
  { key: "study", name: "Study days", weight: 5, how: "Days with coding, practice or note reading in the last 30. 20 is full marks." },
  { key: "interviews", name: "Interviews", weight: 5, how: "The average of the last five practice interviews." },
  { key: "community", name: "Community", weight: 5, how: "Posts and replies in the last 28 days. 12 is full marks." },
];
export const PRACTICE_GOAL = 30, STUDY_GOAL = 20, COMMUNITY_GOAL = 12;

export interface Day { day: string; code: number; read: number; solved: number; came: boolean; exams: number; posts: number; interviews: number; homework: number }
export interface PartScore { key: PartKey; name: string; weight: number; how: string; value: number | null; detail: string; href: string }
export interface Lately { at: string; kind: "exam" | "homework" | "interview"; title: string; text: string; href: string }
export interface PerformanceIn {
  today: string; exams: { percentage: number; at: string | null }[]; waiting: number;
  homework: { score: number; at: string | null }[]; missed: number; came: { held: number; attended: number } | null; cameDays: string[];
  live: { answered: number; right: number; earned: number; marks: number }; logic: LogicSummary;
  code: { day: string; seconds: number }[]; read: { day: string; seconds: number; pages: number }[]; pages: number;
  interviews: { overall: number; at: string }[]; posts: string[]; replies: string[]; lately: Lately[];
}
export interface Performance {
  overall: number | null; parts: PartScore[]; next: { key: PartKey; title: string; text: string; href: string; cta: string }[]; streak: number; active: number; days: Day[];
  month: { name: string; now: number; before: number; text: string }[]; totals: { name: string; value: string }[]; lately: Lately[]; logic: LogicSummary;
}

/** Words for a score, so nobody has to guess what 64 means. */
export const gradeOf = (n: number) => (n >= 85 ? "Excellent" : n >= 70 ? "Strong" : n >= 55 ? "Good, and growing" : n >= 40 ? "Getting there" : "Just starting");

const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0), cap = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
export const kindsOf = (d: Day) => [d.came, d.code >= COUNTS, d.read >= COUNTS, d.solved > 0, d.exams > 0, d.posts > 0, d.interviews > 0, d.homework > 0].filter(Boolean).length;
export const dayText = (d: Day) => [d.came && "came to class", d.solved && plural(d.solved, "question") + " solved", d.code >= COUNTS && `${spent(d.code)} of code`, d.read >= COUNTS && `${spent(d.read)} of notes`, d.exams && plural(d.exams, "exam"), d.homework && "homework turned in", d.interviews && plural(d.interviews, "interview"), d.posts && plural(d.posts, "post")].filter(Boolean).join(", ") || "nothing recorded";

const ADVICE: Record<PartKey, [title: string, text: string, href: string, cta: string]> = {
  exams: ["Go over your last exam", "Open it, read the feedback, and solve the wrong ones again without looking.", "/exams", "Open exams"],
  homework: ["Turn in what is still open", "Even unfinished work scores more than nothing turned in.", "/classes", "Open classes"],
  attendance: ["Be in the next class", "Attendance is the easiest part of this score to raise.", "/timetable", "See the timetable"],
  live: ["Answer every live question", "An answer that turns out wrong still shows your teacher what to explain again.", "/classes", "Open classes"],
  practice: ["Solve one question a day", "Thirty in thirty days is full marks, and most take ten minutes.", "/problems", "Practise now"],
  study: ["Study on more days", "Fifteen minutes on most days beats three hours on Sunday.", "/labs", "Open Labs"],
  interviews: ["Do a short interview", "Ten minutes of speaking shows what you can explain and what you only recognise.", "/career", "Open Career"],
  community: ["Share something you learnt", "Three posts a week also keep your practice tools open.", "/community", "Open community"],
};

export function buildPerformance(x: PerformanceIn): Performance {
  const in30 = (d: string) => d > shiftDay(x.today, -30) && d <= x.today, before30 = (d: string) => d > shiftDay(x.today, -60) && d <= shiftDay(x.today, -30), since28 = (d: string) => d > shiftDay(x.today, -28);
  const days = new Map<string, Day>(), on = (day: string) => { let d = days.get(day); if (!d) days.set(day, (d = { day, code: 0, read: 0, solved: 0, came: false, exams: 0, posts: 0, interviews: 0, homework: 0 })); return d; };
  for (const c of x.code) on(c.day).code += c.seconds; for (const r of x.read) on(r.day).read += r.seconds; for (const d of x.logic.days) on(d).solved++; for (const d of x.cameDays) on(d).came = true;
  for (const e of x.exams) if (e.at) on(e.at).exams++; for (const h of x.homework) if (h.at) on(h.at).homework++; for (const i of x.interviews) on(i.at).interviews++; for (const d of [...x.posts, ...x.replies]) on(d).posts++;
  const all = [...days.values()].sort((a, b) => a.day.localeCompare(b.day)), studied = (d: Day) => d.code >= COUNTS || d.read >= COUNTS || d.solved > 0, recent = all.filter((d) => in30(d.day)), old = all.filter((d) => before30(d.day));
  const sum = (l: Day[], k: "code" | "read" | "solved" | "posts") => l.reduce((n, d) => n + d[k], 0), study = recent.filter(studied).length, solved = sum(recent, "solved"), social = [...x.posts, ...x.replies].filter(since28).length, last = x.interviews.slice(0, 5), work = [...x.homework.map((h) => h.score), ...Array<number>(x.missed).fill(0)];

  const value: Record<PartKey, [number | null, string, string]> = {
    exams: [x.exams.length ? cap(mean(x.exams.map((e) => e.percentage))) : null, x.exams.length ? `${plural(x.exams.length, "result")}${x.waiting ? `, ${x.waiting} being marked` : ""}` : x.waiting ? "Being marked" : "None taken yet", "/exams"],
    homework: [work.length ? cap(mean(work)) : null, work.length ? `${x.homework.length} of ${work.length} turned in` : "None given yet", "/classes"],
    attendance: [x.came ? cap((x.came.attended / x.came.held) * 100) : null, x.came ? `${x.came.attended} of ${plural(x.came.held, "class", "classes")}` : "Not taken yet", "/timetable"],
    live: [x.live.marks ? cap((x.live.earned / x.live.marks) * 100) : null, x.live.answered ? `${x.live.right} of ${x.live.answered} right` : "No questions yet", "/classes"],
    practice: [x.logic.solved === x.logic.total ? 100 : cap((solved / PRACTICE_GOAL) * 100), `${solved} this month, ${x.logic.solved} in all`, "/problems"],
    study: [cap((study / STUDY_GOAL) * 100), `${study} of the last 30 days`, "/labs"],
    interviews: [last.length ? cap(mean(last.map((i) => i.overall))) : null, last.length ? plural(x.interviews.length, "interview") : "None yet", "/career"],
    community: [cap((social / COMMUNITY_GOAL) * 100), `${social} in four weeks`, "/community"],
  };
  const parts = PARTS.map((p) => ({ ...p, value: value[p.key][0], detail: value[p.key][1], href: value[p.key][2] })), judged = parts.filter((p) => p.value !== null), share = judged.reduce((n, p) => n + p.weight, 0);
  // Habits alone say little about someone who has just joined, so a score needs at least one thing that was really done.
  const overall = all.length || x.missed ? Math.round(judged.reduce((n, p) => n + p.value! * p.weight, 0) / share) : null;
  // What would move the score most: points still missing times how much they count.
  const next = judged.filter((p) => p.value! < 80).sort((a, b) => (100 - b.value!) * b.weight - (100 - a.value!) * a.weight).slice(0, 3).map(({ key }) => { const [title, text, href, cta] = ADVICE[key]; return { key, title, text, href, cta }; });

  let streak = 0; const did = (d: string) => { const r = days.get(d); return Boolean(r && kindsOf(r)); };
  for (let d = did(x.today) ? x.today : shiftDay(x.today, -1); did(d); d = shiftDay(d, -1)) streak++;
  return {
    overall, parts, next, streak, active: recent.filter((d) => kindsOf(d) > 0).length, days: all, lately: [...x.lately].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6), logic: x.logic,
    month: [
      { name: "Questions solved", now: solved, before: sum(old, "solved"), text: String(solved) }, { name: "Coding time", now: sum(recent, "code"), before: sum(old, "code"), text: spent(sum(recent, "code")) },
      { name: "Reading notes", now: sum(recent, "read"), before: sum(old, "read"), text: spent(sum(recent, "read")) }, { name: "Active days", now: recent.filter((d) => kindsOf(d)).length, before: old.filter((d) => kindsOf(d)).length, text: String(recent.filter((d) => kindsOf(d)).length) },
    ],
    totals: [["Questions solved", String(x.logic.solved)], ["Solved first try", String(x.logic.first)], ["Coding in Labs", spent(sum(all, "code"))], ["Reading notes", spent(sum(all, "read"))], ["Notes pages read", String(x.pages)], ["Live questions answered", String(x.live.answered)], ["Practice interviews", String(x.interviews.length)], ["Posts and replies", String(x.posts.length + x.replies.length)]].map(([name, value]) => ({ name: name!, value: value! })),
  };
}
