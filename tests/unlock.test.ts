import { expect, test } from "vitest";
import { BANK, CREDIT, dueFrom, freeUntil, likeness, lockAt, lockedName, normalized, offerAt, quality, unlockFrom } from "@/lib/unlock";

const at = (s: string) => new Date(`${s}+05:30`), t = (s: string) => +at(s);
/** Someone who joined long enough ago that the free week is behind them. */
const after = (posts: number[], now: Date) => unlockFrom(posts, now, t("2026-11-01T00:00"));

test("the first seven days are free, and lockAt extends daytime expiry to midnight", () => {
  const joined = t("2027-02-03T15:00");
  expect(unlockFrom([], at("2027-02-10T14:59"), joined).open).toBe(true);
  // Raw expiry at 15:00 extends to midnight in India time
  expect(lockAt(t("2027-02-10T15:00"))).toBe(t("2027-02-11T00:00"));
  expect(unlockFrom([], at("2027-02-11T00:01"), joined)).toMatchObject({ open: false, state: "locked" });
  expect(freeUntil(t("2025-06-01T00:00"))).toBe(t("2026-12-28T00:00"));
});

const HOUR = 3_600_000, first = t("2027-01-11T10:00"), hours = (n: number) => first + n * HOUR;
test("the next post is due 56 hours after one post, and posts add up", () => {
  expect(CREDIT).toBe(56 * HOUR);
  expect(dueFrom([])).toBe(0); expect(dueFrom([], first)).toBe(first); // nothing posted leaves only the time they had
  expect(dueFrom([first])).toBe(hours(56));
  expect(dueFrom([first, hours(0.1)])).toBe(hours(112)); // two close together, on the same day
  expect(dueFrom([first, first, first])).toBe(hours(168));
  expect(dueFrom([hours(0.1), first])).toBe(hours(112)); // in any order
});
test("a post before the due time adds to it, and one after it starts fresh", () => {
  expect(dueFrom([first, hours(55)])).toBe(hours(112));
  expect(dueFrom([first, hours(56)])).toBe(hours(112)); // at the exact edge both ways of counting agree
  expect(dueFrom([first, hours(57)])).toBe(hours(57 + 56)); // the hour in between is not paid back
  expect(dueFrom([first, hours(1000)])).toBe(hours(1056));
  expect(dueFrom([hours(1)], hours(24))).toBe(hours(24 + 56)); // a post in the free week adds to it
});
test("time is saved up to seven days after the newest post, and another post never takes any away", () => {
  expect(dueFrom([first, first, first, first])).toBe(first + BANK);
  expect(dueFrom([first, first, first, hours(100)])).toBe(hours(168 + 56));
  let seed = 7; const random = () => (seed = (seed * 16_807) % 2_147_483_647) / 2_147_483_647;
  for (let i = 0; i < 300; i++) {
    const posts = Array.from({ length: 1 + Math.floor(random() * 12) }, () => hours(random() * 600)), more = hours(random() * 600);
    expect(dueFrom([...posts, more])).toBeGreaterThanOrEqual(dueFrom(posts));
    expect(dueFrom(posts)).toBeGreaterThanOrEqual(Math.max(...posts) + CREDIT); // so one post always opens everything
  }
});
test("everything is open until the next post is due, and one post opens it again", () => {
  expect(after([], new Date(first))).toMatchObject({ open: false, state: "locked" });
  // Monday 10:00 and 56 hours is Wednesday 18:00, which lasts until midnight
  expect(after([first], at("2027-01-13T23:59"))).toMatchObject({ open: true, until: t("2027-01-14T00:00") });
  expect(after([first], at("2027-01-14T00:00"))).toMatchObject({ open: false, state: "locked" });
  expect(after([first, t("2027-01-20T09:00")], at("2027-01-20T09:00")).open).toBe(true);
  // At night there is no midnight to wait for: Monday 20:00 and 56 hours is Thursday 4:00 to the minute
  const night = t("2027-01-11T20:00");
  expect(after([night], new Date(night + CREDIT - 1)).open).toBe(true); expect(after([night], new Date(night + CREDIT)).open).toBe(false);
  expect(after([night], new Date(night - 1)).open).toBe(false); // a post that isn't there yet gives nothing
  // Two on one day: Monday 10:00 and 112 hours is Saturday 2:00
  expect(after([first, hours(1)], at("2027-01-15T12:00"))).toMatchObject({ open: true, until: hours(112) });
  // Excused accounts are always open
  expect(unlockFrom([], at("2027-01-11T09:00"), t("2026-11-01T00:00"), true)).toMatchObject({ open: true, state: "excused" });
});
test("the lock screen says when the next post would be due", () => {
  expect(offerAt(first)).toContain("due by Wednesday night"); expect(offerAt(t("2027-01-11T20:00"))).toMatch(/due by 14 Jan, 4:00/);
});

test("a good post that couldn't be checked keeps everything open for a day, and no longer", () => {
  const joined = t("2026-11-01T00:00"), tried = t("2027-01-11T10:00"), open = (now: string, n = tried) => unlockFrom([], at(now), joined, false, n).open;
  expect(open("2027-01-11T10:00")).toBe(true); expect(open("2027-01-12T09:59")).toBe(true); expect(open("2027-01-13T00:01")).toBe(false);
  expect(open("2027-01-11T09:00")).toBe(false); // not before it was tried
  expect(open("2027-01-11T10:00", 0)).toBe(false);
});

test("quality checks count approved photos, videos, code, links, or real text, while rejecting tiny text-only posts", () => {
  expect(quality({ text: "hi", code: "", image: null }).ok).toBe(false);
  expect(quality({ text: "", code: "", image: { id: "photo1" } }).ok).toBe(true);
  expect(quality({ text: "", code: "const sum = (a, b) => a + b;", image: null }).ok).toBe(true);
  expect(quality({ text: "https://flexboxfroggy.com/", code: "", image: null }).ok).toBe(true);
  expect(quality({ text: "Today I learnt how SQL joins combine rows from two tables cleanly.", code: "", image: null }).ok).toBe(true);
  expect(quality({ text: "My React state hook demo", code: "const [x, setX] = useState(0);", image: null }).ok).toBe(true);
  expect(likeness(normalized("Today I learnt SQL joins"), normalized("Today I learnt SQL joins"))).toBe(1);
});

test("classes, live class, and exams are never locked", () => {
  expect(["/labs/new", "/career", "/notes/python/loops"].map(lockedName)).toEqual(["Labs", "Career", "Notes"]);
  expect(["/classes/1/live", "/live/1", "/exams/2", "/dashboard", "/community", "/results"].map(lockedName)).toEqual(Array(6).fill(null));
});
