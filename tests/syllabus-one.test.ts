import { expect, test } from "vitest";
import { PLANS } from "@/lib/plans";
import { linksFor } from "@/lib/syllabus";
import { SUBJECTS } from "@/lib/notes";
const hrefs = (...a: Parameters<typeof linksFor>) => linksFor(...a).map((l) => l.href);
test("a part of a syllabus leads to the notes, practice and test of the same thing", () => {
  expect(hrefs("Python", "Control Flow & Loops", ["if", "for loops"])).toEqual(["/notes/python/control-flow-and-loops", "/problems?stage=1", "/exams?tab=self&subject=Python"]);
  expect(hrefs("JavaScript", "CSS: Boxes and space", ["Padding"])).toEqual(["/notes/css", "/design", "/exams?tab=self&subject=CSS"]);
  expect(hrefs("Java", "Classes and objects", ["Constructors"]).slice(0, 2)).toEqual(["/notes/java/classes-and-objects", "/problems"]); // Not Java Advanced, which is another subject.
  expect(hrefs("Java", "Getting started", ["Variables"])[0]).toBe("/notes/java/what-java-is"); expect(hrefs("Java", "Handling problems and storing data", ["Making your own errors"])[0]).toBe("/notes/java/errors-and-debugging");
  expect(hrefs("Java", "Using Java for real work", ["Connecting Java to a database"])[0]).toBe("/notes/java"); // The subject's name alone is no match.
  expect(linksFor("", "Anything", [])).toEqual([]);
});
test("every link of every ready plan opens something that is written", () => {
  const written = new Set(SUBJECTS.flatMap((s) => [`/notes/${s.slug}`, ...s.chapters.filter((c) => c.body).map((c) => `/notes/${s.slug}/${c.slug}`)]));
  for (const p of PLANS) for (const [part, d] of Map.groupBy(p.days, (x) => x.part)) { const l = hrefs(p.subject, part, d.map((x) => x.title)); expect(new Set(l).size).toBe(l.length); for (const h of l.filter((x) => x.startsWith("/notes/"))) expect(written.has(h), h).toBe(true); }
});
