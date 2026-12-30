import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { GET } from "@/app/(public)/notes/[subject]/topics.json/route";
import { NotesBody } from "@/components/notes-body";
import { findTopics, topicsOf, type TopicIndex } from "@/lib/find-topics";
import { exampleOf, SUBJECTS } from "@/lib/notes";
import { bodyFor } from "@/lib/notes-body";

const indexOf = async (subject: string) => (await (await GET(new Request("http://x"), { params: Promise.resolve({ subject }) })).json()) as TopicIndex;
const written = SUBJECTS.filter((s) => s.chapters.some((c) => c.body)), all = new Map(await Promise.all(SUBJECTS.map(async (s) => [s.slug, await indexOf(s.slug)] as const)));
const find = (subject: string, q: string) => findTopics(all.get(subject)!, subject, q);

describe("the search inside a subject", () => {
  it("leads to headings that are really on the page", () => {
    for (const s of written) { const c = s.chapters.find((x) => x.body && topicsOf(bodyFor(s.slug, x.slug)!.blocks).some(([at]) => at.includes("-"))) ?? s.chapters.find((x) => x.body)!, { blocks } = bodyFor(s.slug, c.slug)!, html = renderToStaticMarkup(createElement(NotesBody, { blocks, art: "table" })); for (const [at] of topicsOf(blocks)) expect(html.split(`id="topic-${at}"`).length, `${s.slug}/${c.slug} ${at}`).toBe(2); }
  });
  it("numbers the main headings the way the side list does", () => { for (const s of written) for (const c of s.chapters.filter((x) => x.body)) expect(all.get(s.slug)!.chapters.find((x) => x.slug === c.slug)!.topics.filter(([at]) => !at.includes("-")).map(([at]) => at), c.slug).toEqual(c.covers.map((_, i) => `${i + 1}`)); });
  it("finds every heading by its own name", () => { for (const s of SUBJECTS) for (const c of all.get(s.slug)!.chapters) for (const [at, name] of c.topics) expect(findTopics(all.get(s.slug)!, s.slug, name, 60).some((f) => f.href === `/notes/${s.slug}/${c.slug}#topic-${at}`), `${s.slug}: ${name}`).toBe(true); }, 30_000); // thousands of headings
  it("finds its own example in each written subject", () => { for (const s of written) { expect(exampleOf(s), s.slug).toBeDefined(); expect(find(s.slug, exampleOf(s)!).length, `${s.slug}: ${exampleOf(s)}`).toBeGreaterThan(0); } });
  const small: TopicIndex = { chapters: [{ slug: "one", title: "Joining tables", topics: [["1", "What a join is", ["ON"]], ["2", "Which join when", ["LEFT JOIN", "INNER JOIN"]], ["2-1", "A common mistake", []]] }, { slug: "two", title: "Groups", soon: true, topics: [["1", "GROUP BY in one minute", []]] }] };
  const names = (q: string) => findTopics(small, "sql", q).map((f) => f.name);
  it("puts the best first, and says which term it found", () => { expect(names("join")[0]).toBe("Joining tables"); expect(findTopics(small, "sql", "left join")[0]).toMatchObject({ name: "Which join when", term: "LEFT JOIN", href: "/notes/sql/one#topic-2", no: 1 }); expect(names("join mistake")).toEqual(["A common mistake"]); });
  it("forgives a small slip, a missing space and capitals", () => { expect(names("jion")).toContain("What a join is"); expect(names("groupby")).toEqual(["GROUP BY in one minute"]); expect(names("GROUP by")).toEqual(["GROUP BY in one minute"]); expect(names("zebra")).toEqual([]); expect(names("j")).toEqual([]); });
  it("finds a story-like heading by the word a student knows", () => { expect(find("python", "encapsulation")[0]).toMatchObject({ name: "Hiding the inside", term: "encapsulation" }); expect(find("python", "file handling").every((f) => /file|handl/i.test(`${f.name} ${f.term}`))).toBe(true); expect(find("sql", "normalisation").length).toBeGreaterThan(0); expect(find("python", "how do I use a lambda")[0]!.term).toBe("lambda"); });
  it("knows both spellings, and looks past the little words", () => { expect(find("css", "center a div")).toEqual(find("css", "centre div")); expect(find("css", "how do I center a div").map((f) => f.href)).toEqual(find("css", "center div").map((f) => f.href)); expect(find("css", "center a div")[0]!.name).not.toMatch(/dividing/); expect(find("python", "what is a class").some((f) => f.name === "Why classes exist")).toBe(true); expect(find("css", "color").length).toBe(find("css", "colour").length); });
  it("stays small enough for a phone, and quick", () => { for (const [slug, i] of all) expect(JSON.stringify(i).length, slug).toBeLessThan(80_000); const began = performance.now(); for (let n = 0; n < 50; n++) find("css", "colour of the box"); expect((performance.now() - began) / 50).toBeLessThan(25); });
});
