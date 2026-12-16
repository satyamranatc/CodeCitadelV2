import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { GraphArt } from "@/components/graph-art";
import { bySection, clock, graphOf, howLong, inOrder, moved, pageOfNotes, percentOf, picturesIn, rowsOfGraph, videoOf } from "@/lib/courses";

describe("YouTube links", () => {
  it("reads every kind of address YouTube gives", () => {
    for (const u of ["https://youtu.be/M7lc1UVf-VE", "https://youtu.be/M7lc1UVf-VE?si=abc&t=12", "https://www.youtube.com/watch?v=M7lc1UVf-VE", "https://m.youtube.com/watch?app=desktop&v=M7lc1UVf-VE&list=PL1", "youtube.com/watch?v=M7lc1UVf-VE", "https://www.youtube.com/live/M7lc1UVf-VE", "https://youtube.com/shorts/M7lc1UVf-VE?feature=share", "https://www.youtube-nocookie.com/embed/M7lc1UVf-VE", " M7lc1UVf-VE "]) expect(videoOf(u), u).toBe("M7lc1UVf-VE");
  });
  it("refuses everything else", () => {
    for (const u of ["", "https://vimeo.com/12345678901", "https://evil.com/watch?v=M7lc1UVf-VE", "https://youtube.com.evil.com/watch?v=M7lc1UVf-VE", "https://www.youtube.com/@ThePrimeStep", "https://www.youtube.com/playlist?list=PLabcdefghijk", "javascript:alert(1)", "https://youtu.be/short"]) expect(videoOf(u), u).toBeNull();
  });
});
describe("lessons", () => {
  const l = (id: string, section: string) => ({ id, section }), list = [l("a", "One"), l("b", "One"), l("c", "Two")], say = (x: { id: string; section: string }[]) => x.map((i) => `${i.id}${i.section[0]}`).join(" ");
  it("stay with their section, and move into the next one at its edge", () => {
    expect(say(inOrder([...list, l("d", "One")]))).toBe("aO bO dO cT"); expect(bySection(list).map((s) => [s.name, s.items.length])).toEqual([["One", 2], ["Two", 1]]);
    expect(say(moved(list, "a", 1))).toBe("bO aO cT"); expect(say(moved(list, "b", 1))).toBe("aO bT cT"); expect(say(moved(list, "c", -1))).toBe("aO bO cO"); expect(say(moved(list, "a", -1))).toBe("aO bO cT");
  });
  it("count only what is still in the course", () => { expect(percentOf(["a", "gone"], list)).toBe(33); expect(percentOf([], [])).toBe(0); expect(percentOf(["a", "b", "c"], list)).toBe(100); });
  it("say their length simply", () => { expect(clock(65)).toBe("1:05"); expect(clock(3725)).toBe("1:02:05"); expect(howLong(20)).toBe("1 min"); expect(howLong(5400)).toBe("1 h 30 min"); expect(howLong(7200)).toBe("2 h"); });
});
describe("notes", () => {
  it("turns each mark into its own kind of block", () => {
    const b = pageOfNotes("## One\n### Small\nTwo lines\nof words.\n- a\n- b\n1. x\n2) y\n| A | B |\n| --- | --- |\n| 1 |\n```bash\ngit init\n```\n```diagram Title\nA -> B: go\n```\n> Careful: do not\n> panic\n> Picture this: chai\n> Just this\n? Why?\n= Because\n![A map](picture:0123456789abcdef01234567)");
    expect(b.map((x) => x.t)).toEqual(["h2", "h3", "p", "ul", "ol", "table", "code", "graph", "note", "note", "ask", "pic"]);
    expect(b[2]).toEqual({ t: "p", text: "Two lines of words." }); expect(b[5]).toEqual({ t: "table", head: ["A", "B"], rows: [["1", ""]] }); expect(b[6]).toMatchObject({ lang: "bash", sql: "git init" }); expect(b[7]).toMatchObject({ nodes: ["A", "B"], links: [[0, 1, "go"]], caption: "Title" });
    expect(b[8]).toEqual({ t: "note", kind: "mistake", blocks: [{ t: "p", text: "Do not panic" }] }); expect(b[9]).toEqual({ t: "note", kind: "class", blocks: [{ t: "p", text: "Chai Just this" }] }); expect(b[10]).toMatchObject({ q: "Why?", blocks: [{ t: "p", text: "Because" }] });
  });
  it("never ends in a loop or a crash, whatever is typed", () => {
    for (const t of ["```", "```python", "|", ">", "= alone", "?", "#", "##", "- ", "![x](http://evil)", "<script>alert(1)</script>", "1.", "```diagram\n->\n```", "|\n|\n|"]) expect(Array.isArray(pageOfNotes(t)), t).toBe(true);
    expect(pageOfNotes("![x](https://evil.com/a.png)")).toEqual([{ t: "p", text: "![x](https://evil.com/a.png)" }].slice(0, pageOfNotes("![x](https://evil.com/a.png)").length));
  });
  it("finds the pictures, so one that isn't used any more can go", () => expect(picturesIn("![a](picture:0123456789ABCDEF01234567) ![b](picture:zz)")).toEqual(["0123456789abcdef01234567"]));
});
describe("diagrams", () => {
  it("reads chains, labels and single boxes", () => {
    expect(graphOf("A -> B -> C: done")).toEqual({ nodes: ["A", "B", "C"], links: [[0, 1, ""], [1, 2, "done"]] }); expect(graphOf("Laptop --> Server\nServer => Laptop: page")).toMatchObject({ links: [[0, 1, ""], [1, 0, "page"]] }); expect(graphOf("nothing here")).toBeNull();
  });
  it("puts boxes under what points to them, and survives circles", () => {
    expect(rowsOfGraph(graphOf("A -> B\nA -> C\nB -> D\nC -> D")!)).toEqual([[0], [1, 2], [3]]); expect(rowsOfGraph(graphOf("Think -> Act\nAct -> Look\nLook -> Think: again")!)).toEqual([[0], [1], [2]]); expect(rowsOfGraph(graphOf("A -> A\nA -> B")!)).toEqual([[0], [1]]);
    for (const r of rowsOfGraph(graphOf(Array.from({ length: 9 }, (_, i) => `Hub -> Box ${i}`).join("\n"))!)) expect(r.length).toBeLessThanOrEqual(3);
  });
  it("draws, and reads itself out", () => { const s = renderToStaticMarkup(createElement(GraphArt, graphOf("A -> B: go\nB -> A")!)); expect(s).toContain('aria-label="A to B, go. B to A"'); expect(s).not.toContain("NaN"); });
});
