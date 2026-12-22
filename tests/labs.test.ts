import { expect, test } from "vitest";
import { countLines, LANGS, labStats, labWeeks, PLAN_LANG, langOf, shiftDay, spent } from "@/lib/labs";
import { PLANS } from "@/lib/plans";

const d = (day: string, seconds: number) => ({ day, seconds, runs: 1, lines: 2, langs: { python: seconds } });
test("a run of days survives until today is over, and breaks on a day with no coding", () => {
  const days = [d("2026-12-30", 600), d("2026-12-31", 90), d("2027-01-01", 300), d("2026-12-28", 900)];
  expect(labStats(days, "2027-01-01").streak).toBe(3);
  expect(labStats(days, "2027-01-02").streak).toBe(3);
  expect(labStats(days, "2027-01-03").streak).toBe(0);
  expect(labStats([...days, d("2027-01-02", 20)], "2027-01-02")).toMatchObject({ streak: 3, today: 20, month: 4, runs: 5 });
  expect(labStats([], "2027-01-01")).toMatchObject({ streak: 0, total: 0, langs: [] });
});
test("the calendar is whole weeks from Monday and leaves the future empty", () => {
  const w = labWeeks([d("2026-12-13", 700)], "2026-12-13", 3); // a Sunday
  expect(w).toHaveLength(3); expect(w[0]![0]!.day).toBe("2026-11-23"); expect(w[2]![6]).toEqual({ day: "2026-12-13", seconds: 700 });
  expect(labWeeks([], "2026-12-14", 2)[1]!.slice(1)).toEqual([null, null, null, null, null, null]);
  expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
});
test("times read simply, blank lines don't count, and every syllabus Labs can run has a language", () => {
  expect([0, 30, 119, 3600, 3900].map(spent)).toEqual(["0 min", "Under 1 min", "1 min", "1 h", "1 h 5 min"]);
  expect(countLines([{ name: "a", content: "x\n\n  \ny" }])).toBe(2);
  expect(new Set(LANGS.map((l) => l.key)).size).toBe(LANGS.length);
  // Their practice needs another tool, a phone, a server or a database, so Labs leaves them alone.
  const office = ["excel", "tally", "photoshop", "spoken-english", "node", "react-native", "flutter", "data-analytics", "data-science", "data-engineering", "digital-marketing", "cyber-security"];
  for (const p of PLANS) if (office.includes(p.key)) expect(PLAN_LANG[p.key]).toBeUndefined(); else expect(langOf(PLAN_LANG[p.key]!)).toBeTruthy();
});
