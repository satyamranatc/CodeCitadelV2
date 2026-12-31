import { describe, expect, it } from "vitest";
import { creditOf, mixed, nextQuote, QUOTES, spoken } from "@/lib/quotes";
import { warmFor } from "@/lib/warm-up";

describe("the waiting room", () => {
  it("has enough lines for a long wait, each one once, short, and with whoever said it", () => {
    expect(QUOTES.length).toBeGreaterThan(100); expect(new Set(QUOTES.map((q) => q.text.toLowerCase())).size).toBe(QUOTES.length);
    for (const { text, who } of QUOTES) { expect(text.length, text).toBeLessThan(165); expect(text, text).toMatch(/[.!?]”?$/); expect(text, text).not.toMatch(/—|'/); expect(who.length, text).toBeGreaterThan(3); }
  });
  it("never puts words in somebody’s mouth", () => {
    const by = (words: string) => QUOTES.find((q) => q.text.includes(words))!, line = (words: string) => { const c = creditOf(by(words)); return c.before + c.who + c.after; };
    expect(line("cannot be borrowed")).toBe("An idea from Acharya Prashant, in simple words"); expect(spoken(by("cannot be borrowed"))).not.toMatch(/[“”]/);
    expect(line("stay with problems longer")).toBe("Often credited to Albert Einstein"); expect(line("something incredible")).toMatch(/^Sharon Begley/); expect(line("someone who cares")).toMatch(/^Michael Feathers/);
    expect(spoken(by("Talk is cheap"))).toBe("“Talk is cheap. Show me the code.”"); expect(spoken(by("most dangerous phrase"))).toBe("“The most dangerous phrase in the language is, ‘We’ve always done it this way.’”");
  });
  it("mixes a fact in after every second quote, and shows every quote", () => {
    const all = mixed(QUOTES, ["a", "b"]); expect(all.filter((l) => "quote" in l)).toHaveLength(QUOTES.length); expect(all.slice(0, 6).map((l) => ("fact" in l ? l.fact : "-"))).toEqual(["-", "-", "a", "-", "-", "b"]); expect(mixed(QUOTES, [])).toHaveLength(QUOTES.length);
  });
  it("doesn’t bring a quote back soon", () => {
    let seen: number[] = []; for (let i = 0; i < 200; i++) { const n = nextQuote(seen, (i * 0.37) % 1); expect(seen).not.toContain(n); seen = [...seen, n].slice(-50); }
    expect(QUOTES[nextQuote(QUOTES.map((_, i) => i), 0.999)]).toBeDefined();
    // At her desk there is room for a short one only, also when she has said all of those.
    for (const [most, many] of [[36, 3], [49, 15], [90, 80]] as const) { const short = QUOTES.map((_, i) => i).filter((i) => spoken(QUOTES[i]!).length <= most); expect(short.length).toBeGreaterThanOrEqual(many); for (let luck = 0; luck < 1; luck += 0.05) { expect(short).toContain(nextQuote([], luck, most)); expect(short).toContain(nextQuote(short, luck, most)); } }
  });
  it("has a quiz and facts for any class, also one it knows nothing about", () => { for (const s of ["Python", "Java", "Something new", ""]) { const w = warmFor(s); expect(w.quizzes.length, s).toBeGreaterThan(2); expect(w.facts.length, s).toBeGreaterThan(2); } });
});
