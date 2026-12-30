import { describe, expect, it } from "vitest";
import { QUOTES } from "@/lib/quotes";
import { warmFor } from "@/lib/warm-up";

describe("the waiting room", () => {
  it("has enough lines for a long wait, each one once, short, and with whoever said it", () => {
    expect(QUOTES.length).toBeGreaterThan(15); expect(new Set(QUOTES.map((q) => q.text)).size).toBe(QUOTES.length);
    for (const { text, who } of QUOTES) { expect(text.split(" ").length, text).toBeLessThan(21); expect(text, text).toMatch(/[.!?]$/); expect(who.length, text).toBeGreaterThan(3); }
  });
  it("has a quiz and facts for any class, also one it knows nothing about", () => { for (const s of ["Python", "Java", "Something new", ""]) { const w = warmFor(s); expect(w.quizzes.length, s).toBeGreaterThan(2); expect(w.facts.length, s).toBeGreaterThan(2); } });
});
