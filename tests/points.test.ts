import { expect, test } from "vitest";
import { TRACKS } from "@/lib/data-lab";
import book from "@/lib/logic/workbook.json";
import { countPoints, designPoints, noWork, stagePoints, WORTH } from "@/lib/points";

const DAY = "2026-12-20", talk = (posts: number, replies = 0) => ({ day: DAY, posts, replies });
test("everything adds up to the total, and each branch says what is in it", () => {
  const p = countPoints({ solved: [{ branch: "sql", day: DAY, points: 25 }, { branch: "sql", day: "2026-12-01", points: 10 }, { branch: "quiz", day: DAY, points: 22, n: 11 }], time: [{ day: DAY, seconds: 1800 }, { day: DAY, seconds: 1800 }], came: [DAY, DAY], talk: [talk(1, 1)] });
  expect(p).toMatchObject({ total: 57 + 10 + 10 + 7, questions: 57, time: 10, attendance: 10, community: 7, solved: 13, seconds: 3600, days: 1, posts: 2 });
  expect(p.branches.map((b) => [b.name, b.n, b.points])).toEqual([["SQL", 2, 35], ["Quiz questions", 11, 22]]); expect(p.questions + p.time + p.attendance + p.community).toBe(p.total);
  expect(countPoints(noWork())).toMatchObject({ total: 0, branches: [] });
});
test("a period begins on its first day and leaves out the one before", () => {
  const w = { ...noWork(), solved: [{ branch: "code" as const, day: "2026-12-14", points: 10 }, { branch: "code" as const, day: "2026-12-13", points: 10 }], came: ["2026-12-14", "2026-12-13"] };
  expect(countPoints(w, "2026-12-14")).toMatchObject({ total: 20, solved: 1, days: 1 }); expect(countPoints(w).total).toBe(40);
});
test("a page left open or a row of posts gets nobody to the top, and questions always can", () => {
  expect(countPoints({ ...noWork(), time: [{ day: DAY, seconds: 14 * 3600 }] }).time).toBe(20); expect(countPoints({ ...noWork(), talk: [talk(30, 50)] }).community).toBe(WORTH.talkADay);
  const most = WORTH.hour * WORTH.hoursADay + WORTH.classDay + WORTH.talkADay; expect(most).toBe(40); expect(4 * 10).toBeGreaterThanOrEqual(most);
});
test("a harder question is worth more, and no branch pays better than another", () => {
  const worth = [book.map((_, i) => stagePoints(i)), Object.values(TRACKS).flatMap((t) => t.levels.map((l) => l.points)), [1, 2, 3].map(designPoints)];
  for (const l of worth) { expect(Math.min(...l)).toBe(10); expect(Math.max(...l)).toBeGreaterThanOrEqual(25); expect(Math.max(...l)).toBeLessThanOrEqual(30); }
});
