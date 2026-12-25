import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { branchPath, firstWords, lined, lookAt, plainWords, planOfMap, showAt, toldBy, unfold, type Lesson, type MapNode } from "@/lib/board";
import { isReady, SUBJECTS } from "@/lib/notes";
import { TOPICS } from "@/lib/dsa";
import { chapterLesson, lessonAbout, lessonAt, runLesson, subjectLesson } from "@/server/lesson";

const MAP: MapNode[] = [{ id: "0", label: "Artificial intelligence" }, ...[1, 2, 3, 4, 5].flatMap((i) => [{ id: `${i}`, label: `Branch number ${i} with words`, to: "0" }, { id: `${i}.0`, label: "A leaf", to: `${i}` }, { id: `${i}.1`, label: "A longer leaf that needs two lines", to: `${i}` }])];
describe("words for the board", () => {
  it("drops the marks and keeps whole sentences", () => { expect(plainWords("Use `print()` and **bold** [here](x)")).toBe("Use print() and bold here"); expect(firstWords("One is here. Two is here. Three is a much longer sentence that doesn't fit any more.", 30)).toBe("One is here. Two is here."); expect(firstWords("Version 3.14 is out. Next.", 200)).toBe("Version 3.14 is out. Next."); });
  it("folds words into the box", () => { for (const l of lined("A very long label for such a small box in the map", 120, 15, 2)) expect(l.length * 15 * 0.55).toBeLessThan(140); });
});
describe("the mind map", () => {
  it.each([true, false])("puts every node somewhere, and none over another (narrow: %s)", (tall) => {
    const p = planOfMap(MAP, tall); expect(p.boxes).toHaveLength(MAP.length); if (tall) expect(p.w).toBeLessThan(440);
    for (const a of p.boxes) { expect(a.x - a.w / 2).toBeGreaterThanOrEqual(-1); expect(a.x + a.w / 2).toBeLessThanOrEqual(p.w + 1); expect(a.y - a.h / 2).toBeGreaterThanOrEqual(-1); expect(a.y + a.h / 2).toBeLessThanOrEqual(p.h + 1); for (const b of p.boxes) if (a !== b) expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2, `${a.id} ${b.id}`).toBe(true); }
    for (const b of p.boxes.filter((x) => x.to)) expect(branchPath(p.boxes.find((x) => x.id === b.to)!, b, tall)).not.toContain("NaN");
  });
  it("keeps the names in code whole", () => { expect(plainWords("We see customer_id 1 and item_id 1, and that is _one_ row")).toBe("We see customer_id 1 and item_id 1, and that is one row"); });
  it("stays large enough to read and to tap on a small phone", () => {
    const many: MapNode[] = [{ id: "0", label: "Python" }, ...Array.from({ length: 9 }, (_, i) => [{ id: `${i + 1}`, label: `Chapter ${i + 1}`, to: "0" }, ...[1, 2, 3].map((k) => ({ id: `${i + 1}.${k}`, label: "A smaller idea", to: `${i + 1}` }))]).flat()], p = planOfMap(many, true), all = new Set(many.map((n) => n.id)), v = lookAt(p, new Map(), "all", all, 342, 250), root = p.boxes[0]!;
    expect(v.k).toBeGreaterThan(0.7); expect((root.y - root.h / 2 - v.y) * v.k + 125).toBeGreaterThan(0); for (const b of p.boxes) { expect((b.x - b.w / 2 - v.x) * v.k + 171, b.id).toBeGreaterThanOrEqual(-1); expect((b.x + b.w / 2 - v.x) * v.k + 171).toBeLessThanOrEqual(343); }
  });
  it("looks closely at what is told, and then at everything", () => { const p = planOfMap(MAP, false), all = new Set(MAP.map((n) => n.id)), near = lookAt(p, new Map(), "2", all, 800, 500), far = lookAt(p, new Map(), "all", all, 800, 500); expect(near.k).toBeGreaterThan(far.k); expect(far.x).toBeCloseTo(p.w / 2, 0); });
  it("grows branch by branch", () => { const l: Lesson = { id: "x", title: "x", from: null, beats: [{ say: "", show: { kind: "map", nodes: MAP } }, { say: "", focus: "2" }, { say: "", focus: "all" }] }; expect([...toldBy(l, 0)]).toEqual(["0"]); expect(toldBy(l, 1)).toEqual(new Set(["0", "2", "2.0", "2.1"])); expect(toldBy(l, 2).size).toBe(MAP.length); });
});
describe("lessons from what we have", () => {
  it("makes one from every chapter that is written, short enough to listen to", () => {
    let pictures = 0, chapters = 0; const none: string[] = [];
    for (const s of SUBJECTS.filter(isReady)) for (const c of s.chapters.filter((x) => x.body)) { const l = chapterLesson(s.slug, c.slug); chapters++; if (!l) { none.push(`${s.slug}/${c.slug}`); continue; } expect(l.beats.length, l.id).toBeGreaterThan(2); expect(l.beats.length, l.id).toBeLessThanOrEqual(16); for (const b of l.beats) { expect(b.say.length, `${l.id}: ${b.say}`).toBeGreaterThan(3); expect(b.say.length, l.id).toBeLessThan(330); expect(b.say, l.id).not.toMatch(/`|\*\*/); } if (l.beats.some((b) => b.show && b.show.kind !== "map")) pictures++; }
    expect(none.length, none.join(", ")).toBeLessThan(chapters * 0.03); expect(pictures / chapters).toBeGreaterThan(0.9);
  });
  it("makes a map of every subject whose chapters open", () => { for (const s of SUBJECTS.filter(isReady)) { const l = subjectLesson(s), map = showAt(l, 0); expect(map?.kind).toBe("map"); if (map?.kind === "map") { const go = map.nodes.flatMap((n) => n.go ?? []); expect(go.length).toBeGreaterThan(0); for (const g of go) expect(lessonAt(g), g).not.toBeNull(); } } });
  it("plays every algorithm, and never for too long", () => { for (const t of TOPICS) { const l = unfold(runLesson(t.slug)!), aloud = l.beats.filter((b) => !b.quick); expect(l.beats.filter((b) => b.step !== undefined).length, t.slug).toBeGreaterThan(1); expect(aloud.length, t.slug).toBeLessThanOrEqual(16); expect(l.beats.every((b) => b.say)).toBe(true); expect(l.check?.options.length).toBeGreaterThan(1); } });
  it.each([["binary search", "run/binary-search"], ["artificial intelligence", "ai"], ["Python", "python"], ["how does a stack work", "run/stacks"], ["sql joins", "sql/"], ["bfs", "run/breadth-first-search"], ["react hooks", "react/"]])("finds %s", (q, id) => { expect(lessonAbout(q)?.id ?? "nothing").toContain(id); });
  it("finds nothing for what we don't have", () => { for (const q of ["", "a", "french revolution", "how to cook dal"]) expect(lessonAbout(q), q).toBeNull(); });
});
