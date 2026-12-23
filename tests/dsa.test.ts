import { describe, expect, it } from "vitest";
import { ALSO, GROUPS, readCode, TOPICS, topicOf } from "@/lib/dsa";
import { readGiven, RUNS, shuffled, written } from "@/lib/dsa/play";
import workbook from "@/lib/logic/workbook.json";

/** The same dice every time, so a failure can be repeated. */
const dice = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const run = (slug: string, typed: Record<string, string>) => { const t = topicOf(slug)!, g = readGiven(t, { ...written(t), ...typed }); if ("problem" in g) throw new Error(g.problem); return RUNS[t.slug]!(g.given); };
const answer = (slug: string, typed: Record<string, string>) => run(slug, typed).at(-1)!.answer;

describe("DSA lessons", () => {
  it("has 22 topics, each in a group and with its own address", () => {
    expect(TOPICS).toHaveLength(22); expect(new Set(TOPICS.map((t) => t.slug)).size).toBe(22);
    for (const [g] of GROUPS) expect(TOPICS.some((t) => t.group === g)).toBe(true);
  });
  it.each(TOPICS.map((t) => [t.slug, t] as const))("%s: every step points at a line of both languages, for many different numbers", (_, t) => {
    const py = readCode(t.code.python), java = readCode(t.code.java), used = new Set<string>();
    for (const c of [py, java]) expect(c.lines.join("\n")).not.toContain("~");
    expect(Object.keys(py.marks).sort()).toEqual(Object.keys(java.marks).sort());
    for (let i = 0; i < 60; i++) {
      const g = readGiven(t, i ? shuffled(t, dice(i)) : written(t)); if ("problem" in g) throw new Error(`${t.slug} ${g.problem}`);
      const steps = RUNS[t.slug]!(g.given); expect(steps.length).toBeGreaterThan(1); expect(steps.length).toBeLessThan(200); expect(steps.at(-1)!.answer).toBeTruthy();
      for (const s of steps) { used.add(s.line); for (const v of s.views) { const ids = v.kind === "net" ? v.knots.map((k) => k.id) : v.kind === "buckets" ? v.buckets.flat().map((c) => c.id) : v.cells.map((c) => c.id); expect(new Set(ids).size, `${t.slug}: two things with one id`).toBe(ids.length); } }
    }
    for (const u of used) if (u !== "start") expect(py.marks, `${t.slug} has no line for ${u}`).toHaveProperty(u);
  });
  it.each(TOPICS.map((t) => [t.slug, t] as const))("%s: the questions have a right answer and nothing is said twice", (_, t) => {
    for (const q of t.quiz) { expect(q.options[q.right]).toBeTruthy(); expect(new Set(q.options).size).toBe(q.options.length); }
    expect(JSON.stringify(t)).not.toMatch(/[—–]/);
  });
  it("sends students only to workbook questions that exist", () => {
    const ids = new Set(workbook.flatMap((s) => s.levels.flatMap((l) => l.problems.map((p) => p.id))));
    for (const [slug, list] of Object.entries(ALSO)) { expect(topicOf(slug), slug).toBeTruthy(); for (const id of list) expect(ids.has(id), id).toBe(true); }
    expect(Object.keys(RUNS).sort()).toEqual(TOPICS.map((t) => t.slug).sort());
  });
  it("sorts whatever it is given, repeats included", () => { for (const s of ["bubble-sort", "insertion-sort", "merge-sort", "quick-sort"]) { expect(answer(s, { list: "5, 3, 5, 0, 3" })).toBe("[0, 3, 3, 5, 5]"); expect(answer(s, { list: "2 1" })).toBe("[1, 2]"); } });
  it("answers the awkward cases", () => {
    expect(answer("binary-search", { list: "9 1 5", target: "4" })).toBe("-1"); expect(answer("two-pointers", { list: "1 2 3", target: "50" })).toBe("None");
    expect(answer("stacks", { text: "([)]" })).toBe("False"); expect(answer("stacks", { text: ")" })).toBe("False"); expect(answer("stacks", { text: "((" })).toBe("False");
    expect(answer("sliding-window", { list: "4 2", target: "6" })).toBe("6"); expect(answer("tries", { text: "cat dog, x" })).toBe("[]"); expect(answer("search-trees", { list: "5 5 5", target: "9" })).toBe("False");
  });
  it("says what is wrong in plain words instead of breaking", () => {
    const bad = (slug: string, typed: Record<string, string>) => { const t = topicOf(slug)!, r = readGiven(t, { ...written(t), ...typed }); return "problem" in r ? r.problem : null; };
    expect(bad("arrays", { list: "" })).toMatch(/whole numbers/); expect(bad("arrays", { list: "1, x" })).toMatch(/whole numbers/); expect(bad("arrays", { list: "1 2 3 4 5 6 7 8 9" })).toMatch(/2 to 8/); expect(bad("arrays", { list: "-4 1" })).toMatch(/whole numbers/);
    expect(bad("stacks", { text: "(a)" })).toMatch(/only brackets/); expect(bad("greedy", { target: "55" })).toMatch(/tens/); expect(bad("queues", { target: "0" })).toMatch(/1 to 5/); expect(bad("tries", { text: "cat" })).toMatch(/beginning/); expect(bad("dijkstra", { place: "Z" })).toMatch(/map/);
  });
});
