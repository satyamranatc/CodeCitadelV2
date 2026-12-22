import { expect, test } from "vitest";
import { BIOS, bioOf, SAYS } from "@/lib/aethria-fun";
import { inCrisis, isHinglish, isTender, LESSONS, onSite, readFeed, tidy } from "@/lib/aethria";

test("words that mean someone may hurt themselves are noticed, and everyday ones aren't", () => {
  for (const t of ["I want to die", "i dont want to live anymore", "I don’t want to live", "thinking about suicide", "mar jana chahta hoon", "mai mar jaunga", "jeena nahi chahti", "khudkushi kar lunga", "मरना चाहता हूँ"]) expect(inCrisis(t), t).toBe(true);
  for (const t of ["the process was killed", "my laptop died", "kill the server with ctrl c", "I ended my loop", "margin and padding", "marks kitne aaye", "self join in SQL"]) expect(inCrisis(t), t).toBe(false);
});
test("nobody is teased about something that hurts", () => {
  for (const t of ["I failed again", "feeling alone today", "aaj bahut udaas hoon", "papa is in hospital", "I want to die"]) expect(isTender(t), t).toBe(true);
  expect(isTender("gm everyone")).toBe(false);
});
test("Hinglish is told apart from English", () => {
  expect(isHinglish("yaar ye loop samajh nahi aa raha hai")).toBe(true); expect(isHinglish("यह क्या है")).toBe(true);
  expect(isHinglish("How do I join two tables?")).toBe(false); expect(isHinglish("My friend Kal wrote this")).toBe(false);
});
test("links, marks and labels the AI adds are taken out, and long answers end at a sentence", () => {
  expect(tidy("Aethria: **Hi** there, see [this](https://bad.example) or https://bad.example/x now", 200)).toBe("Hi there, see this or now");
  expect(tidy(`${"One two three. ".repeat(20)}`, 100)).toMatch(/three\.$/);
  expect(tidy("a ".repeat(200), 50).length).toBeLessThanOrEqual(51);
});
test("a feed only gives stories that link to its own site", () => {
  const item = (link: string, about = "An explanation that is long enough to be worth retelling to students, with something in it to learn from.") => `<item><title><![CDATA[ How &amp; why ]]></title><description><![CDATA[<p>${about}</p>]]></description><link>${link}</link></item>`;
  expect(readFeed(`<rss>${item("https://www.web.dev/a?utm=1")}${item("https://evil.example/web.dev")}${item("javascript:alert(1)")}${item("https://web.dev/b", "Short.")}</rss>`, "web.dev", "web.dev").map((s) => [s.title, s.url])).toEqual([["How & why", "https://www.web.dev/a"]]);
  expect(readFeed(`<feed><entry><title>T</title><link rel="alternate" href="https://realpython.com/x/"/><summary>${"word ".repeat(30)}</summary></entry></feed>`, "realpython.com", "Real Python")).toHaveLength(1);
  expect(onSite("http://web.dev/x", "web.dev")).toBe(""); expect(onSite("https://notweb.dev/x", "web.dev")).toBe("");
});
test("every lesson has its own link", () => { expect(new Set(LESSONS.map((l) => l.url)).size).toBe(LESSONS.length); for (const l of LESSONS) expect(l.url).toMatch(/^https:\/\//); });
test("the bio changes every day, always says it is an AI, and fits", () => {
  expect(bioOf("2026-12-23")).toBe(bioOf("2026-12-23")); expect(bioOf("2026-12-23")).not.toBe(bioOf("2026-12-24"));
  expect(new Set(BIOS).size).toBe(BIOS.length); expect(new Set(SAYS).size).toBe(SAYS.length);
  for (let d = 1; d <= BIOS.length; d++) { const bio = bioOf(`2027-01-${String(d).padStart(2, "0")}`); expect(bio).toMatch(/I'm an AI/); expect(bio.length).toBeLessThanOrEqual(200); }
});
