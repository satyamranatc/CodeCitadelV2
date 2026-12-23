import { expect, test } from "vitest";
import { filesInWords, isPdf, isPhoto, linksIn, onlyLink } from "@/lib/post-files";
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
