import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { TASKS } from "@/lib/design/tasks";
import { gaps, readSubjects } from "../scripts/subjects-text";

test("every added subject is complete and fits what the subject editor accepts", () => {
  const all = readSubjects(readFileSync("scripts/data/more-subjects.txt", "utf8"));
  expect(all.map((s) => s.name)).toEqual(["Digital Marketing", "Cyber Security", "Data Analytics", "Data Science", "Data Engineering", "App Development with React Native", "App Development with Flutter & Dart", "Node.js, Express & MongoDB"]);
  for (const s of all) {
    expect(s.modules.length, s.name).toBeGreaterThanOrEqual(12); expect(s.assignments[0]!.parts.length, s.name).toBe(4); expect(new Set(s.modules.map((m) => m.title)).size).toBe(s.modules.length);
    for (const m of s.modules) { expect(m.roadmapSteps.length, `${s.name}: ${m.title}`).toBeGreaterThanOrEqual(4); expect(m.title.length).toBeLessThanOrEqual(200); expect(m.roadmapSteps.every((t) => t && t === t.trim())).toBe(true); }
    expect(s.assignments[0]!.parts.every((p) => p.tasks.length > 1 && p.tasks.every(Boolean))).toBe(true);
  }
});

test("an empty old subject gets topics, and nothing written by a person is replaced", () => {
  const [html, , , , excel] = readSubjects(readFileSync("scripts/data/fill-subjects.txt", "utf8")), mod = (title: string, extra = {}) => ({ _id: title, title, description: "Mine", order: 1, roadmapSteps: [] as string[], ...extra });
  const h = gaps({ modules: [mod("Forms & Inputs"), mod("My own module")] }, html!)!;
  expect(h.modules[0]).toMatchObject({ _id: "Forms & Inputs", description: "Mine" }); expect(h.modules[0]!.roadmapSteps!.length).toBe(5);
  expect(h.modules[1]).toEqual(mod("My own module")); expect(h.modules.length).toBe(9); expect(h.assignments!.length).toBe(1);
  const e = gaps({ modules: [mod("Intro", { description: "" })], assignments: [{ code: "X" }] }, excel!)!;
  expect(e.modules.length).toBe(11); expect(e.modules[0]!.description).toMatch(/Excel/); expect(e.assignments).toBeUndefined();
  expect(gaps({ modules: [mod("Intro", { roadmapSteps: ["One"] })] }, excel!)).toBeNull();
});

test("CSS has an assignment for each topic and pen design challenges that name real designs", () => {
  const css = readSubjects(readFileSync("scripts/data/fill-subjects.txt", "utf8")).find((s) => s.name === "CSS")!, titles = new Set(TASKS.map((t) => t.title));
  expect(css.assignments.length).toBe(12); expect(css.assignments.filter((a) => a.title.includes("Pen Design Challenge")).length).toBe(4); expect(new Set(css.assignments.map((a) => a.code)).size).toBe(12);
  for (const a of css.assignments) {
    expect(["Beginner", "Intermediate", "Advanced"]).toContain(a.level); expect(a.parts.length, a.title).toBe(4); expect(a.bonusChallenge.length).toBeGreaterThan(10); expect(a.parts.every((p) => p.tasks.length === 3), a.title).toBe(true);
    for (const [, name] of [...a.parts.flatMap((p) => p.tasks), a.bonusChallenge].join(" ").matchAll(/"([^"]+)"/g)) if (name !== "New") expect(titles.has(name!), name).toBe(true);
  }
});
