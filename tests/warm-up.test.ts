import { expect, test } from "vitest";
import { warmFor } from "@/lib/warm-up";

test("every subject gets quizzes that can be answered", () => {
  for (const name of ["Python", "Core Java", "JavaScript", "SQL and DBMS", "Data analytics", "Digital marketing", ""]) {
    const { facts, quizzes } = warmFor(name); expect(facts.length).toBeGreaterThan(2); expect(quizzes.length).toBeGreaterThan(4);
    for (const q of quizzes) { expect(q.options[q.right], q.q).toBeTruthy(); expect(new Set(q.options).size, q.q).toBe(q.options.length); expect(q.why).toBeTruthy(); }
  }
});
test("JavaScript is not Java, and a data class gets data", () => {
  expect(warmFor("JavaScript batch")).not.toBe(warmFor("Java batch")); expect(warmFor("MERN stack")).toBe(warmFor("Web development"));
  expect(warmFor("Data science with Python").quizzes.some((q) => q.q.includes("pandas"))).toBe(true);
});
