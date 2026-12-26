import { expect, test } from "vitest";
import { freeUntil, likeness, lockAt, lockedName, normalized, quality, unlockFrom } from "@/lib/unlock";

const at = (s: string) => new Date(`${s}+05:30`), t = (s: string) => +at(s);
/** Someone who joined long enough ago that the free week is behind them. */
const after = (posts: number[], now: Date) => unlockFrom(posts, now, t("2026-11-01T00:00"));

test("the first seven days are free, and lockAt extends daytime expiry to midnight", () => {
  const joined = t("2027-02-03T15:00");
  expect(unlockFrom([], at("2027-02-10T14:59"), joined).open).toBe(true);
  // Raw expiry at 15:00 extends to midnight in India time
  expect(lockAt(t("2027-02-10T15:00"))).toBe(t("2027-02-11T00:00"));
  expect(unlockFrom([], at("2027-02-11T00:01"), joined)).toMatchObject({ open: false, state: "locked", done: 0 });
  expect(freeUntil(t("2025-06-01T00:00"))).toBe(t("2026-12-28T00:00"));
});

test("each counted post adds 56 hours, capped at 7 days, max one post per day", () => {
  const monday = [t("2027-01-11T10:00")];
  expect(after([], at("2027-01-11T09:00"))).toMatchObject({ open: false, state: "locked", done: 0 });
  // Monday 10:00 + 56h = Wednesday 18:00 -> lockAt extends to Thursday 00:00
  expect(after(monday, at("2027-01-13T23:59")).open).toBe(true);
  expect(after(monday, at("2027-01-14T00:01"))).toMatchObject({ open: false, done: 1 });
  // Three posts on the same day only count once
  expect(after([1, 2, 3].map((h) => t(`2027-01-11T0${h}:00`)), at("2027-01-12T09:00")).done).toBe(1);
  // Excused accounts are always open
  expect(unlockFrom([], at("2027-01-11T09:00"), t("2026-11-01T00:00"), true)).toMatchObject({ open: true, state: "excused" });
});

test("a good post that couldn't be checked keeps everything open for a day, and no longer", () => {
  const joined = t("2026-11-01T00:00"), tried = t("2027-01-11T10:00"), open = (now: string, n = tried) => unlockFrom([], at(now), joined, false, n).open;
  expect(open("2027-01-11T10:00")).toBe(true); expect(open("2027-01-12T09:59")).toBe(true); expect(open("2027-01-13T00:01")).toBe(false);
  expect(open("2027-01-11T09:00")).toBe(false); // not before it was tried
  expect(open("2027-01-11T10:00", 0)).toBe(false);
});

test("quality checks require real words or code/photo with a line about it, and likeness spots duplicates", () => {
  expect(quality({ text: "hi", code: "", image: null }).ok).toBe(false);
  expect(quality({ text: "https://example.com/aaaaaaaaaaaaaaa", code: "", image: null }).ok).toBe(false);
  expect(quality({ text: "Today I learnt how SQL joins combine rows from two tables cleanly.", code: "", image: null }).ok).toBe(true);
  expect(quality({ text: "My React state hook demo", code: "const [x, setX] = useState(0);", image: null }).ok).toBe(true);
  expect(likeness(normalized("Today I learnt SQL joins"), normalized("Today I learnt SQL joins"))).toBe(1);
});

test("classes, live class, and exams are never locked", () => {
  expect(["/labs/new", "/career", "/notes/python/loops"].map(lockedName)).toEqual(["Labs", "Career", "Notes"]);
  expect(["/classes/1/live", "/live/1", "/exams/2", "/dashboard", "/community", "/results"].map(lockedName)).toEqual(Array(6).fill(null));
});
