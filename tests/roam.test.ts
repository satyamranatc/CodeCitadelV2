import { expect, test } from "vitest";
import { ALONE, arc, FRESH, linesFor, luckOf, mayRoam, nextVisit, pickScene, quoted, SCENES, sentHome, tilt, visited, WILD } from "@/lib/roam";

const DAY = "2026-12-23", NOW = Date.parse(`${DAY}T10:00:00Z`), MIN = 60_000;
test("Aethria never walks where somebody writes, reads, is examined or is in a class", () => {
  const id = "a".repeat(24);
  for (const p of ["/", "/dashboard", "/practice", "/notes", "/notes/python", `/classes/${id}`, `/classes/${id}/people`, "/community", "/course/networking", "/management/students", "/management/reports", "/attendance", "/share", "/share/codes"]) expect(mayRoam(p), p).toBe(true);
  for (const p of [`/exams/${id}`, `/exams/${id}/take`, `/attempts/${id}`, `/classes/${id}/live`, `/classes/${id}/labs`, "/messages", "/messages/x", "/notes/python/loops", "/problems/two-sum", "/course/networking/what-is-a-network", "/practice/battle", "/design", "/privacy", "/admin/people", `/management/students/${id}`, `/management/exams/${id}`, `/classes/${id}/attendance`, "/attendance/sheet"]) expect(mayRoam(p), p).toBe(false);
});
test("it waits longer each time, stops for the day, and stays away when sent home", () => {
  expect(nextVisit(FRESH, NOW, DAY, 0)).toBe(8_000);
  let m = visited(FRESH, NOW, DAY, "peek"); const first = nextVisit(m, NOW, DAY, 0)!; m = visited(m, NOW, DAY, "nap"); expect(nextVisit(m, NOW, DAY, 0)!).toBeGreaterThan(first); expect(first).toBeGreaterThan(MIN); expect(first).toBeLessThan(2 * MIN);
  for (let i = 0; i < 27; i++) m = visited(m, NOW, DAY, "show");
  expect(nextVisit(m, NOW, DAY, 1)!).toBeLessThan(6 * MIN); m = visited(m, NOW, DAY, "show");
  expect(nextVisit(m, NOW, DAY, 0)).toBeNull(); expect(nextVisit(m, NOW + 24 * 60 * MIN, "2026-12-24", 0)).not.toBeNull();
  const once = sentHome(FRESH, DAY); expect(nextVisit(once, NOW, DAY, 0)).toBeNull(); expect(nextVisit(once, NOW + 24 * 60 * MIN, "2026-12-24", 0)).not.toBeNull();
  const thrice = sentHome(sentHome(once, "2026-12-24"), "2026-12-25"); expect(nextVisit(thrice, NOW + 6 * 24 * 60 * MIN, "2026-12-29", 0)).toBeNull(); expect(nextVisit(thrice, NOW + 40 * 24 * 60 * MIN, "2027-02-01", 0)).not.toBeNull();
});
test("no scene comes back soon, and one place is enough for a visit", () => {
  let m = FRESH; const seen: string[] = [];
  for (let i = 0; i < 40; i++) { const s = pickScene(m, (i * 0.37) % 1, 5); expect(seen.slice(-4)).not.toContain(s); seen.push(s); m = visited(m, NOW, DAY, s); }
  expect(new Set(seen).size).toBeGreaterThan(5); for (let l = 0; l <= 1; l += 0.1) { const s = pickScene(FRESH, l, 1); expect(SCENES).toContain(s); expect(["hopper", "seek", "vanish", "wave", "shove", "catch"]).not.toContain(s); }
  for (const s of ["smash", "munch", "heist"] as const) expect(ALONE).toContain(s);
  for (const s of WILD) expect(SCENES).toContain(s); for (const s of ALONE) expect(WILD).toContain(s); expect(SCENES).not.toContain("greet");
});
test("a thing it plays with tilts, but its corners hardly move", () => {
  for (const w of [56, 120, 400, 1200, 3000]) { const d = tilt(w); expect(d).toBeGreaterThan(0); expect(d).toBeLessThanOrEqual(3); expect(Math.sin((d * Math.PI) / 180) * w / 2).toBeLessThanOrEqual(5.001); }
});
test("a jump starts and ends where it should and never leaves the screen", () => {
  const { points, ms } = arc({ x: 0, y: 300 }, { x: 400, y: 120 }, 40);
  expect(points[0]).toEqual({ x: 0, y: 300 }); expect(points.at(-1)!.x).toBe(400); expect(points.at(-1)!.y).toBeCloseTo(120); expect(Math.min(...points.map((p) => p.y))).toBeGreaterThanOrEqual(39.9); expect(Math.min(...points.map((p) => p.y))).toBeLessThan(120); expect(ms).toBeLessThanOrEqual(980);
  for (const p of ["/", "/dashboard", "/practice", "/management/students", "/management/teachers", "/management/exams", "/management/classrooms", "/attendance", "/share", "/admin"]) for (const l of linesFor(p)) expect(l.length).toBeLessThan(60);
});

test("the day for a recommendation is a different one for everybody, about one in three", () => {
  let n = 0; for (let p = 0; p < 60; p++) for (let d = 1; d <= 28; d++) if (luckOf(`person${p}:2026-12-${d}`) < 1 / 3) n++;
  expect(n / (60 * 28)).toBeGreaterThan(0.28); expect(n / (60 * 28)).toBeLessThan(0.39); expect(luckOf("a:1")).toBe(luckOf("a:1"));
});
test("she remembers which quotes she said, and forgets the oldest after half the list", () => {
  let m = FRESH; for (let i = 0; i < 9; i++) m = quoted(m, i, 10); expect(m.quotes).toEqual([4, 5, 6, 7, 8]); expect(quoted(m, 5, 10).quotes).toEqual([4, 6, 7, 8, 5]); expect(SCENES).toContain("quote");
});
