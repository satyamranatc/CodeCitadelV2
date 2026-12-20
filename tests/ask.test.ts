import { expect, test } from "vitest";
import { spread } from "@/components/ask";

test("a coding question written as one paragraph gets its parts on their own lines", () => {
  expect(spread("Add two numbers. Input: two integers. Output: their sum.").split("\n")).toEqual(["Add two numbers.", "Input:", "two integers.", "Output:", "their sum."]);
  expect(spread("Add them.\n\n**Input format:** n\nOutput Format: the sum")).toBe("Add them.\n\nInput format:\nn\nOutput Format:\nthe sum");
});
test("everything else stays as the teacher wrote it", () => {
  for (const t of ["Print Output: 5 for n = 2.", "Add two numbers.\nInput:\ntwo integers", "The input is a list. The output is its length.", "a = 5\n  b = 6"]) expect(spread(t)).toBe(t);
});
