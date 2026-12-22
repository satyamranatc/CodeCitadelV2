import { expect, test } from "vitest";
import { before, CONCEPTS, conceptOf, GOALS, known, layout, nextUp, stateOf } from "@/lib/knowledge";
import { isReady, SUBJECTS } from "@/lib/notes";
import { ROADMAPS } from "@/lib/roadmaps";

test("every road has a goal, and every idea names only ideas that exist", () => {
  expect(Object.keys(GOALS).sort()).toEqual(ROADMAPS.map((r) => r.id).sort());
  for (const c of CONCEPTS) for (const n of c.needs) expect(conceptOf(n), `${c.id} needs ${n}`).toBeTruthy();
  for (const g of Object.values(GOALS)) g.forEach((id) => expect(conceptOf(id)).toBeTruthy());
  const used = new Set(Object.values(GOALS).flatMap((g) => [...before(g)])); expect(CONCEPTS.filter((c) => !used.has(c.id)).map((c) => c.id)).toEqual([]);
});
test("no link in it leads to an unwritten chapter", () => {
  const bad = CONCEPTS.flatMap((c) => c.learn).flatMap(({ href }) => { const m = /^\/notes\/([^/]+)(?:\/(.+))?$/.exec(href); if (!m) return []; const s = SUBJECTS.find((x) => x.slug === m[1]); return s && (m[2] ? s.chapters.some((x) => x.slug === m[2] && x.body) : isReady(s)) ? [] : [href]; });
  expect(bad).toEqual([]);
});
test("lines only ever go down, and a row stays narrow enough for a phone", () => {
  for (const goal of Object.values(GOALS)) { const l = layout(goal), row = new Map(l.placed.map((p) => [p.id, p.row])); for (const { from, to } of l.lines) expect(row.get(from)!).toBeLessThan(row.get(to)!); for (let r = 0; r < l.rows; r++) expect(l.placed.filter((p) => p.row === r).length).toBeLessThanOrEqual(4); }
});
test("Python, NumPy, Pandas, SQL, PySpark, Data Engineering", () => {
  const order = ["python", "numpy", "pandas", "spark", "pipelines"], path = before(GOALS.de!); order.forEach((x) => expect(path.has(x)).toBe(true)); expect(path.has("sql")).toBe(true);
  const have = known({ pandas: { done: 9, total: 10 } }, {}); expect(have.has("python")).toBe(true); expect(have.has("cleaning")).toBe(false);
  expect(stateOf("cleaning", have, {})).toBe("open"); expect(stateOf("spark", have, {})).toBe("later"); expect(stateOf("sql", have, { sql: { done: 1, total: 9 } })).toBe("going");
  expect(nextUp(path, new Set(), {})).toBe("basics"); expect(["tables", "cleaning", "git"]).toContain(nextUp(path, have, {})); expect(nextUp(path, path, {})).toBeNull();
});
