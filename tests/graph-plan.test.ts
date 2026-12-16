import { expect, test } from "vitest";
import { graphOf } from "@/lib/courses";
import { planOfGraph, W } from "@/lib/graph-plan";

test.each(["A -> B: go\nB -> A: back", "Client -> A very long server name with many words in it\nClient -> Cache\nCache -> Database: miss\nDatabase -> Client", "A -> B\nA -> C\nA -> D\nB -> E\nC -> E\nD -> E"])("every box fits on a phone and none covers another: %#", (text) => {
  const p = planOfGraph(graphOf(text)!);
  for (const b of p.boxes) { expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.w).toBeLessThanOrEqual(W); expect(b.y + b.h).toBeLessThanOrEqual(p.high); expect(b.lines.length).toBeGreaterThan(0); }
  for (const [i, a] of p.boxes.entries()) for (const b of p.boxes.slice(i + 1)) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
  for (const a of p.arrows) expect(a.d + a.tip).not.toMatch(/NaN|undefined/);
});
