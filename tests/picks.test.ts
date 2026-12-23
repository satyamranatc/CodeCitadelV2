import { expect, it } from "vitest";
import { cleanLink, guessType, LIMIT, linkProblem, PICK, PICKS, wordsOf } from "@/lib/picks";

it("keeps plain https links and adds what people leave out", () => {
  expect(cleanLink(" https://www.imdb.com/title/tt2084970/ ")).toBe("https://www.imdb.com/title/tt2084970/");
  expect(cleanLink("www.python.org/doc")).toBe("https://www.python.org/doc");
});
it("refuses every link that isn't plain https to a real website", () => {
  for (const bad of ["", "http://example.com", "javascript:alert(1)", "JavaScript:alert(1)", "data:text/html,hi", "file:///etc/passwd", "ftp://a.com/x", "https://localhost/x", "https://127.0.0.1/x", "https://[::1]/", "https://google.com@evil.com/", "https://a.com/b c", "just words", "hello", `https://a.com/${"x".repeat(LIMIT.link)}`]) expect(cleanLink(bad), bad).toBeNull();
});
it("asks for a link only where there is nothing without one", () => {
  expect(PICKS.filter((t) => linkProblem(t, "") === "")).toEqual(["movie", "book"]);
  for (const t of PICKS) { expect(linkProblem(t, "http://example.com")).toContain("https://"); expect(linkProblem(t, "https://example.com/a")).toBe(""); }
});
it("sees what a pasted link is", () => {
  expect(guessType("https://youtu.be/dQw4w9WgXcQ?si=abc")).toBe("video");
  expect(guessType("https://example.com/notes/joins.PDF?dl=1")).toBe("pdf");
  expect(guessType("https://notyoutube.com/watch?v=dQw4w9WgXcQ")).toBeNull();
  expect(guessType("dQw4w9WgXcQ")).toBeNull();
});
it("says everything in words, and always fits in a post", () => {
  expect(wordsOf({ type: "book", title: "Clean Code", link: "", why: "Short chapters." })).toBe("Clean Code\nShort chapters.");
  expect(LIMIT.title + LIMIT.why + LIMIT.link + 2).toBeLessThanOrEqual(1000);
  expect(Object.keys(PICK)).toEqual([...PICKS]);
});
