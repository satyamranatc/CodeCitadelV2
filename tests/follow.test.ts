import { expect, test } from "vitest";
import { askFor, ASKS, mayAsk, NOT_ASKED, replied, THANKS } from "@/lib/follow";
import { mayRoam } from "@/lib/roam";

const DAY = "2026-12-25", on = (n: number) => new Date(Date.parse(DAY) + n * 86_400_000).toISOString().slice(0, 10);
test("Aethria asks to follow only on calm pages, never beside exams and marks", () => {
  for (const p of ["/dashboard", "/community", "/classes", "/learn"]) { expect(mayRoam(p), p).toBe(true); expect(mayAsk(NOT_ASKED, p, DAY), p).toBe(true); }
  for (const p of ["/", "/exams", "/results", "/leaderboard"]) expect(mayAsk(NOT_ASKED, p, DAY), p).toBe(false);
});
test("a yes ends it, a maybe later is a month, and silence makes it rarer each time", () => {
  const yes = replied(NOT_ASKED, "yes", DAY); expect(mayAsk(yes, "/dashboard", on(4000))).toBe(false);
  const later = replied(NOT_ASKED, "later", DAY); expect(mayAsk(later, "/dashboard", on(29))).toBe(false); expect(mayAsk(later, "/dashboard", on(30))).toBe(true);
  const once = replied(NOT_ASKED, "none", DAY); expect(mayAsk(once, "/dashboard", DAY)).toBe(false); expect(mayAsk(once, "/dashboard", on(3))).toBe(false); expect(mayAsk(once, "/dashboard", on(4))).toBe(true);
  const twice = replied(once, "none", DAY); expect(mayAsk(twice, "/dashboard", on(7))).toBe(false); expect(mayAsk(twice, "/dashboard", on(8))).toBe(true);
  const busy = replied(NOT_ASKED, "busy", DAY); expect(mayAsk(busy, "/dashboard", DAY)).toBe(false); expect(mayAsk(busy, "/dashboard", on(1))).toBe(true); expect(askFor(busy)).toBe(askFor(NOT_ASKED));
  let f = NOT_ASKED; for (let i = 0; i < 40; i++) f = replied(f, "none", DAY); expect(mayAsk(f, "/dashboard", on(30))).toBe(true);
});
test("it finds another way to ask each time, short enough to read at a glance", () => {
  let f = NOT_ASKED; const heard: string[] = [];
  for (let i = 0; i < ASKS.length; i++) { heard.push(askFor(f)[1]); f = replied(f, "none", DAY); }
  expect(new Set(heard).size).toBe(ASKS.length); expect(askFor(f)[1]).toBe(heard[0]);
  for (const w of heard) { expect(w).toContain("Instagram"); expect(w.length).toBeLessThanOrEqual(75); }
  for (const l of Object.values(THANKS)) for (const [, w] of l) expect(w.length).toBeLessThan(60);
});
