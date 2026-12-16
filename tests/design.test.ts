import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { compare, honest, pointsOf, sharesOf, worthOf, type Box, type Snap, type Words } from "@/lib/design/compare";
import { slipsOf } from "@/lib/design/css-help";
import { STEPS } from "@/lib/design/basics";
import { checkMust, pageOf } from "@/lib/design/measure";
import { GROUPS, onlyCss, starterOf, TASKS, wordsOf } from "@/lib/design/tasks";

const word = (text: string, x: number, y: number, o: Partial<Words> = {}): Words => ({ text, x, y, w: text.length * 8, h: 20, color: [15, 23, 42], size: 16, weight: 400, under: false, ...o });
const box = (x: number, y: number, w: number, h: number, o: Partial<Box> = {}): Box => ({ x, y, w, h, tag: "div", holds: "", bg: [79, 70, 229], fade: false, radius: 8, line: null, shadow: false, src: "", ...o });
const want: Snap = { w: 500, h: 300, words: [word("Title", 20, 20, { size: 32, weight: 700 }), word("Save", 40, 90, { color: [255, 255, 255] }), word("Cancel", 160, 90)], boxes: [box(20, 80, 100, 40, { holds: "save" })] };
const copy = (): Snap => structuredClone(want), must = [{ say: "Uses flexbox", ok: true }], score = (got: Snap, m = must) => compare("components", [{ want, got }], m);

test("a perfect copy gets 10 and an empty page gets 0", () => {
  expect(score(copy())).toMatchObject({ points: 10, issues: [] });
  expect(score({ w: 500, h: 300, words: [], boxes: [] }).points).toBe(0);
  for (const g of Object.keys(GROUPS) as (keyof typeof GROUPS)[]) expect(Object.values(worthOf(g)).reduce((a, b) => a + b)).toBe(10);
});
test("each mistake costs something, is named, and shows where to look", () => {
  const red = copy(); red.boxes[0]!.bg = [220, 38, 38];
  expect(score(red).points).toBeLessThan(10); expect(score(red).issues[0]).toMatchObject({ part: "colour", text: "The box around “save” should be #4f46e5, and yours is #dc2626", at: { x: 20 }, mine: { x: 20 } });
  const small = copy(); small.words[0]!.size = 24; expect(score(small).issues[0]!.text).toContain("should be 32px tall letters, and yours are 24px");
  const gone = copy(); gone.words.pop(); expect(score(gone).issues[0]!.text).toBe("“Cancel” is missing"); expect(score(gone).points).toBeLessThan(9);
  expect(score(copy(), [{ say: "Uses flexbox", ok: false }])).toMatchObject({ points: 8, issues: [{ text: "Still to do: uses flexbox" }] });
});
test("one margin at the top isn't punished as if everything were wrong", () => {
  const low = copy(); for (const x of [...low.words, ...low.boxes]) x.y += 30;
  const messy = copy(); messy.words[0]!.y += 30; messy.words[1]!.y -= 40; messy.words[2]!.x += 45; messy.boxes[0]!.y += 60;
  expect(score(low).points).toBeGreaterThan(8.5); expect(score(messy).points).toBeLessThan(score(low).points);
  const tiny = copy(); for (const x of tiny.words) x.x += 3; expect(score(tiny).points).toBe(10); // browsers round differently
});
test("filling the page with extra things doesn't help", () => {
  const full = copy(); for (let i = 0; i < 12; i++) full.words.push(word(`Extra ${i}`, 10, i * 20));
  expect(score(full).points).toBeLessThan(9.5); expect(score(full).issues.some((i) => i.text.includes("aren’t on the design"))).toBe(true);
});
test("the phone counts as much as the wide screen", () => {
  const bad = { w: 375, h: 300, words: [], boxes: [] }, r = compare("sections", [{ want, got: copy() }, { want, got: bad, phone: true }], must);
  expect(r.points).toBe(6); expect(r.issues[0]!.phone).toBe(true);
});
test("the server never gives more than a part is worth", () => {
  const p = honest("components", [{ part: "place", got: 99 }, { part: "tags", got: -4 }]); expect(pointsOf(p)).toBe(3.5); expect(p).toHaveLength(5);
});
test("a student's page can't run anything", () => {
  const page = pageOf(`<h1>Hi</h1><script>alert(1)</script><meta http-equiv="refresh" content="0;url=x">`, "h1{color:red}</style><script>alert(2)</script>");
  expect(page).not.toContain("alert(1)"); expect(page).not.toContain("refresh"); expect(page.match(/<\/style>/g)).toHaveLength(2); expect(page).toContain("default-src 'none'");
});
test("every design is complete", () => {
  expect(new Set(TASKS.map((t) => t.id)).size).toBe(TASKS.length); expect(TASKS.length).toBeGreaterThanOrEqual(50);
  for (const t of TASKS) {
    const at = `${t.id}`;
    expect(t.id, at).toMatch(/^[a-z-]+$/); expect(t.must.length, at).toBeGreaterThan(0); expect(wordsOf(`>${t.html}<`).length + (t.html.match(/<img/g)?.length ?? 0), at).toBeGreaterThan(0);
    expect(checkMust(t.must.filter((m) => m.css), null, t.css).filter((m) => !m.ok), at).toEqual([]);
    if (t.phone) expect(/@media|auto-fit|max-width/.test(t.css), at).toBe(true);
    for (const [, f] of t.html.matchAll(/src="([^"]+)"/g)) expect(existsSync(`public${f}`), `${at} ${f}`).toBe(true);
    if (!onlyCss(t)) expect(starterOf(t).html, at).toMatch(/^<!--[\s\S]*-->\s*$/);
  }
  expect(checkMust([{ say: "x", css: "display:\\s*flex" }], null, "/* display: flex */")[0]!.ok).toBe(false);
});

