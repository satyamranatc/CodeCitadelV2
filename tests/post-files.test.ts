import { expect, test } from "vitest";
import { BLANK, TEMPLATES, templateText } from "@/lib/announcement";
import { extOf, filesInWords, isDoc, isPdf, isPhoto, linksIn, onlyLink, plainName, resourcesInWords } from "@/lib/post-files";
import { SITE_URL } from "@/lib/site";

test("an announcement with only files still says what it is", () => {
  const photo = { kind: "photo" as const, name: "a.jpg" }, pdf = { kind: "pdf" as const, name: "Loops.pdf" };
  expect(filesInWords([photo])).toBe("Shared a photo"); expect(filesInWords([photo, photo, pdf])).toBe("Shared 2 photos and Loops.pdf"); expect(filesInWords([pdf, pdf])).toBe("Shared 2 PDFs");
});
test("links lose the full stop after them, come once, and our own pages get no card", () => {
  const url = "https://www.youtube.com/watch?v=M7lc1UVf-VE", got = linksIn(`Watch ${url}. Again: ${url} and ${SITE_URL}/notes, then https://docs.python.org/3/!`);
  expect(got.map((l) => [l.site, l.video])).toEqual([["youtube.com", "M7lc1UVf-VE"], ["docs.python.org", null]]);
});
test("only a single web address counts as a dropped link", () => {
  expect(onlyLink(" https://a.in/x ")).toBe("https://a.in/x"); expect(onlyLink("see https://a.in")).toBe(""); expect(onlyLink("javascript:alert(1)")).toBe("");
});
test("files are sorted by type, or by name when the browser gives none", () => {
  expect(isPdf({ name: "A.PDF", type: "" })).toBe(true); expect(isPhoto({ name: "a.heic", type: "" })).toBe(true); expect(isPhoto({ name: "a.exe", type: "" }) || isPdf({ name: "a.exe", type: "" })).toBe(false);
});
test("a resource starts with a readable name, and one without words says what was shared", () => {
  expect(plainName("Loops_chapter-3.pdf")).toBe("Loops chapter 3"); expect(plainName(".py")).toBe(".py"); expect(extOf("a.PPTX")).toBe("PPTX"); expect(isDoc({ name: "a.docx" })).toBe(true); expect(isDoc({ name: "a.html" })).toBe(false);
  expect(resourcesInWords(["A"])).toBe("Shared A"); expect(resourcesInWords(["A", "B"])).toBe("Shared A and B"); expect(resourcesInWords(["A", "B", "C", "D"])).toBe("Shared A, B and 2 more");
});
test("ready words use the usual time when the class has one, and ask for it when not", () => {
  const say = (id: string, usual?: string) => templateText(TEMPLATES.find((t) => t.id === id)!, usual);
  expect(say("off")).not.toContain(BLANK); expect(say("reminder", "6 pm")).toBe("Reminder: we have class today at 6 pm."); expect(say("reminder")).toContain(BLANK);
  expect(say("moved", "6 pm")).toBe(`Today's class will start at ${BLANK} instead of 6 pm.`); expect(say("moved")).toBe(`Today's class will start at ${BLANK} instead of the usual time.`); expect(TEMPLATES.filter((t) => t.kind === "off").map((t) => t.id)).toEqual(["off"]);
});
