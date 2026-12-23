import { expect, test } from "vitest";
import { courseNote, examNote, lines, NOTE_MAX, type ExamNote } from "@/lib/aethria-notes";

const report = { summary: "You know lists well.", goodAt: ["You read loops correctly."], topics: [{ name: "Loops", right: 1, total: 4 }, { name: "Lists", right: 5, total: 5 }], mistakes: [{ question: 2, whatHappened: "x", remember: "Counting starts at zero." }], roadmap: [{ title: "Loops again", what: "w", practice: "Print the 7 times table.", days: 2 }, { title: "Loops in lists", what: "w", practice: "Add up a list.", days: 1 }], nextGoal: "Get 3 of 4 loops right" };
const base: ExamNote = { name: "Asha Rao", title: "Python test", score: 18, total: 20, percentage: 90, passed: true, right: 9, wrong: 1, skipped: 0, report, link: "https://x.in/attempts/1" };
test("a good result is congratulated, a low one is not, and the marks are always the real ones", () => {
  expect(examNote(base)[0]).toMatch(/^Congratulations, Asha! You got 18 of 20 marks \(90%\) in Python test/);
  expect(examNote({ ...base, percentage: 55, score: 11 })[0]).toMatch(/^Well done, Asha! You passed/);
  const low = examNote({ ...base, percentage: 20, score: 4, passed: false }).join("\n"); expect(low).toMatch(/4 of 20 marks \(20%\)/); expect(low).not.toMatch(/Congratulations|Well done/);
});
test("the report and the plan come after it, and without a report there is one honest message", () => {
  const [, about, plan] = examNote(base); expect(about).toMatch(/Loops: 1 of 4 right/); expect(about).toMatch(/Question 2: Counting starts at zero/);
  expect(plan).toMatch(/about 3 days/); expect(plan).toMatch(/1\. Loops again \(2 days\): Print the 7 times table/); expect(plan).toMatch(/https:\/\/x\.in\/attempts\/1/);
  const alone = examNote({ ...base, report: null }); expect(alone).toHaveLength(1); expect(alone[0]).toMatch(/attempts\/1/); expect(alone[0]).not.toMatch(/plan/i);
});
test("no message is ever longer than a chat allows, and the link stays", () => {
  const long = "word ".repeat(300), big = { ...report, summary: long, goodAt: [long, long, long], topics: Array.from({ length: 8 }, () => ({ name: long, right: 1, total: 2 })), mistakes: Array.from({ length: 5 }, (_, i) => ({ question: i + 1, whatHappened: long, remember: long })), roadmap: Array.from({ length: 5 }, () => ({ title: long, what: long, practice: long, days: 14 })), nextGoal: long };
  const all = examNote({ ...base, title: long, report: big }); for (const m of all) expect(m.length).toBeLessThanOrEqual(NOTE_MAX); expect(all[2]).toMatch(/attempts\/1/);
  expect(lines(["a".repeat(995), "never seen"], "the end")).toBe("the end");
});
test("a finished course names what to read again, the certificate and the next one only when there are any", () => {
  const all = courseNote({ name: "Ravi", course: "Git", did: "20 chapters and 4 level tests", weak: [{ title: "Branches", percent: 60 }], next: { name: "Networking", link: "https://x.in/course/networking" }, certificate: "https://x.in/course/git", link: "https://x.in/course/git" });
  expect(all[0]).toMatch(/Congratulations, Ravi! You finished Git/); expect(all[0]).toMatch(/certificate is ready/); expect(all[1]).toMatch(/Branches \(60%\)/); expect(all[1]).toMatch(/Networking/);
  const bare = courseNote({ name: "Ravi", course: "SQL videos", did: "all 5 lessons", weak: [], next: null, certificate: "", link: "l" }).join("\n"); expect(bare).not.toMatch(/certificate|lowest|Then try/);
});
