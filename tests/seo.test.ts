import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { COURSES, courseFor, partsOf } from "@/lib/courses";
import { GROUPS, notesFor, SUBJECTS } from "@/lib/notes";
import { anchor, PRACTICE, practiceFor, problemsIn } from "@/lib/practice";

const unique = (list: string[]) => expect(new Set(list).size).toBe(list.length);
describe("public pages", () => {
  const pages = [...COURSES, ...PRACTICE];
  it("have their own title and a description Google shows in full", () => {
    unique(pages.map((p) => p.title)); unique(pages.map((p) => p.description)); unique(pages.map((p) => p.h1));
    for (const p of pages) { expect(p.title.length, p.title).toBeLessThanOrEqual(56); expect(p.description.length, p.slug).toBeGreaterThan(90); expect(p.description.length, p.slug).toBeLessThanOrEqual(165); }
  });
  it("only link to pages that exist", () => {
    for (const c of COURSES) { c.next.forEach((s) => expect(courseFor(s), s).toBeDefined()); if (c.practice) expect(practiceFor(c.practice)).toBeDefined(); if (c.notes) expect(notesFor(c.notes)).toBeDefined(); expect(partsOf(c)[0]!.lessons.length).toBeGreaterThan(0); }
    for (const p of PRACTICE) { p.next.forEach((s) => expect(practiceFor(s), s).toBeDefined()); if (p.course) expect(courseFor(p.course)).toBeDefined(); unique(problemsIn(p).map((x) => anchor(x.title))); }
    expect(GROUPS.flatMap(([, s]) => s).sort()).toEqual(SUBJECTS.map((s) => s.slug).sort());
    for (const s of SUBJECTS) unique(s.chapters.map((c) => c.slug));
  });
  it("list each address once in the sitemap, and nothing private or unwritten", () => {
    const urls = sitemap().map((u) => new URL(u.url).pathname);
    unique(urls);
    expect(urls.filter((u) => /^\/(dashboard|classes|exams|admin|login|api|labs)/.test(u))).toEqual([]);
    for (const s of SUBJECTS) for (const c of s.chapters) expect(urls.includes(`/notes/${s.slug}/${c.slug}`)).toBe(Boolean(c.body));
  });
});
