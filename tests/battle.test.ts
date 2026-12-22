import { expect, test, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { along, clock, winnerOf, type Tally } from "@/lib/battle";
import type { SolveDoc } from "@/lib/types";
import { logicLevels, pickFor, problemOf } from "@/server/logic";

const t = (at: number | null, passed = at === null ? 0 : 4): Tally => ({ passed, total: 4, tries: 1, at });
test("more solved wins, then the quicker one, then more tests", () => {
  expect(winnerOf([t(100), t(null)], [t(50), t(60)])).toBe("b");
  expect(winnerOf([t(100), t(900)], [t(300), t(400)])).toBe("b");
  expect(winnerOf([t(null, 3), t(null)], [t(null, 1), t(null, 1)])).toBe("a");
  expect(winnerOf([t(null), t(null)], [t(null), t(null)])).toBeNull();
});
test("the road moves with tests, and only a solve moves it all the way", () => {
  expect(along([t(null, 4)])).toBeLessThan(100); expect(along([t(10)])).toBe(100); expect(along([])).toBe(0);
  expect(clock(61_000)).toBe("1:01"); expect(clock(-5)).toBe("0:00");
});
const solve = (id: string) => ({ _id: `x:${id}:python`, problem: id, lang: "python", solvedAt: new Date(), tries: 1 }) as unknown as SolveDoc;
test("questions come only from levels both have open, and new ones first", () => {
  const levels = logicLevels(), first = levels[0]!.items.map((x) => x.id), far = levels.slice(0, 3).flatMap((l) => l.items.map((x) => solve(x.id)));
  expect(pickFor(far, [], 3).every((id) => first.includes(id))).toBe(true);
  const seen = first.slice(0, 5).map(solve), picked = pickFor(seen, seen, 3);
  expect(new Set(picked).size).toBe(3); expect(picked.filter((id) => first.slice(0, 5).includes(id))).toEqual([]);
  const at = picked.map((id) => problemOf(id)!.at); expect(problemOf(picked[0]!)).toBeTruthy(); expect(at).toHaveLength(3);
});
