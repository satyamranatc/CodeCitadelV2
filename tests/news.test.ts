import { expect, test } from "vitest";
import { choose, DOMAINS, FEEDS, grounded, noNewNumbers, pickNewsOfTheHour, readNews, sameStory, type Found } from "@/lib/news";
const now = Date.parse("2026-12-22T12:00:00Z"), feed = { domain: "web", url: "", site: "web.dev", name: "web.dev" } as const;
const item = (link: string, title = "How &amp; why a page loads", about = "An explanation that is long enough to be worth retelling to students, with something in it.", date = "Tue, 22 Dec 2026 05:40:00 GMT") => `<item><title><![CDATA[ ${title} ]]></title><description><![CDATA[<p>${about}</p>]]></description><link>${link}</link><pubDate>${date}</pubDate></item>`;
const story = (p: Partial<Found>): Found => ({ domain: "ai", title: "A new open model runs on small phones", about: "x".repeat(200), url: "https://a.example/1", from: "A", official: false, at: now - 3600_000, ...p });

test("a feed only gives fresh stories that link to its own site", () => {
  const xml = `<rss>${item("https://www.web.dev/a?utm=1")}${item("https://evil.example/web.dev")}${item("javascript:alert(1)")}${item("https://web.dev/b", undefined, "Short.")}${item("https://web.dev/c", undefined, undefined, "Tue, 01 Dec 2026 05:40:00 GMT")}${item("https://web.dev/d", "Best laptop deals this week for students")}</rss>`;
  expect(readNews(xml, feed, now).map((s) => [s.title, s.url])).toEqual([["How & why a page loads", "https://www.web.dev/a"]]);
  expect(readNews(`<feed><entry><title>Something new in CSS</title><link rel="alternate" href="https://web.dev/x/"/><published>2026-12-21T00:00:00Z</published><summary>${"word ".repeat(30)}</summary></entry></feed>`, feed, now)).toHaveLength(1);
  expect(readNews(xml, { ...feed, only: /robot/i }, now)).toEqual([]);
});
test("one story from many places becomes one, and the source itself leads", () => {
  expect(sameStory("Apple Patches iPhone Zero-Day Vulnerability Suspected in Attacks", "Apple fixes iPhone zero-day vulnerability used in attacks")).toBe(true);
  expect(sameStory("Google releases a new model", "Google releases a new phone")).toBe(false);
  const picks = choose([story({}), story({ from: "B", url: "https://b.example/1", title: "New open model runs on small phones", official: true }), story({ from: "C", url: "https://c.example/9", title: "Something else about chatbots and schools today" })], [], now, 2);
  expect(picks.map((p) => [p.from, p.also.map((a) => a.from)])).toEqual([["B", ["A"]], ["C", []]]);
});
test("what was told before isn't told again", () => {
  expect(choose([story({})], ["https://a.example/1"], now)).toEqual([]);
  expect(choose([story({ url: "https://z.example/2", from: "Z" })], ["New open model runs on small phones"], now)).toEqual([]);
});
test("a number or a name that the source doesn't have is caught", () => {
  const source = "Apple patched CVE-2026-1234 in iOS 26.2 on Monday. About 1,500 people were affected, said Google.";
  expect(grounded("The bug hit 1500 people, and Apple fixed it in iOS 26.2.", source)).toBe(true);
  expect(grounded("The bug hit 15,000 people.", source)).toBe(false);
  expect(grounded("The bug was found by Microsoft.", source)).toBe(false);
  expect(noNewNumbers("Socho aapke phone mein Raju ka taala. iOS 26.2 aa gaya!", source)).toBe(true);
  expect(noNewNumbers("Fixed in 2 days", source)).toBe(false);
});
test("every domain has at least three places to read, all on https", () => {
  for (const d of DOMAINS) expect(FEEDS.filter((f) => f.domain === d.id).length, d.id).toBeGreaterThanOrEqual(3);
  for (const f of FEEDS) expect(f.url).toMatch(/^https:\/\//);
});
test("news of the hour picks the peak story from the last 2 hours, falling back gracefully when quiet", () => {
  const mk = (id: string, atOffsetMs: number, opts: { official?: boolean; also?: number; foundOffsetMs?: number; why?: string } = {}) => ({
    id,
    official: Boolean(opts.official),
    also: Array.from({ length: opts.also ?? 0 }, (_, i) => ({ from: `S${i}` })),
    why: opts.why ?? "",
    at: new Date(now - atOffsetMs).toISOString(),
    found: new Date(now - (opts.foundOffsetMs ?? atOffsetMs)).toISOString(),
  });
  // Within the last 2 hours, the major multi-source official story beats a slightly newer single-source note
  const picked = pickNewsOfTheHour([
    mk("newer-small", 20 * 60_000),
    mk("peak-2h", 90 * 60_000, { official: true, also: 2, why: "Update today." }),
    mk("older-huge", 5 * 3_600_000, { official: true, also: 5 }),
  ], now);
  expect(picked).toMatchObject({ inWindow: true, item: { id: "peak-2h" } });

  // When nothing arrived in the last 2 hours, it falls back to the strongest recent story and flags inWindow: false
  const fallback = pickNewsOfTheHour([
    mk("old-plain", 4 * 3_600_000),
    mk("old-peak", 6 * 3_600_000, { official: true, also: 3 }),
  ], now);
  expect(fallback).toMatchObject({ inWindow: false, item: { id: "old-peak" } });
  expect(pickNewsOfTheHour([], now)).toBeNull();
});
