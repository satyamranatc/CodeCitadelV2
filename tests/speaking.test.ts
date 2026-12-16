import { describe, expect, it } from "vitest";
import { closeness, COURSES, find, isOpen, keyOf, mark, nextUp, onlySpeech, onwards, percentOf, placeOf, type Course } from "@/lib/speaking";
import { SUBJECTS } from "@/lib/speaking/subjects";

const all = (k: Course) => COURSES[k].levels.flatMap((l) => l.chapters);
describe("the speaking courses", () => {
  it("every chapter has goals, questions and its own address, and every level ends on a last talk", () => {
    for (const k of ["english", "explain"] as const) {
      expect(new Set(all(k).map((c) => c.id)).size).toBe(all(k).length);
      for (const l of COURSES[k].levels) { expect(l.chapters.at(-1)!.final).toBe(true); expect(l.chapters.slice(0, -1).some((c) => c.final)).toBe(false); }
      for (const c of all(k)) { expect(c.goals.length).toBeGreaterThan(2); expect(c.id).toMatch(/^[a-z\d-]+$/); for (const g of c.goals) expect(g.asks.length).toBeGreaterThan(1); }
    }
  });
  it("fills every question from every subject, with nothing left over", () => {
    for (const s of Object.keys(SUBJECTS)) for (const c of all("explain")) { let p = placeOf(c, null, s); for (let i = 0; i < 12; i++) { expect(p.ask).not.toMatch(/[{}]|undefined/); expect(p.ask[0]).toBe(p.ask[0]!.toUpperCase()); p = onwards(c, p); } }
  });
  it("opens chapters in order, and a level's last talk at any time", () => {
    const none = new Set<string>(), k = "english" as const, [a, b] = COURSES[k].levels[0]!.chapters;
    expect([isOpen(k, a!.id, none), isOpen(k, b!.id, none), isOpen(k, "final-1", none), isOpen(k, "now", none), isOpen(k, "nothing", none)]).toEqual([true, false, true, false, false]);
    expect(isOpen(k, b!.id, new Set([keyOf(k, a!.id)]))).toBe(true);
    const skip = new Set([keyOf(k, "final-1")]); expect(isOpen(k, "now", skip)).toBe(true); expect(isOpen(k, "daily", skip)).toBe(true); expect(nextUp(k, skip)).toMatchObject({ level: 1, chapter: { id: "now" } });
    expect(nextUp(k, new Set(COURSES[k].levels.map((l) => keyOf(k, l.chapters.at(-1)!.id))))).toBeNull(); expect(find("explain", "hello")).toBeNull();
  });
  it("is satisfied only after every goal was right twice, ending on a clean answer", () => {
    const c = find("english", "hello")!.chapter; let p = placeOf(c, null);
    let r = mark(c, p, [1, 1, 1], true); expect(r).toEqual({ hits: [1, 1, 1], done: false }); p = onwards(c, { ...p, hits: r.hits });
    r = mark(c, p, [1, 1, 1], true); expect(r.done).toBe(false); p = onwards(c, { ...p, hits: r.hits }); expect(percentOf(p.hits)).toBe(100);
    expect(mark(c, p, [0, 0, 0], false).done).toBe(false); expect(mark(c, p, [0, 0, 0], true).done).toBe(true); expect(mark(c, p, [-1, 0, 0], false).hits).toEqual([1, 2, 2]); expect(mark(c, p, [], true).hits).toEqual([2, 2, 2]);
  });
  it("asks next about the goal that needs it most", () => { const c = find("english", "have")!.chapter, p = placeOf(c, null); expect(onwards(c, { ...p, hits: [2, 2, 0] }).goal).toBe(2); expect(placeOf(c, p)).toBe(p); expect(placeOf(c, { ...p, hits: [1] }).hits).toEqual([0, 0, 0]); });
});
describe("what a microphone can hear", () => {
  const f = (wrong: string, nicer: string) => ({ wrong, nicer });
  it("never faults punctuation, capitals or spelling", () => {
    expect(onlySpeech(f("You missed a comma after yes.", "Yes, I am."), "yes i am").wrong).toBe(""); expect(onlySpeech(f("Sentence capital letter se shuru karein.", "I like tea."), "i like coffee").wrong).toBe("");
    expect(onlySpeech(f("Comma is missing. Say went, not go.", "Yesterday I went home."), "yesterday i go home")).toEqual(f("Say went, not go.", "Yesterday I went home."));
    expect(onlySpeech(f("Better phrasing", "I'm from Indore!"), "i'm from indore").wrong).toBe(""); expect(onlySpeech(f("Use has.", "She has a bike."), "she have a bike").wrong).toBe("Use has.");
  });
  it("knows a repeated sentence without the AI", () => {
    expect(closeness("yesterday i went to the market", "Yesterday, I went to the market.")).toBe(1); expect(closeness("i'm from indore", "I am from Indore.")).toBe(1); expect(closeness("i don't have a car", "I do not have a car")).toBe(1);
    expect(closeness("yesterday i go to market", "Yesterday I went to the market.")).toBeLessThan(0.8); expect(closeness("what is your name", "She has a bike.")).toBeLessThan(0.3); expect(closeness("", "Hello")).toBe(0);
  });
});
