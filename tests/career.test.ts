import { expect, test } from "vitest";
import { addsNumbers, atsChecks, atsScore, interviewScore, kindOf, knowledge, matchScore, overallScore, says, speaking, withoutContacts } from "@/lib/career";

const line = "Built a library system with React and Node.js that tracks books, members and late fines for the college. ";
const good = `ASHA RAO\nasha@example.com | +91 98765 43210 | github.com/asha\nEDUCATION\nBCA, 2023 - 2026\nSKILLS\nReact, C++, SQL\nPROJECTS\n${line.repeat(14)}`;

test("contacts are taken out before text leaves the server, and dates and marks stay", () => {
  const t = withoutContacts("asha@example.com +91 98765 43210 9876543210 2023 - 2026 7.8 CGPA 1200 users");
  expect(t).toBe("[email] [phone] [phone] 2023 - 2026 7.8 CGPA 1200 users");
  expect(withoutContacts("098765-43210, (415) 555-2671 | +44 20 7946 0958 | 98765 43210 2024")).toBe("[phone], [phone] | [phone] | [phone] 2024");
  expect(withoutContacts("BCA 2020-2023 84.55% and 2021 - 22 91.2")).toBe("BCA 2020-2023 84.55% and 2021 - 22 91.2");
});
test("the hiring software checks find what is there and say how to fix the rest", () => {
  expect(atsScore(atsChecks(good, 1))).toBe(100);
  const bad = atsChecks("Asha. I like computers.", 1).filter((c) => !c.ok);
  expect(bad.map((c) => c.label)).toContain("Skills section");
  expect(bad.every((c) => c.fix.length > 10)).toBe(true);
  expect(atsChecks(good, 4).find((c) => c.label === "Right length")!.ok).toBe(false);
});
test("a skill is matched as a whole word", () => {
  expect([says("Java and SQL", "JavaScript"), says("JavaScript", "Java"), says("C++, SQL", "c++"), says("Uses Node.js daily", "node.js")]).toEqual([false, false, true, true]);
});
test("required skills weigh double, and no job description means no match score", () => {
  expect(matchScore([{ skill: "a", must: true, found: true }, { skill: "b", must: false, found: false }])).toBe(67);
  expect(matchScore([])).toBeNull();
  const s = { ats: 100, skills: 50, projects: 50, impact: 50, writing: 50, match: null };
  expect([overallScore(s), overallScore({ ...s, match: 0 })]).toEqual([63, 47]);
});
test("a rewrite can't bring in numbers the resume never had", () => {
  expect([addsNumbers("Cut load time by 40%", "Improved loading"), addsNumbers("Built 3 pages", "made 3 pages"), addsNumbers("Served [number, e.g. 200] users", "served users"), addsNumbers("Built three sites", "Built sites")]).toEqual([true, false, false, true]);
});
test("interviews open with an introduction and never ask about a resume that isn't there", () => {
  expect([0, 1, 2, 3, 4].map((n) => kindOf(n, "mixed", true))).toEqual(["opening", "resume", "technical", "technical", "people"]);
  expect([1, 5].map((n) => kindOf(n, "mixed", false))).toEqual(["technical", "technical"]);
});
test("interview scores and speaking speed", () => {
  expect(knowledge([{ score: 8 }, { score: 5 }, { score: null }])).toBe(65);
  expect(interviewScore({ knowledge: 100, communication: 0, focus: 0 })).toBe(60);
  const words = Array.from({ length: 60 }, () => "word").join(" ");
  expect(speaking([{ answer: `${words} basically um`, spoken: true, seconds: 30 }])).toEqual({ perMinute: 124, fillers: 2 });
  expect(speaking([{ answer: words, spoken: false, seconds: 0 }])).toBeNull();
});