test("what was given earns nothing, and what the student changed earns everything", () => {
  const start = copy(); for (const x of [...start.words, ...start.boxes]) { x.x += 200; x.y += 60; } start.boxes[0]!.bg = null;
  const views = (got: Snap) => [{ want, got }], none = [{ say: "Uses flexbox", ok: false }], given = sharesOf(views(start), none);
  const before = compare("css", views(start), none, given).points;
  expect(before).toBeLessThan(5); expect(before).toBeLessThan(compare("css", views(start), none).points); expect(compare("css", views(copy()), must, given).points).toBe(10);
});
test("every CSS level has designs, and each shows a slip-free answer", () => {
  const basics = TASKS.filter((t) => t.group === "css"); expect(basics).toHaveLength(24);
  STEPS.forEach((_, i) => expect(basics.filter((t) => t.step === i + 1)).toHaveLength(4));
  for (const t of TASKS) expect(slipsOf(t.css, () => true), t.id).toEqual([]);
});
test("a slip in the CSS is found on its own line, with a way out", () => {
  const known = ["color", "font-size", "padding", "background", "display"], fits = (p: string, v: string) => known.includes(p) && (v === "inherit" || (p === "font-size" || p === "padding" ? /^\d+px$/.test(v) : p === "display" ? v === "flex" : /^(red|#[\da-f]{6})$/.test(v)));
  const page = { querySelector: (s: string) => (["h1", ".card"].includes(s) ? ({} as Element) : null) }, say = (css: string) => slipsOf(css, fits, page).map((s) => `${s.line}: ${s.text}`);
  expect(say("h1 {\n  color: red;\n  font-size: 20px\n}\n/* } */ .card { padding: 4px; }")).toEqual([]);
  expect(say("h1 {\n  color: red\n  font-size: 20px;\n}")).toEqual(["2: This line needs a semicolon at the end"]);
  expect(say("h1 {\n  colour: red;\n}")).toEqual(["2: “colour” isn’t a CSS property. Did you mean color?"]);
  expect(say("h1 { fnt-size: 20px; }")[0]).toContain("Did you mean font-size?");
  expect(say("h1 { font-size: 20; }")).toEqual(["1: A size needs a unit: 20px"]);
  expect(say("h1 { padding: 20 px; }")[0]).toContain("space between a number and its unit");
  expect(say("h1 { color: 4338ca; }")[0]).toContain("starts with #");
  expect(say("h1 { color = red; }")[0]).toContain("colon here, not an equals sign");
  expect(say("card { color: red; }")).toEqual(["1: “card” is a class here, so it needs a dot: .card"]);
  expect(say(".crd { color: red; }")).toEqual(["1: Nothing on the page matches .crd"]);
  expect(say("h1 {\n  color: red;\n\n.card { color: red; }")[0]).toBe("1: This { is never closed. Add a } after its last line");
  expect(say("h1 { color: red; }\n}")).toEqual(["2: There is a } here with no { before it"]);
  expect(say("color: red;")[0]).toContain("outside any curly brackets");
  expect(say("@media (max-width: 600px) {\n  h1 { color: red; }\n}")).toEqual([]);
});
