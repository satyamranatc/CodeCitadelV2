import { expect, test } from "vitest";
import type { ReportRow } from "@/lib/app-api";
import { basisOf, feedbackMode, feedbackPrompt, feedbackSchema, paperText, toContent, type Item } from "@/lib/feedback-core";
import { buildReport, mergeTopics, notesOn, levelOf, LEVELS, medals } from "@/lib/report-core";

const open = { startDate: new Date(Date.now() - 1e6), status: "published" }, closed = { ...open, endDate: new Date(Date.now() - 1e3) };
const item = (over: { a?: object; q?: object } = {}) => ({ a: { selectedAnswer: "A", isCorrect: false, marksEarned: 0, ...over.a }, q: { question: "What does len do?", questionType: "text", options: [{ id: "A", text: "Adds" }, { id: "B", text: "KEYTEXT" }], correctAnswer: "B", explanation: "WHYTEXT", marks: 1, ...over.q } }) as unknown as Item;
const right = item({ a: { selectedAnswer: "B", isCorrect: true, marksEarned: 1 } }), wrong = item(), skipped = item({ a: { selectedAnswer: null } });
const input = (items: Item[], full: boolean) => ({ exam: { title: "T", subject: "Python", class: "", duration: 10, programmingLanguage: "", passingMarks: 1 }, attempt: { score: 1, totalMarks: 3, percentage: 33, correctCount: 1, wrongCount: 1, skippedCount: 1, timeTaken: 300 }, items, past: [], topics: [], full });

test("feedback waits while the key is held back, and never explains a hidden key", () => {
  expect(feedbackMode({ ...open, answerVisibility: "after-close" }, "submitted", false)).toBeNull();
  expect(feedbackMode({ ...closed, answerVisibility: "after-close" }, "submitted", false)).toBe("full");
  expect(feedbackMode({ ...open, answerVisibility: "after-submit" }, "submitted", false)).toBe("full");
  expect(feedbackMode({ ...open, answerVisibility: "after-submit" }, "submitted", true)).toBe("topics");
  expect(feedbackMode({ ...open, answerVisibility: "never" }, "submitted", false)).toBeNull();
  expect(feedbackMode({ ...closed, answerVisibility: "never" }, "submitted", false)).toBe("topics");
  expect(feedbackMode(closed, "in-progress", false)).toBeNull();
  expect(feedbackMode({ ...closed, answerVisibility: "after-close", writing: true }, "submitted", false)).toBeNull();
});
test("a hidden key isn't even sent to the AI", () => {
  const hidden = feedbackPrompt(input([right, wrong], false), "F").prompt, shown = feedbackPrompt(input([right, wrong], true), "F").prompt;
  expect(hidden).not.toContain("KEYTEXT"); expect(hidden).not.toContain("WHYTEXT"); expect(hidden).toContain("still secret");
  expect(shown).toContain("KEYTEXT"); expect(shown).toContain("WHYTEXT");
});
test("a very long exam is shortened but still has every question", () => {
  const long = Array.from({ length: 120 }, () => item({ q: { question: "word ".repeat(500), explanation: "x ".repeat(500) } })), text = paperText(long, true);
  expect(text.length).toBeLessThanOrEqual(12_000); expect(text).toContain("Q120 [");
});
test("numbers come from the marks, whatever the AI says", () => {
  const r = feedbackSchema.parse({
    summary: "**Good** start overall.", goodAt: ["You know len.", 5], topics: [{ name: "Lists", questions: [1, 2, 2, 99] }, { name: "Loops", questions: ["Q3", 1] }, { name: "Ghost", questions: [50] }],
    mistakes: [{ question: 1, whatHappened: "Not wrong at all", remember: "Ignore me" }, { question: 2, whatHappened: "Mixed up", remember: "len counts" }, { question: 2, whatHappened: "Again", remember: "Again" }],
    roadmap: [{ title: "Lists", what: "How", practice: "Write one", days: 99 }, { title: "Loops", practice: "Write two", days: "soon" }, { title: "", practice: "" }],
  });
  const c = toContent(r, [right, wrong, skipped], true)!;
  expect(c.summary).toBe("Good start overall."); expect(c.goodAt).toEqual(["You know len."]);
  expect(c.topics).toEqual([{ name: "Loops", right: 0, total: 1 }, { name: "Lists", right: 1, total: 2 }]);
  expect(c.mistakes.map((m) => m.question)).toEqual([2]); expect(c.roadmap.map((s) => s.days)).toEqual([14, 2]);
  expect(toContent(r, [right, wrong, skipped], false)!.mistakes).toEqual([]);
  expect(toContent(r, [wrong, skipped], true)!.goodAt).toEqual([]);
});
test("if the AI gives a hidden answer away, that part is dropped or the whole reply refused", () => {
  const step = (practice: string) => ({ title: "Loops", what: "", practice }), base = { summary: "You did fine.", roadmap: [step("Write a loop"), step("Try KEYTEXT now"), step("Count the keytexts")] };
  expect(toContent(feedbackSchema.parse(base), [wrong], false)!.roadmap.map((s) => s.practice)).toEqual(["Write a loop", "Count the keytexts"]);
  expect(toContent(feedbackSchema.parse(base), [wrong], true)!.roadmap).toHaveLength(3);
  expect(toContent(feedbackSchema.parse({ ...base, summary: "The answer is KEYTEXT." }), [wrong], false)).toBeNull();
});
test("an answer with no summary or no plan is refused", () => {
  for (const bad of [{}, { summary: "Fine work", roadmap: [] }, { summary: "", roadmap: [{ title: "Abc", practice: "Def" }, { title: "Abc", practice: "Def" }] }]) expect(feedbackSchema.safeParse(bad).success).toBe(false);
});
test("changed marks are noticed", () => { expect(basisOf([right, wrong])).not.toBe(basisOf([wrong, wrong])); });

