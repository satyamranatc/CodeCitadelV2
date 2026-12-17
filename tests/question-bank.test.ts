import { expect, test } from "vitest";
import { groupRepeats, onlyNew, pickFor, type Asked } from "@/lib/question-bank";

const q = (question: string, answer = "break", more: Partial<Asked> = {}): Asked => ({ question, questionType: "text", options: [{ id: "a", text: answer }, { id: "b", text: "something else" }], correctAnswer: "a", ...more }) as Asked;

test("the same question in slightly other words is one question", () => {
  const list = [q("Which keyword is used to leave a loop early?"), q("What keyword leaves a loop early?"), q("which keyword leaves a loop  early")];
  expect(groupRepeats(list)).toHaveLength(1);
});
test("questions that only look alike stay apart", () => {
  const apart: [Asked, Asked][] = [
    [q("Which keyword leaves a loop early?"), q("Which keyword does not leave a loop early?")],
    [q("What is 7 // 2?", "3"), q("What is 7 // 3?", "3")], [q("What is 8 / 4?", "2"), q("What is 8 - 4?", "2")],
    [q("Which keyword leaves a loop early?"), q("Which keyword leaves a loop early?", "continue")],
    [q("What does this print?", "4", { codeSnippet: "print(4)" }), q("What does this print?", "4", { codeSnippet: "print(2+2)" })],
  ];
  for (const pair of apart) expect(groupRepeats(pair), pair.map((x) => x.question).join(" / ")).toHaveLength(2);
});
test("only new questions are kept, each once", () => {
  const fresh = [q("What keyword leaves a loop early?"), q("Which type cannot be changed?", "tuple"), q("Which type can not be changed?", "tuple")];
  expect(onlyNew(fresh, [q("Which keyword leaves a loop early?")]).map((x) => x.question)).toContain("Which type cannot be changed?");
  expect(onlyNew(fresh, [q("Which keyword leaves a loop early?")]).map((x) => x.question)).not.toContain("What keyword leaves a loop early?");
});
test("a new paper takes fairly from each test, or the hard ones, or the ones used least", () => {
  const pool = [...Array.from({ length: 10 }, (_, i) => ({ id: `a${i}`, exams: ["a"], wrong: i / 10 })), { id: "b0", exams: ["b"], wrong: null }, { id: "b1", exams: ["b", "a"], wrong: 1 }];
  const ids = (n: number, o: "mix" | "hard" | "rest") => pickFor(pool, ["a", "b"], n, o).map((x) => x.id);
  expect(ids(4, "mix").filter((x) => x.startsWith("b"))).toHaveLength(2);
  expect(ids(2, "hard")).toEqual(["b1", "a9"]);
  expect(ids(11, "rest")).not.toContain("b1");
  expect(new Set(ids(50, "mix")).size).toBe(12);
});
