import { describe, expect, it } from "vitest";
import { LEVELS, levelsOf, sameSubject } from "@/lib/self-practice";

describe("try by yourself", () => {
  it("always shows five levels, made or not", () => {
    const { steps, ready, next } = levelsOf([{ level: 2, status: "published", passed: false }]);
    expect(steps).toHaveLength(5);
    expect(LEVELS.map((l) => l.level)).toEqual([1, 2, 3, 4, 5]);
    expect(steps.map((s) => Boolean(s.row))).toEqual([false, true, false, false, false]);
    expect([ready, next]).toEqual([1, 2]);
  });
  it("sends a student to the first level they haven't passed", () => {
    const rows = [1, 2, 3].map((level) => ({ level, status: "published", passed: level === 1 }));
    expect(levelsOf(rows)).toMatchObject({ passed: 1, next: 2 });
    expect(levelsOf(rows.map((r) => ({ ...r, passed: true }))).next).toBeNull();
  });
  it("shows the published copy of a level, not a draft of it", () => {
    const rows = [{ level: 1, status: "draft", passed: false }, { level: 1, status: "published", passed: true }];
    expect(levelsOf(rows).steps[0]!.row).toBe(rows[1]);
  });
  it("matches a subject by whole words", () => {
    expect(sameSubject("Python Programming", "python")).toBe(true);
    expect(sameSubject("JavaScript", "Java")).toBe(false);
    expect(sameSubject("", "Java")).toBe(false);
  });
});
