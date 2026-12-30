import { existsSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ART } from "@/components/notes-art";
import { NotesBody } from "@/components/notes-body";
import { totalOf, type Line, type Side } from "@/components/tally-art";
import { FOUNDATIONS, GROUPS, isNonIt, isReady, listOf, LOOKS, NON_IT_READY, notesFor, SUBJECTS } from "@/lib/notes";
import { minutesOf } from "@/lib/reading-time";
import { bodyFor } from "@/lib/notes-body";
import type { Block, Shot } from "@/lib/notes-types";

const flat = (l: Block[]): Block[] => l.flatMap((b) => ("blocks" in b ? [b, ...flat(b.blocks)] : [b]));
const written = SUBJECTS.flatMap((s) => s.chapters.filter((c) => c.body).map((c) => ({ at: `${s.slug}/${c.slug}`, s, c })));
describe("subjects", () => {
  it("are each in one group, with a drawing and at least one chapter", () => {
    expect(GROUPS.flatMap(([, l]) => l).sort()).toEqual(SUBJECTS.map((s) => s.slug).sort());
    for (const s of SUBJECTS) { expect(LOOKS[s.slug], s.slug).toBeDefined(); expect(s.chapters.length).toBeGreaterThan(0); expect(new Set(s.chapters.map((c) => c.slug)).size).toBe(s.chapters.length); }
    for (const f of FOUNDATIONS) expect(notesFor(f)!.chapters.every((c) => c.about && c.covers.length > 2), f).toBe(true);
  });
  it("know how long their written chapters take", () => { for (const s of SUBJECTS) expect(s.minutes ?? 0, s.slug).toBe(s.chapters.filter((c) => c.body).reduce((n, c) => n + minutesOf(bodyFor(s.slug, c.slug)!.blocks), 0)); });
});
describe("the IT and Non-IT tabs", () => {
  it("show Non-IT only when it has something to read, and lead back to the right one", () => {
    expect(NON_IT_READY).toBe(SUBJECTS.some((s) => isNonIt(s) && isReady(s)));
    for (const s of SUBJECTS) expect(listOf(s), s.slug).toBe(isNonIt(s) && NON_IT_READY ? "/notes/non-it" : "/notes");
    expect(notesFor("non-it")).toBeUndefined();
  });
});
describe("written notes", () => {
  it("have their text, and no text is left without a page", () => {
    expect(written.length).toBeGreaterThan(0);
    for (const { at, s, c } of written) expect(bodyFor(s.slug, c.slug), at).not.toBeNull();
    expect(bodyFor("python", "nothing")).toBeNull();
  });
  it.each(written)("$at draws every part", ({ s, c }) => {
    const { blocks } = bodyFor(s.slug, c.slug)!, html = renderToStaticMarkup(createElement(NotesBody, { art: "books", blocks })), all = flat(blocks);
    c.covers.forEach((_, i) => expect(html).toContain(`id="topic-${i + 1}"`));
    for (const b of all) if (b.t === "art") { expect(ART).toContain(b.name); expect(b.caption.length).toBeGreaterThan(10); }
    // Marks of the writing format that were never turned into anything.
    expect(html.replace(/<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<td[^>]*>NaN<\/td>/g, "")).not.toMatch(/```|:::|\*\*|@art|@end|undefined|NaN/);
  });
  it("show a result, an error or an empty answer for every query that was run", () => {
    for (const { at, s, c } of written) for (const b of flat(bodyFor(s.slug, c.slug)!.blocks)) if (b.t === "code" && b.out) for (const g of b.out) { expect(g.head.length, at).toBeGreaterThan(0); for (const r of g.rows) expect(r.length, `${at}: ${b.sql}`).toBe(g.head.length); }
  });
  it("cover every Python chapter, and show what each example that can be run prints", () => {
    const python = notesFor("python")!;
    expect(python.chapters.filter((c) => !c.body)).toEqual([]);
    const ran = python.chapters.flatMap((c) => flat(bodyFor("python", c.slug)!.blocks)).filter((b) => b.t === "code" && (b.print || b.error));
    expect(ran.length).toBeGreaterThan(150);
    // Nothing from the computer the notes were made on.
    expect(JSON.stringify(ran)).not.toMatch(/\/Users\/|\/private\/|object at 0x/);
  });
  it("take a beginner through all of Java, and show what every example really prints", () => {
    const java = notesFor("java")!, code = java.chapters.flatMap((c) => flat(bodyFor("java", c.slug)!.blocks)).filter((b) => b.t === "code"), ran = code.filter((b) => b.print || b.error);
    expect(java.chapters.filter((c) => !c.body)).toEqual([]); expect(java.chapters.length).toBeGreaterThan(17); expect(ran.length).toBeGreaterThan(170);
    expect(JSON.stringify(ran)).not.toMatch(/\/Users\/|\/private\/|\w@[0-9a-f]{6,8}\b/);
    // Each begins with a situation, not with a heading, and has a question that beginners are afraid to ask.
    for (const c of java.chapters) { const all = bodyFor("java", c.slug)!.blocks; expect(all[0]!.t, c.slug).toBe("p"); expect(all.some((b) => b.t === "h3" && /stupid/.test(b.text)), c.slug).toBe(true); expect(all.some((b) => b.t === "note" && b.kind === "remember"), c.slug).toBe(true); }
  });
  it("show what Spark really printed for every PySpark example", () => {
    const code = notesFor("pyspark")!.chapters.flatMap((c) => flat(bodyFor("pyspark", c.slug)!.blocks)).filter((b) => b.t === "code"), ran = code.filter((b) => b.print || b.error);
    expect(ran.length).toBeGreaterThan(50);
    expect(JSON.stringify(ran)).not.toMatch(/\/Users\/|\/private\/|object at 0x/);
  });
  it("show what pandas and Matplotlib really gave for every example, and every chart has its picture and words", () => {
    const code = notesFor("pandas")!.chapters.flatMap((c) => flat(bodyFor("pandas", c.slug)!.blocks)).filter((b) => b.t === "code"), ran = code.filter((b) => b.print || b.error || b.out || b.chart), charts = ran.flatMap((b) => b.chart ?? []);
    expect(ran.length).toBeGreaterThan(110); expect(charts.length).toBeGreaterThan(15);
    expect(JSON.stringify(ran)).not.toMatch(/\/Users\/|\/private\/|object at 0x|Freq:/);
    for (const c of charts) { expect(existsSync(`public${c.src}`), c.src).toBe(true); expect(c.alt.length).toBeGreaterThan(30); }
  });
  it("show the answer of every Excel formula, and every screenshot has its picture, its words and its marks inside it", () => {
    const all = notesFor("excel")!.chapters.flatMap((c) => flat(bodyFor("excel", c.slug)!.blocks)), formulas = all.filter((b) => b.t === "code" && b.lang === "excel");
    const shots = all.flatMap((b) => (b.t === "art" && b.name === "shot" ? [b.data as unknown as Shot] : []));
    expect(formulas.length).toBeGreaterThan(100); expect(shots.length).toBeGreaterThan(50);
    for (const b of formulas) if (b.t === "code") { expect(b.sql.startsWith("="), b.sql).toBe(true); expect(b.print, b.sql).toBeTruthy(); expect(b.at, b.sql).toBeTruthy(); }
    for (const s of shots) { expect(existsSync(`public${s.src}`), s.src).toBe(true); expect(s.alt.length, s.src).toBeGreaterThan(30); for (const [x, y] of s.marks ?? []) for (const n of [x, y]) { expect(n, s.src).toBeGreaterThanOrEqual(0); expect(n, s.src).toBeLessThanOrEqual(100); } }
    for (const file of ["practice.xlsx", "shop-project.xlsx"]) { expect(existsSync(`public/notes/excel/${file}`), file).toBe(true); expect(JSON.stringify(all), file).toContain(`/notes/excel/${file}`); }
  });
  it("balance every Tally entry, statement and trial balance, and promise no screenshot", () => {
    const arts = notesFor("tally")!.chapters.flatMap((c) => flat(bodyFor("tally", c.slug)!.blocks).flatMap((b) => (b.t === "art" ? [{ at: `${c.slug}: ${b.caption}`, name: b.name, data: b.data }] : [])));
    const entries = arts.filter((a) => a.name === "entry"), sides = arts.filter((a) => a.name === "sides"), sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
    expect(entries.length).toBeGreaterThan(20); expect(sides.length).toBeGreaterThan(9);
    for (const a of entries) { const { rows } = a.data as unknown as { rows: Line[] }; expect(sum(rows.map((r) => r[1])), a.at).toBe(sum(rows.map((r) => r[2]))); expect(rows.every((r) => !r[1] !== !r[2]), a.at).toBe(true); }
    for (const a of sides) { const { left, right } = a.data as unknown as { left: Side; right: Side }; expect(totalOf(left), a.at).toBe(totalOf(right)); }
    expect(arts.some((a) => a.name === "shot")).toBe(false);
  });
  it("keep the SQL subject in its own order", () => expect(notesFor("sql")!.chapters[0]!.slug).toBe("relational-dbms-basics"));
});
