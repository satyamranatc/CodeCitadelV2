import { expect, test } from "vitest";
import type { CheckRow } from "@/lib/checks";
import { reviewSchema, toReview } from "@/lib/review";
import { errorLine, neverRan, onlyExamples, whyNot } from "@/lib/why";
const row = (x: Partial<CheckRow>): CheckRow => ({ pass: false, hidden: false, input: "1", expected: "a\nb", got: "", err: "", ended: "ok", ...x });

test("a wrong answer says what is different and where", () => {
  expect(whyNot(row({ pass: true }))).toBeNull();
  expect(whyNot(row({ got: "A\nb" }))!.say).toContain("capital"); expect(whyNot(row({ got: "a b" }))!.say).toContain("spaces");
  expect(whyNot(row({ got: "Answer: a\nb" }))!.say).toContain("something extra"); expect(whyNot(row({ got: "a\nc" }))).toMatchObject({ say: "Line 2 is different", line: 1 });
  expect(whyNot(row({ got: "a" }))!.say).toBe("It printed 1 of 2 lines"); expect(whyNot(row({}))!.say).toBe("It printed nothing"); expect(whyNot(row({ ended: "slow" }))!.say).toContain("too long");
});
test("errors are put in plain words, with the student's own line", () => {
  const py = 'Traceback (most recent call last):\n  File "<frozen runpy>", line 88\n  File "main.py", line 2, in <module>\n    File "main.py", line 5, in f\nNameError: name "totl" is not defined';
  expect(errorLine(py)).toBe(5); expect(whyNot(row({ ended: "failed", err: py }))).toMatchObject({ say: "It uses a name it doesn’t know", help: expect.stringContaining("line 5") });
  expect(errorLine("Main.java:7: error: ';' expected")).toBe(7); expect(whyNot(row({ ended: "failed", err: "x", got: "a\nb" }))!.say).toContain("right, but then it crashed");
});
test("a hidden test never shows what it wanted", () => {
  const r = whyNot(row({ hidden: true, input: "", expected: "", got: "" }))!; expect(r.say).toBe("It printed something else here");
  expect(onlyExamples([row({ pass: true }), row({ hidden: true })])).toBe(true); expect(onlyExamples([row({ pass: true }), row({ hidden: true, pass: true })])).toBe(false);
  expect(neverRan([row({ ended: "failed", err: "SyntaxError: x" }), row({ hidden: true, ended: "failed" })])?.err).toContain("SyntaxError"); expect(neverRan([row({ ended: "failed", err: "ZeroDivisionError" })])).toBeNull();
});
test("a practice check adds up to 10 and a crash can't score well", () => {
  const ai = reviewSchema.parse({ does: 9, careful: "1.5", neat: 1.5, good: null, fix: { line: 40, text: "Look at the loop" }, next: "x" }), files = [{ name: "main.py", content: "a\nb" }];
  expect(toReview(ai, "ok", files)).toMatchObject({ points: 10, fix: { line: null } }); expect(toReview(ai, "failed", files).points).toBe(3.5);
  expect(toReview({ ...ai, complete: false }, "ok", files).points).toBe(7.5); // nearly right is not excellent
  expect(toReview(reviewSchema.parse({ does: 0, careful: 1.5, neat: 1.5 }), "ok", files).points).toBe(0);
});
