import { expect, test } from "vitest";
import { fairOutput } from "@/lib/checks";
import { needed, passes, shapeOf, starter } from "@/lib/logic";
import book from "@/lib/logic/workbook.json";
import { buildPerformance, PARTS, type PerformanceIn } from "@/lib/performance";
import type { LogicSummary } from "@/lib/logic";
import { noWork, type Work } from "@/lib/points";

test("the same number written another way is right, and anything else isn't", () => {
  expect(fairOutput("20.0\n", "20")).toBe(true); expect(fairOutput("153.94", "153.93791")).toBe(true); expect(fairOutput("12.50", "12.5")).toBe(true);
  expect(fairOutput("21", "20")).toBe(false); expect(fairOutput("90001", "90002")).toBe(false); expect(fairOutput("20.5", "20")).toBe(false);
  expect(fairOutput("1 2 3", "1 2 3 ")).toBe(true); expect(fairOutput("1  2", "1 2")).toBe(false); expect(fairOutput("***\n *", "***\n  *")).toBe(false); expect(fairOutput("yes", "Yes")).toBe(false);
});
test("a level opens after most of the one before, or after its last question", () => {
  const solved = (n: number, of = 10) => Array.from({ length: of }, (_, i) => i < n);
  expect(needed(8)).toBe(5); expect(passes(solved(5))).toBe(false); expect(passes(solved(6))).toBe(true); expect(passes([false, false, false, true])).toBe(true);
});
test("every question can be marked, and its ids never repeat", () => {
  const all = book.flatMap((s) => s.levels.flatMap((l) => l.problems)); expect(new Set(all.map((p) => p.id)).size).toBe(all.length); expect(all.length).toBeGreaterThanOrEqual(300);
  for (const p of all) { expect(p.tests.length, p.title).toBeGreaterThan(0); expect(p.tests.length).toBeLessThanOrEqual(12); expect(p.tests[0]!.hidden).toBe(false); expect(p.tests.every((t) => t.output.length < 4000), p.title).toBe(true); }
});
test("starters read what the question gives", () => {
  expect(shapeOf(["5|a", "7|b"].map((s) => s.replace("|", "\n")))).toEqual({ kinds: ["number", "text"], more: false }); expect(shapeOf([""]).kinds).toEqual([]); expect(shapeOf(["1\n2", "1\n2\n3"]).more).toBe(true);
  expect(starter("python", ["3\n1 2 3"])).toContain("numbers = list(map(int, input().split()))"); expect(starter("javascript", ["3"])).toContain("const a = Number(input())"); expect(starter("javascript", [""])).not.toContain("readFileSync");
});

const logic = (days: string[] = []): LogicSummary => ({ solved: days.length, total: 302, first: 0, tries: 0, week: 0, stages: [], langs: [], days });
const base: PerformanceIn = { today: "2026-12-14", work: noWork(), examDays: [], quizzes: 0, lessonDays: [], homework: [], missed: 0, came: null, cameDays: [], live: { answered: 0, judged: 0, right: 0, earned: 0, marks: 0 }, logic: logic(), code: [], read: [], pages: 0, interviews: [], posts: [], replies: [], lately: [] };
test("the overall score weighs only what has happened", () => {
  expect(PARTS.reduce((n, p) => n + p.weight, 0)).toBe(100);
  const none = buildPerformance(base); expect(none.overall).toBeNull();
  // An exam has an average of its own. It neither starts this score nor changes it.
  expect(buildPerformance({ ...base, examDays: ["2026-12-01"] }).overall).toBeNull();
  // Attendance 75 at 15, and questions, study days and community 0 at 70 in all.
  expect(buildPerformance({ ...base, came: { held: 4, attended: 3 }, cameDays: ["2026-12-10"] }).overall).toBe(Math.round((75 * 15) / 85));
  const p = buildPerformance({ ...base, homework: [{ score: 100, at: "2026-12-10" }], missed: 1, came: { held: 4, attended: 3 } }), of = (k: string) => p.parts.find((x) => x.key === k)!.value;
  expect(of("homework")).toBe(50); expect(of("attendance")).toBe(75); expect(p.next[0]!.key).toBe("practice");
});
test("every branch counts as questions solved, and interviews never touch the score", () => {
  const work: Work = { ...noWork(), solved: [{ branch: "code", day: "2026-12-12", points: 10 }, { branch: "design", day: "2026-12-10", points: 20 }, { branch: "sql", day: "2026-12-11", points: 15 }, { branch: "quiz", day: "2026-12-11", points: 18, n: 9 }, { branch: "quiz", day: "2026-10-01", points: 24, n: 12 }] };
  const p = buildPerformance({ ...base, work, logic: logic(["2026-12-12"]) }), of = (k: string) => p.parts.find((x) => x.key === k)!;
  expect(of("practice")).toMatchObject({ value: Math.round((63 / 300) * 100), detail: "12 solved in 30 days" }); expect(of("study").value).toBe(15);
  const spoken = buildPerformance({ ...base, work, logic: logic(["2026-12-12"]), interviews: [{ overall: 20, at: "2026-12-10", title: "Dev interview", href: "/x" }] });
  expect(spoken.overall).toBe(p.overall); expect(spoken.interviews).toMatchObject({ count: 1, average: 20, best: 20 }); expect(p.interviews).toBeNull();
  // The older one still counts in the points, which only ever add up.
  expect(p.points).toMatchObject({ total: 87, solved: 24 });
});
test("work still being marked is shown as turned in but not judged", () => {
  const h = buildPerformance({ ...base, homework: [{ score: null, at: "2026-12-10" }, { score: 60, at: "2026-12-10" }] }).parts.find((x) => x.key === "homework")!;
  expect(h).toMatchObject({ value: 60, detail: "2 of 2 turned in, 1 being marked" });
});
test("days add up from everything, and a run of days survives until tonight", () => {
  const p = buildPerformance({ ...base, code: [{ day: "2026-12-13", seconds: 600 }, { day: "2026-12-11", seconds: 30 }], read: [{ day: "2026-12-13", seconds: 120, pages: 2 }], work: { ...noWork(), solved: ["2026-12-12", "2026-12-12", "2026-11-01"].map((day) => ({ branch: "code" as const, day, points: 10 })) }, posts: ["2026-12-13"] });
  expect(p.streak).toBe(2); expect(p.active).toBe(2); expect(p.days.find((d) => d.day === "2026-12-13")).toMatchObject({ code: 600, read: 120, posts: 1 }); expect(p.month[0]).toMatchObject({ now: 2, before: 1 });
  expect(p.parts.find((x) => x.key === "study")!.value).toBe(10);
});
