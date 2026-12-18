import { expect, test } from "vitest";
import { countLeaves, MAX_LEAVES } from "@/lib/exam-core";
import { average, mostWrong, questionStats, spread } from "@/lib/exam-stats";

const q = (id: string, questionType = "text") => ({ _id: id, question: `Q ${id}`, questionType, correctAnswer: "A", options: [{ id: "A", text: "right" }, { id: "B", text: "trap" }] });
const a = (questionId: string, selectedAnswer: string | null, isCorrect: boolean) => ({ questionId, selectedAnswer, isCorrect });

test("the questions most students got wrong come first, with the wrong option they chose", () => {
  const stats = questionStats([{ answers: [a("1", "A", true), a("2", "B", false)] }, { answers: [a("1", null, false), a("2", "B", false)] }, { answers: [a("1", "A", true), a("2", "A", true)] }], [q("1"), q("2"), q("3")]);
  expect(mostWrong(stats).map((s) => [s.n, s.wrong, s.marked, s.skipped, s.wrongPercent, s.trap?.count])).toEqual([[2, 2, 3, 0, 67, 2], [1, 1, 3, 1, 33, undefined]]);
  expect(stats[2]!.wrongPercent).toBeNull();
});
test("code that isn't marked yet doesn't count as wrong", () => {
  const [s] = questionStats([{ answers: [{ questionId: "1", submittedCode: "x", isCorrect: false, needsReview: true }] }, { answers: [{ questionId: "1", submittedCode: " ", isCorrect: false }] }], [q("1", "practical")]);
  expect([s!.marked, s!.wrong, s!.skipped]).toEqual([1, 1, 1]);
});
test("the spread puts full marks in the last part, and an empty class has no average", () => {
  expect(spread([0, 19.9, 20, 59, 80, 100])).toEqual([2, 1, 1, 0, 2]);
  expect([average([]), average([50, 75])]).toEqual([null, 63]);
});
test("one switch of tab is one leaving, even when the browser reports it twice", () => {
  const at = (type: string, s: number) => ({ type, at: new Date(1e12 + s * 1000) });
  expect(countLeaves([at("fullscreen_exit", 0), at("tab_hidden", 0.4), at("returned", 2), at("paste", 3), at("window_blur", 30)])).toBe(2);
  expect(countLeaves([0, 10, 20, 30, 40].map((s) => at("tab_hidden", s)))).toBe(MAX_LEAVES + 1);
});
