import { expect, test } from "vitest";
import { addDays, clock, computeClassEndMarks, dayNames, grouped, isDay, needsCall, slotProblem, slotsOn, sortBySchedule, span, splitOf, tally, type Mark } from "@/lib/attendance";

test("timings are checked and read naturally", () => {
  const at = (day: number, start: string, end: string) => ({ day, start, end });
  expect(slotProblem([at(1, "18:00", "19:30"), at(1, "19:30", "20:00")])).toBeNull();
  expect(slotProblem([at(1, "18:00", "19:30"), at(1, "19:00", "20:00")])).toMatch(/overlap/);
  expect(slotProblem([at(1, "18:00", "18:00")])).toMatch(/end after/);
  const g = grouped([at(0, "10:00", "12:00"), at(5, "18:00", "19:30"), at(1, "18:00", "19:30")]);
  expect(g.map((x) => dayNames(x.days))).toEqual(["Mon, Fri", "Sun"]);
  expect([clock("00:05"), clock("12:00"), clock("18:30")]).toEqual(["12:05 am", "12:00 pm", "6:30 pm"]);
  expect([dayNames([0, 1, 2, 3, 4, 5]), dayNames([6, 0]), dayNames([1, 3, 5])]).toEqual(["Mon to Fri, Sun", "Sat, Sun", "Mon, Wed, Fri"]);
  expect([span({ start: "18:00", end: "19:30" }), span({ start: "10:00", end: "12:00" })]).toEqual(["6 to 7:30 pm", "10 am to 12 pm"]);
  // 13 December 2026 is a Sunday.
  expect(slotsOn([at(0, "16:00", "17:00"), at(0, "10:00", "12:00"), at(1, "10:00", "12:00")], "2026-12-13").map((s) => s.start)).toEqual(["10:00", "16:00"]);
});
test("dates that don't exist are refused", () => {
  expect(["2026-12-13", "2026-02-30", "2026-13-01", "13-12-2026", undefined, ["2026-12-13"]].map(isDay)).toEqual([true, false, false, false, false, false]);
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01"); expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
});
test("late counts as coming, and runs of absence stand out", () => {
  const t = (s: string) => tally([...s].map((c) => ({ p: "present", l: "late", a: "absent" })[c] as Mark));
  expect(t("pplap")).toMatchObject({ held: 5, attended: 4, late: 1, absent: 1, percent: 80, missedInARow: 0 });
  expect(t("paaa").missedInARow).toBe(3); expect(t("aaa").missedInARow).toBe(3); expect(t("")).toMatchObject({ percent: null, missedInARow: 0 });
  expect(needsCall(t("ppppppppppppaaa"))).toBe(true); expect(needsCall(t("ap"))).toBe(false); expect(needsCall(t("apapp"))).toBe(true);
});
test("offline and online count as attended, while off is excluded from totals", () => {
  const res = tally(["offline", "online", "absent", "off", "offline"]);
  expect(res).toMatchObject({ held: 4, attended: 3, offline: 2, online: 1, absent: 1, off: 1, percent: 75, missedInARow: 0 });
  expect(tally(["off", "off"])).toMatchObject({ held: 0, attended: 0, off: 2, percent: null, missedInARow: 0 });
});
test("a class of 40 splits into offline, online and absent, and the three always add up", () => {
  const some = (n: number, mark: "offline" | "present" | "late" | "online" | "absent" | "off") => Array.from({ length: n }, () => ({ mark }));
  expect(splitOf([...some(20, "offline"), ...some(1, "present"), ...some(1, "late"), ...some(10, "online"), ...some(8, "absent")])).toEqual({ students: 40, offline: 22, online: 10, absent: 8, off: 0 });
  // A day off is not a missed class, so it stands beside the total.
  expect(splitOf([...some(3, "online"), ...some(2, "off")])).toEqual({ students: 3, offline: 0, online: 3, absent: 0, off: 2 }); expect(splitOf([]).students).toBe(0);
});

test("classes sort automatically by current India day and time", () => {
  // Tuesday 2026-12-22 at 14:40 IST (09:10 UTC)
  const now = new Date("2026-12-22T09:10:00Z");
  const tue = (start: string, end: string) => [{ day: 2, start, end }];
  const list = [
    { name: "No Slots", slots: [] },
    { name: "Python Morning", slots: tue("10:00", "10:45") },
    { name: "SQL Evening", slots: tue("18:15", "19:00") },
    { name: "React Now", slots: tue("14:30", "15:15") },
    { name: "Spring Next", slots: tue("15:15", "16:00") },
    { name: "Wednesday Only", slots: [{ day: 3, start: "10:00", end: "10:45" }] },
  ];
  expect(sortBySchedule(list, now).map((x) => x.name)).toEqual([
    "React Now",
    "Spring Next",
    "SQL Evening",
    "Python Morning",
    "Wednesday Only",
    "No Slots",
  ]);
});

test("computeClassEndMarks marks non-online/non-tapped enrolled students absent while preserving existing & excluded marks", () => {
  const res = computeClassEndMarks({
    enrolledStudentIds: ["s1", "s2", "s3", "s4", "s5", "s6"],
    existingMarks: [
      { student: "s1", mark: "offline" },
      { student: "s2", mark: "off" },
    ],
    onlineStudentIds: ["s3"],
    tappedMarks: [{ student: "s4", how: "offline" }],
    excludedStudentIds: ["s6"], // writing an exam or signed up after class day
  });
  expect(res.presentToAdd).toEqual([
    { student: "s4", mark: "offline" },
    { student: "s3", mark: "online" },
  ]);
  expect(res.absentToAdd).toEqual(["s5"]);

  // Empty test session (0 attended) does not falsely mark everyone absent
  const empty = computeClassEndMarks({
    enrolledStudentIds: ["s1", "s2", "s3"],
    existingMarks: [],
  });
  expect(empty).toEqual({ presentToAdd: [], absentToAdd: [] });
});
