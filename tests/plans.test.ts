import { expect, test } from "vitest";
import { PLANS } from "@/lib/plans";

test.each(PLANS.map((p) => [p.name, p] as const))("%s has a full, clear day for every class", (_, plan) => {
  expect(plan.days.length).toBeGreaterThanOrEqual(20);
  for (const d of plan.days) {
    expect([d.part, d.title, d.goal, d.practice].every((x) => typeof x === "string" && x.length > 2), d.title).toBe(true);
    expect(d.points.length, d.title).toBeGreaterThanOrEqual(3);
    expect(d.points.length, d.title).toBeLessThanOrEqual(5);
    expect([d.title.length <= 120, d.goal.length <= 200, d.points.every((p) => p.length <= 200)], d.title).toEqual([true, true, true]);
  }
  expect(new Set(plan.days.map((d) => `${d.part}${d.title}`)).size).toBe(plan.days.length);
});
