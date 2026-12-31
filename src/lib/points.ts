/**
 * Where points come from. The leaderboard and the report card both read this one count, so the two can never say different things.
 * Points only ever add up. Nobody loses any for questions they never opened, because every course has different ones. No database in here.
 */
export type Branch = "code" | "sql" | "python" | "design" | "js" | "react" | "dsa" | "course" | "quiz";
export const BRANCHES: { key: Branch; name: string; href: string }[] = [
  { key: "code", name: "Coding problems", href: "/problems" }, { key: "sql", name: "SQL", href: "/data-lab/sql" }, { key: "python", name: "pandas, NumPy and charts", href: "/data-lab/python" }, { key: "design", name: "Web design", href: "/design" }, { key: "js", name: "JavaScript", href: "/javascript" }, { key: "react", name: "React", href: "/react" },
  { key: "dsa", name: "DSA topics", href: "/problems/dsa" }, { key: "course", name: "Course tests", href: "/learn" }, { key: "quiz", name: "Quiz questions", href: "/exams" },
];
/** A question is worth 10 when it is easy and up to 30 when it is hard. In the workbook that goes by stage, in the order they are taught. */
const STAGE = [10, 10, 15, 15, 20, 20, 25, 20, 20, 25];
export const stagePoints = (stage: number) => STAGE[stage] ?? 25;
export const designPoints = (level: number) => level * 10;
/**
 * Questions lead on purpose. On the busiest day possible, time, class and community together give 40 points, about as much as three questions.
 * The limits also mean that a page left open, or ten posts in a row, get nobody to the top.
 */
export const WORTH = { topic: 10, chapter: 10, levelTest: 20, quiz: 2, hour: 10, hoursADay: 2, classDay: 10, post: 5, reply: 2, talkADay: 10 };

/** What someone did, with the day in India it was done on. */
export interface Work {
  /** `n` is how many questions, when it is more than one. */ solved: { branch: Branch; day: string; points: number; n?: number }[];
  time: { day: string; seconds: number }[]; /** Days in class. Two classes on one day are one day. */ came: string[]; talk: { day: string; posts: number; replies: number }[];
}
export const noWork = (): Work => ({ solved: [], time: [], came: [], talk: [] });
export interface Points {
  total: number; questions: number; time: number; attendance: number; community: number;
  /** Behind each of them: questions solved, seconds studied, days in class, posts and replies. */ solved: number; seconds: number; days: number; posts: number;
  /** Only the branches with something in them, the biggest first. */ branches: { key: Branch; name: string; href: string; n: number; points: number }[];
}

const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
/** `from` is the first day that counts. Without it, everything does. */
export function countPoints(w: Work, from = ""): Points {
  const since = <T extends { day: string }>(l: T[]) => l.filter((x) => x.day >= from), done = Map.groupBy(since(w.solved), (x) => x.branch);
  const branches = BRANCHES.flatMap((b) => { const l = done.get(b.key); return l ? [{ ...b, n: sum(l.map((x) => x.n ?? 1)), points: sum(l.map((x) => x.points)) }] : []; }).sort((a, b) => b.points - a.points);
  const perDay = [...Map.groupBy(since(w.time), (t) => t.day).values()].map((l) => sum(l.map((t) => t.seconds))), talk = since(w.talk), days = new Set(w.came.filter((d) => d >= from)).size;
  const questions = sum(branches.map((b) => b.points)), time = Math.floor((sum(perDay.map((s) => Math.min(s, WORTH.hoursADay * 3600))) / 3600) * WORTH.hour), attendance = days * WORTH.classDay;
  const community = sum([...Map.groupBy(talk, (t) => t.day).values()].map((l) => Math.min(WORTH.talkADay, sum(l.map((t) => t.posts * WORTH.post + t.replies * WORTH.reply)))));
  return { total: questions + time + attendance + community, questions, time, attendance, community, solved: sum(branches.map((b) => b.n)), seconds: sum(perDay), days, posts: sum(talk.map((t) => t.posts + t.replies)), branches };
}
