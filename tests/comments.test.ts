import { describe, expect, it } from "vitest";
import { joinComments, reactWith, summary, tally, threads } from "@/lib/comments";

describe("reactions on a comment", () => {
  it("counts them, knows mine, and passes over what isn't on the list", () => {
    expect(tally({ a: "like", b: "haha", c: "like", d: "gone", e: "toString" }, "b")).toEqual({ counts: { like: 2, haha: 1 }, mine: "haha" });
    expect(tally(undefined, "a")).toEqual({ counts: {}, mine: null }); expect(tally({ a: "gone" }, "a").mine).toBeNull();
  });
  it("gives everyone one at most, and takes it back", () => {
    const one = reactWith({ counts: { like: 1 }, mine: null }, "haha"); expect(one).toEqual({ counts: { like: 1, haha: 1 }, mine: "haha" });
    const two = reactWith(one, "like"); expect(two).toEqual({ counts: { like: 2 }, mine: "like" }); expect(reactWith(two, null)).toEqual({ counts: { like: 1 }, mine: null });
  });
  it("shows the most chosen first", () => { expect(summary({ love: 1, haha: 3, like: 1 })).toEqual({ list: ["haha", "like", "love"], total: 5 }); expect(summary({})).toEqual({ list: [], total: 0 }); });
  it("supports CodeCitadel custom logo reactions alongside classic ones", () => {
    expect(tally({ a: "citadel", b: "aethria", c: "rocket", d: "citadel" }, "a")).toEqual({ counts: { citadel: 2, aethria: 1, rocket: 1 }, mine: "citadel" });
  });
});
describe("comments that come in later", () => {
  const ids = (l: { id: string }[]) => l.map((r) => r.id).join("");
  it("earlier ones go in front, and nothing stands twice", () => {
    expect(ids(joinComments([{ id: "a" }, { id: "b" }, { id: "e", under: "a" }], [{ id: "c" }, { id: "d", under: "c" }]))).toBe("abcde");
    expect(ids(joinComments([], [{ id: "a" }]))).toBe("a"); expect(ids(joinComments([{ id: "a" }], []))).toBe("a");
  });
  it("fresh ones replace what the page had from there on, so a deleted one goes", () => {
    const old = [{ id: "a" }, { id: "b", under: "a" }, { id: "c" }, { id: "d", under: "c" }, { id: "e" }, { id: "f", under: "a" }];
    expect(ids(joinComments(old, [{ id: "c" }, { id: "e" }, { id: "g" }]))).toBe("abcefg");
  });
});
describe("answers under a comment", () => {
  it("stand below it in order, and one whose comment is hidden stands on its own", () => {
    const all = [{ id: "1" }, { id: "2" }, { id: "3", under: "1" }, { id: "4", under: "hidden" }, { id: "5" }, { id: "6", under: "1" }];
    expect(threads(all).map((t) => [t.top.id, ...t.answers.map((a) => a.id)])).toEqual([["1", "3", "6"], ["2"], ["4"], ["5"]]);
  });
});
