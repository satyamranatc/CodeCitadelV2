import { expect, test } from "vitest";
import { bunch, IN_A_ROW, newsLine, upTo10, type Card } from "@/lib/news-queue";
import type { ClassNewsItem } from "@/server/class-news";
import type { NewsItem } from "@/server/community";

let made = 0;
const item = (kind: NewsItem["kind"], who: string, post = "", text = ""): NewsItem => ({ id: `n${++made}`, kind, from: { id: who, name: who, role: "student" }, mine: true, post, text });
const lesson: ClassNewsItem = { id: "a1", classId: "c1", className: "Python", from: { name: "Kavita" }, text: "Class at 5" };
/** A line whose cards close when the test says so. */
function screen() {
  const seen: Card[] = []; let gone: (() => void) | null = null, most = 0, up = 0;
  const line = newsLine((c, g) => { seen.push(c); most = Math.max(most, ++up); gone = () => { up--; g(); }; });
  return { line, keys: () => seen.map((c) => c.key), seen, most: () => most, close: () => { const g = gone; gone = null; g?.(); return Boolean(g); } };
}

test("people who did the same thing share one card, with the newest in front", () => {
  const one = bunch([], [item("like", "asha", "p1"), item("like", "ravi", "p1"), item("like", "dev", "p2"), item("like", "asha", "p1")]);
  expect(one.map((b) => [b.key, b.n.from.name, b.people])).toEqual([["like:p1", "asha", ["asha", "ravi"]], ["like:p2", "dev", ["dev"]]]);
  // More of the same join the card that still waits, and it keeps its place.
  expect(bunch(one, [item("like", "meera", "p1")]).map((b) => [b.key, b.people.length])).toEqual([["like:p1", 3], ["like:p2", 1]]);
  expect(bunch([], [item("like", "a", "p"), item("repost", "a", "p"), item("follow", "a"), item("reply", "a", "p"), item("follow", "b")]).map((b) => b.key)).toEqual(["reply:p", "follow:", "repost:p", "like:p"]);
});
test("a hundred at once show one card at a time, five in a row, and the rest stays under Activity", () => {
  const s = screen(); s.line.add(Array.from({ length: 100 }, (_, i) => item("like", `u${i}`, `p${i}`)));
  expect([s.seen.length, s.line.left(), upTo10(s.line.left())]).toEqual([1, 99, "10+"]);
  while (s.close()) { /* each one goes, and the next comes */ }
  expect([s.seen.length, s.most(), s.line.left()]).toEqual([IN_A_ROW, 1, 0]);
  // The next one is a new beginning, not a sixth.
  s.line.add([item("follow", "new")]); expect(s.seen).toHaveLength(IN_A_ROW + 1);
  expect([upTo10(3), upTo10(10), upTo10(11)]).toEqual(["3", "10", "10+"]);
});
test("a hundred likes on one post are one card", () => {
  const s = screen(); s.line.add(Array.from({ length: 100 }, (_, i) => item("like", `u${i}`, "p"))); expect(s.line.left()).toBe(0); while (s.close()) { /* */ } expect(s.seen).toHaveLength(1);
});
test("class news goes first, a battle holds the line, and clearing it shows nothing more", () => {
  const s = screen(); s.line.add([item("like", "a", "p1"), item("reply", "b", "p1")]); s.line.add([], lesson); s.close(); s.close(); expect(s.keys()).toEqual(["reply:p1", "class", "like:p1"]); s.close();
  s.line.hold(true); s.line.add([item("like", "a", "p2")]); expect([s.seen.length, s.line.left()]).toEqual([3, 1]); s.line.hold(false); expect(s.keys().at(-1)).toBe("like:p2"); s.close();
  s.line.add([item("like", "a", "p3"), item("like", "a", "p4")]); s.line.clear(); s.close(); expect(s.keys().slice(4)).toEqual(["like:p3"]);
});
test("a card that says twice that it is gone moves the line once", () => {
  const done: (() => void)[] = [], l = newsLine((_, g) => { done.push(g); }); l.add([item("like", "a", "p1"), item("like", "a", "p2"), item("like", "a", "p3")]); done[0]!(); done[0]!(); expect(done).toHaveLength(2);
});