const row = (percentage: number, day: number, over: Partial<ReportRow> = {}): ReportRow => ({ id: String(day), exam: String(day), practice: false, title: `E${day}`, subject: "Python", kind: "Exam", percentage, score: percentage, total: 100, at: new Date(2026, 1, day).toISOString(), attemptNo: 1, pending: false, open: true, passed: percentage >= 40, correct: 5, wrong: 5, skipped: 0, seconds: 1200, minutes: 30, classAverage: null, feedback: false, ...over });
const me = { name: "A", roll: "", className: "" };
test("the report leaves out unmarked exams and narrows to a subject", () => {
  const rows = [row(80, 3), row(40, 1), row(0, 4, { pending: true, passed: null }), row(90, 2, { subject: "Java" })], all = buildReport(me, rows, []), py = buildReport(me, rows, [], "Python");
  expect(all.totals).toMatchObject({ marked: 3, average: 70, best: 90, judged: 3 }); expect(all.rows[0]!.pending).toBe(true); expect(all.progress.map((p) => p.you)).toEqual([40, 90, 80]);
  expect(py.totals.average).toBe(60); expect(py.subjects).toEqual(["Java", "Python"]); expect(buildReport(me, rows, [], "Nope").subject).toBe("");
  expect(buildReport(me, [], []).totals).toMatchObject({ marked: 0, average: 0, best: 0 });
});
test("a second try never drags the average down, and practice exams stay out of it", () => {
  const r = buildReport(me, [row(90, 3, { exam: "x", attemptNo: 2 }), row(30, 1, { exam: "x" }), row(10, 4, { practice: true })], []);
  expect(r.totals).toMatchObject({ marked: 1, average: 90 }); expect(r.rows).toHaveLength(3); expect(r.progress.map((p) => p.you)).toEqual([30, 90]);
});
test("sentences need enough exams behind them", () => {
  expect(notesOn([row(20, 1)])).toEqual([]);
  expect(notesOn([row(40, 1), row(40, 2), row(80, 3), row(80, 4)])[0]).toBe("Your scores are going up: 80% on average in your last 2 exams, 40% in the 2 before that.");
  expect(notesOn([row(50, 1, { skipped: 10 }), row(50, 2)]).join()).toContain("left 10 of 30 questions empty");
  expect(notesOn([row(90, 1), row(90, 2), row(50, 3, { subject: "Java" }), row(50, 4, { subject: "Java" })]).join()).toContain("You do best in Python (90%). Java (50%)");
});
test("the same topic adds up across exams, and small ones aren't judged", () => {
  const t = mergeTopics([{ subject: "Python", topics: [{ name: "For Loops", right: 0, total: 2 }, { name: "Lists", right: 3, total: 3 }] }, { subject: "Python", topics: [{ name: "for loops", right: 1, total: 2 }, { name: "Files", right: 0, total: 1 }] }, { subject: "Java", topics: [{ name: "For loops", right: 2, total: 2 }] }]);
  expect(t.weak).toEqual([{ name: "For Loops", subject: "Python", right: 1, total: 4 }]); expect(t.strong.map((x) => x.name)).toEqual(["Lists"]);
});

test("medals count real steps, and levels cover every score", () => {
  const m = medals({ exams: 5, high: 0, attended: 500, coded: 2, solved: 0, streak: 0 }), of = (k: string) => m.find((x) => x.key === k)!;
  expect(of("exams")).toMatchObject({ rank: 2, goal: 15 }); expect(of("high")).toMatchObject({ rank: 0, goal: 1 }); expect(of("attended")).toMatchObject({ rank: 4, goal: 120 }); expect(of("coded")).toMatchObject({ rank: 0, goal: 3 });
  expect([0, 39, 40, 60, 79, 80, 100].map((v) => LEVELS[levelOf(v)]!.name)).toEqual(["Practise first", "Practise first", "Getting there", "Good", "Good", "Strong", "Strong"]);
});
