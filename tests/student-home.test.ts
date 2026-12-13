import { expect, test, vi } from "vitest";
import { citadel, FULL, progressOf } from "@/lib/citadel";
vi.mock("@/lib/session", () => ({})); vi.mock("@/server/labs", () => ({ labDays: async () => [] })); vi.mock("@/server/attendance", () => ({ myAttendance: async () => ({}) }));
import { monthOf, nextUp, teacherNext } from "@/server/student-home";

test("the citadel grows from the ground and never floats", () => {
  expect(citadel(0).filter((b) => b.built)).toHaveLength(0); expect(citadel(9999).every((b) => b.built)).toBe(true);
  expect([0, 1, FULL, FULL + 1, 2 * FULL].map(progressOf)).toEqual([{ number: 1, built: 0 }, { number: 1, built: 1 }, { number: 1, built: FULL }, { number: 2, built: 1 }, { number: 2, built: FULL }]);
  for (let n = 1; n <= FULL; n++) { const built = citadel(n).filter((b) => b.built), has = new Set(built.map((b) => `${b.x},${b.y},${b.z}`)); expect(built).toHaveLength(n); expect(built.every((b) => b.z === 0 || has.has(`${b.x},${b.y},${b.z - 1}`))).toBe(true); }
});
test("the month starts on the right weekday and shows a missed class over an attended one", () => {
  const m = monthOf("2026-12-13", [{ day: "2026-12-10", came: true }, { day: "2026-12-10", came: false }, { day: "2026-12-11", came: true }], [{ at: "2026-12-16T18:29:00Z", text: "Lists, due" }]);
  // 1 December 2026 is a Tuesday, so Monday is blank.
  expect(m[0]).toBeNull(); expect(m[1]).toMatchObject({ n: 1, past: true }); expect(m).toHaveLength(32);
  const on = (n: number) => m.find((d) => d?.n === n)!;
  expect(on(10)).toMatchObject({ came: false, missed: true }); expect(on(11)).toMatchObject({ came: true, missed: false }); expect(on(13).today).toBe(true); expect(on(16).due).toEqual(["Lists, due"]);
});
test("the next step is the most pressing one", () => {
  const later = { key: "a", id: "c1", name: "Python", teacher: "", room: "2", next: "Loops", slot: { day: 0, start: "18:00", end: "19:00" }, phase: "later" as const, live: false, students: 1, register: null };
  const job = (title: string, hours: number | null, urgent = "") => ({ key: title, href: `/${title}`, title, kind: "Assignment", where: "Python", due: hours === null ? null : new Date(Date.now() + hours * 3600_000), urgent });
  const up = (todo: ReturnType<typeof job>[], now: (typeof later)[] = [], live = false) => nextUp({ classes: live ? [{ id: "c1", name: "Python", live: true }] : [], todo } as unknown as Parameters<typeof nextUp>[0], now).title;
  expect(up([job("exam", 1, "In progress")], [later], true)).toBe("exam"); expect(up([job("x", 1)], [later], true)).toBe("Python");
  expect(up([job("soon", 5)], [later])).toBe("soon"); expect(up([job("far", 60)], [later])).toBe("Python"); expect(up([job("far", 60)])).toBe("far"); expect(up([])).toMatch(/question/);
  expect(up([job("far", 60)], [{ ...later, register: { held: false, note: "", here: 0, of: 0 } } as unknown as typeof later])).toBe("far");
});
test("a teacher is told about attendance before marking, and about a live class first", () => {
  const on = { key: "a", id: "c1", name: "Python", teacher: "", room: "", next: "", slot: { day: 0, start: "18:00", end: "19:00" }, phase: "now" as "now" | "over" | "later", live: false, students: 5, register: null as null | { held: boolean; note: string; here: number; of: number } };
  const done = { held: true, note: "", here: 4, of: 5 }, work = [{ href: "/w", title: "Essay", count: 3 }];
  const next = (now: (typeof on)[], live = false, review = work) => teacherNext({ classes: [{ id: "c1", name: "Python", live }], running: [], review }, now as Parameters<typeof teacherNext>[1]);
  expect(next([on], true).cta).toBe("Go to live class"); expect(next([on]).cta).toBe("Take attendance"); expect(next([{ ...on, register: done }]).cta).toBe("Open class");
  expect(next([{ ...on, phase: "over" }]).label).toBe("Attendance not taken"); expect(next([{ ...on, phase: "over", register: { ...done, held: false } }]).title).toBe("Essay");
  expect(next([{ ...on, phase: "over", students: 0 }]).title).toBe("Essay"); expect(next([], false, []).label).toBe("All caught up");
});
