import { expect, test } from "vitest";
import { addDays } from "@/lib/attendance";
import { isNarrowed, rangeOf, readView, unmarkedDays, viewUrl } from "@/lib/attendance-view";

const today = "2026-12-23", read = (q: string) => readView(Object.fromEntries(new URLSearchParams(q)), today), usual = read("");
test("the address is read, and what it can't mean falls back to the usual page", () => {
  expect(usual).toEqual({ days: 30, day: "", teacher: "", cls: "", q: "", view: "students", status: "", page: 1 }); expect(isNarrowed(usual)).toBe(false);
  expect(read("days=12&view=secret&status=low&page=-4")).toEqual(usual); expect(read("page=abc").page).toBe(1); expect(read("page=2.7").page).toBe(2);
  expect(readView({ q: ["a", "b"], day: ["2026-12-01"] }, today)).toEqual(usual); expect(read(`q=${"a".repeat(200)}`).q).toHaveLength(80);
  expect(read("view=classes&status=low").status).toBe("low"); expect(read("view=classes&status=call").status).toBe("");
  // One day can't show three absences in a row.
  expect(read("days=1&status=call").status).toBe(""); expect(read("days=1&status=absent").status).toBe("absent");
});
test("one day, or a stretch that ends today", () => {
  expect(rangeOf(usual, today)).toEqual({ from: "2026-11-24", to: today }); expect(rangeOf(read("days=7"), today)).toEqual({ from: "2026-12-17", to: today }); expect(rangeOf(read("days=1"), today)).toEqual({ from: today, to: today });
  expect(read("day=2026-12-20&days=90")).toMatchObject({ days: 1, day: "2026-12-20" }); expect(rangeOf(read("day=2026-12-20"), today)).toEqual({ from: "2026-12-20", to: "2026-12-20" });
  expect(read(`day=${today}`)).toMatchObject({ days: 1, day: "" });
  for (const bad of ["2026-12-24", "2026-02-30", addDays(today, -90), "x"]) expect(read(`day=${bad}`)).toEqual(usual);
});
test("filters stay together in the address, and a change starts at the first page", () => {
  expect(viewUrl(usual)).toBe("/attendance");
  const v = read("days=7&teacher=t1&class=c1&q=asha rao&status=call&page=3"); expect(read(viewUrl(v, { page: 3 }).split("?")[1]!)).toEqual(v);
  expect(viewUrl(v, { cls: "" })).toBe("/attendance?days=7&teacher=t1&q=asha+rao&status=call"); expect(viewUrl(v, { view: "classes" })).not.toContain("status"); expect(viewUrl(v, { days: 1, day: "2026-12-20" })).toContain("day=2026-12-20"); expect(isNarrowed(v)).toBe(true);
});
test("a forgotten day is one on the timetable with nothing saved", () => {
  const slot = (day: number, end = "19:00") => ({ day, start: "18:00", end }), at = { from: "2026-12-14", to: today, since: "2026-01-01", today, time: "12:00" }, none = () => false;
  // 14 December 2026 is a Monday and the 23rd a Wednesday.
  expect(unmarkedDays([slot(1), slot(3)], at, none)).toEqual(["2026-12-14", "2026-12-16", "2026-12-21"]);
  expect(unmarkedDays([slot(3)], { ...at, time: "19:00" }, none)).toEqual(["2026-12-16", today]); expect(unmarkedDays([slot(1)], at, (d) => d === "2026-12-14")).toEqual(["2026-12-21"]);
  expect(unmarkedDays([slot(1)], { ...at, since: "2026-12-15" }, none)).toEqual(["2026-12-21"]); expect(unmarkedDays([], at, none)).toEqual([]); expect(unmarkedDays(undefined, at, none)).toEqual([]);
});
