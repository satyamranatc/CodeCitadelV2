import { expect, test } from "vitest";
import { counts, lockedName, unlockFrom, weekOf } from "@/lib/unlock";

const at = (s: string) => new Date(`${s}+05:30`), t = (s: string) => +at(s);
// 14 December 2026 is a Monday.
test("the week starts on Monday in India and has three parts", () => {
  expect(weekOf(at("2026-12-14T00:10"))).toMatchObject({ monday: t("2026-12-14T00:00"), part: 0, next: t("2026-12-16T00:00") });
  expect([weekOf(at("2026-12-17T23:59")).part, weekOf(at("2026-12-18T00:00")).part, weekOf(at("2026-12-20T23:59")).part]).toEqual([1, 2, 2]);
  expect(weekOf(at("2026-12-20T23:59")).next).toBe(t("2026-12-21T00:00"));
});
test("one post opens this part of the week, and it locks again in the next", () => {
  const monday = [t("2026-12-14T10:00")];
  expect(unlockFrom([], at("2026-12-14T09:00"))).toMatchObject({ open: false, done: 0 });
  expect(unlockFrom(monday, at("2026-12-15T09:00")).open).toBe(true);
  expect(unlockFrom(monday, at("2026-12-16T09:00"))).toMatchObject({ open: false, done: 1 });
  expect(unlockFrom([t("2026-12-18T08:00")], at("2026-12-18T09:00")).open).toBe(true); // late starters aren't made to catch up
  expect(unlockFrom([1, 2, 3].map((h) => t(`2026-12-14T0${h}:00`)), at("2026-12-20T09:00"))).toMatchObject({ open: true, done: 3 });
  expect(unlockFrom([t("2026-12-13T23:00")], at("2026-12-14T09:00")).open).toBe(false); // last week's
});
test("only a real post counts, and classes and exams are never locked", () => {
  expect([counts({ text: "hi", code: "", image: null }), counts({ text: "https://example.com/aaaaaaaaaaaaaaa", code: "", image: null }), counts({ text: "Today I learnt loops", code: "", image: null }), counts({ text: "आज मैंने लूप चलाना सीखा", code: "", image: null }), counts({ text: "", code: "", image: {} })]).toEqual([false, false, true, true, true]);
  expect(["/labs/new", "/career", "/notes/python/loops"].map(lockedName)).toEqual(["Labs", "Career", "Notes"]);
  expect(["/classes/1/live", "/live/1", "/exams/2", "/dashboard", "/community", "/results"].map(lockedName)).toEqual(Array(6).fill(null));
});
