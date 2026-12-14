import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { compare, honest, pointsOf, worthOf, type Box, type Snap, type Words } from "@/lib/design/compare";
import { checkMust, pageOf } from "@/lib/design/measure";
import { GROUPS, starterOf, TASKS, wordsOf } from "@/lib/design/tasks";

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
  expect(new Set(TASKS.map((t) => t.id)).size).toBe(TASKS.length); expect(TASKS.length).toBeGreaterThanOrEqual(30);
  for (const t of TASKS) {
    const at = `${t.id}`;
    expect(t.id, at).toMatch(/^[a-z-]+$/); expect(t.must.length, at).toBeGreaterThan(0); expect(wordsOf(`>${t.html}<`).length + (t.html.match(/<img/g)?.length ?? 0), at).toBeGreaterThan(1);
    expect(checkMust(t.must.filter((m) => m.css), null, t.css).filter((m) => !m.ok), at).toEqual([]);
    if (t.phone) expect(/@media|auto-fit|max-width/.test(t.css), at).toBe(true);
    for (const [, f] of t.html.matchAll(/src="([^"]+)"/g)) expect(existsSync(`public${f}`), `${at} ${f}`).toBe(true);
    if (t.group !== "components") expect(starterOf(t).html, at).toMatch(/^<!--[\s\S]*-->\s*$/);
  }
  expect(checkMust([{ say: "x", css: "display:\\s*flex" }], null, "/* display: flex */")[0]!.ok).toBe(false);
});
