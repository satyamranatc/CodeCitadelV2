import { describe, expect, it } from "vitest";
import {
  buildCsv,
  buildExcelXml,
  computeConductedMinutes,
  countScheduledInRange,
  csvCell,
  evaluateStudentAttention,
  fmtHours,
  formatExamFeedbackMessage,
  liveSessionMinutes,
  parseTimeMinutes,
  slotDurationMinutes,
  weekdayOfDayKey,
} from "@/lib/management-analytics";
import { can, isManagementRole, roleAllowed } from "@/lib/rbac";

describe("management analytics pure helpers", () => {
  it("parses HH:MM times and computes slot durations safely", () => {
    expect(parseTimeMinutes("18:15")).toBe(1095);
    expect(parseTimeMinutes("9:05")).toBe(545);
    expect(parseTimeMinutes("25:00")).toBeNull();
    expect(parseTimeMinutes("bad")).toBeNull();

    expect(slotDurationMinutes({ day: 1, start: "18:15", end: "19:00" })).toBe(45);
    expect(slotDurationMinutes({ day: 1, start: "19:00", end: "18:15" })).toBe(0);
    expect(slotDurationMinutes({ day: 1, start: "08:00", end: "16:00" })).toBe(240);
  });

  it("counts scheduled sessions respecting weekday slots and classroom createdDay", () => {
    // 2026-12-28 = Monday (1), 2026-12-29 = Tuesday (2), 2026-12-30 = Wednesday (3)
    expect(weekdayOfDayKey("2026-12-28")).toBe(1);
    expect(weekdayOfDayKey("2026-12-29")).toBe(2);
    expect(weekdayOfDayKey("2026-12-30")).toBe(3);

    const slots = [
      { day: 1, start: "18:15", end: "19:00" },
      { day: 3, start: "18:15", end: "19:15" },
    ];
    const days = ["2026-12-28", "2026-12-29", "2026-12-30"];
    const all = countScheduledInRange(slots, days);
    expect(all.classes).toBe(2);
    expect(all.minutes).toBe(105);

    // Created on Tuesday -> Monday session before creation is excluded
    const afterCreated = countScheduledInRange(slots, days, "2026-12-29");
    expect(afterCreated.classes).toBe(1);
    expect(afterCreated.minutes).toBe(60);
  });

  it("clamps live session durations and never double-counts conducted hours", () => {
    const start = new Date("2026-12-28T10:00:00Z");
    expect(liveSessionMinutes(start, new Date("2026-12-28T10:03:00Z"))).toBe(0); // < 5 min ignored
    expect(liveSessionMinutes(start, new Date("2026-12-28T10:50:00Z"))).toBe(50);
    expect(liveSessionMinutes(start, new Date("2026-12-28T18:00:00Z"))).toBe(240); // clamped at 4h

    const slots = [
      { day: 1, start: "18:15", end: "19:00" }, // 45m
      { day: 2, start: "18:15", end: "19:00" }, // 45m
    ];
    // Day 1 has BOTH a held register AND a 52m LiveSession -> should use 52m once (NOT 52 + 45)
    // Day 2 has only a held register -> uses 45m scheduled slot duration
    // Day 3 (Wed) has a held register with no Wednesday slot -> tracked as untimedHeldDays
    const res = computeConductedMinutes({
      heldDays: ["2026-12-28", "2026-12-29", "2026-12-30"],
      liveMinutesByDay: new Map([["2026-12-28", 52]]),
      slots,
    });
    expect(res.conductedClasses).toBe(3);
    expect(res.minutes).toBe(97);
    expect(res.untimedHeldDays).toBe(1);
  });

  it("evaluates multi-signal student attention accurately with concrete reasons", () => {
    const noData = evaluateStudentAttention({
      attendancePercent: null,
      attendanceHeld: 0,
      missedInARow: 0,
      examAverage: null,
      examCount: 0,
      examDelta: null,
      assignmentsAssigned: 0,
      assignmentsCompleted: 0,
      weekCodingSeconds: 0,
      weekSolved: 0,
      monthCodingSeconds: 0,
    });
    expect(noData.status).toBe("no_data");
    expect(noData.signals).toHaveLength(0);

    const healthy = evaluateStudentAttention({
      attendancePercent: 92,
      attendanceHeld: 12,
      missedInARow: 0,
      examAverage: 84,
      examCount: 3,
      examDelta: 6,
      assignmentsAssigned: 4,
      assignmentsCompleted: 4,
      weekCodingSeconds: 3600,
      weekSolved: 5,
      monthCodingSeconds: 12000,
    });
    expect(healthy.status).toBe("on_track");
    expect(healthy.signals).toHaveLength(0);

    const watch = evaluateStudentAttention({
      attendancePercent: 72,
      attendanceHeld: 10,
      missedInARow: 1,
      examAverage: 76,
      examCount: 2,
      examDelta: 0,
      assignmentsAssigned: 3,
      assignmentsCompleted: 3,
      weekCodingSeconds: 2000,
      weekSolved: 2,
      monthCodingSeconds: 6000,
    });
    expect(watch.status).toBe("watch");
    expect(watch.signals.map((s) => s.code)).toEqual(["low_attendance"]);

    const risky = evaluateStudentAttention({
      attendancePercent: 55,
      attendanceHeld: 10,
      missedInARow: 4,
      examAverage: 42,
      examCount: 3,
      examDelta: -18,
      assignmentsAssigned: 5,
      assignmentsCompleted: 1,
      weekCodingSeconds: 0,
      weekSolved: 0,
      monthCodingSeconds: 0,
    });
    expect(risky.status).toBe("needs_attention");
    expect(risky.signals.map((s) => s.code)).toEqual([
      "consecutive_absences",
      "low_attendance",
      "low_exam_avg",
      "declining_scores",
      "incomplete_assignments",
      "low_activity",
    ]);
  });

  it("formats hours and neutralizes spreadsheet formula injection in CSV and Excel XML", () => {
    expect(fmtHours(0)).toBe("0h");
    expect(fmtHours(45)).toBe("45m");
    expect(fmtHours(90)).toBe("1.5h");
    expect(fmtHours(6120)).toBe("102h");

    expect(csvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(csvCell("Alice, Jr.")).toBe('"Alice, Jr."');

    const csv = buildCsv(["Name", "Formula"], [["Alice", "=SUM(A1:A2)"]]);
    expect(csv).toContain("Name,Formula");
    expect(csv).toContain("Alice,'=SUM(A1:A2)");

    const xml = buildExcelXml("Students <Q4>", ["Name", "Score"], [["Bob & Co", 92], ["Evil", "+1+1"]]);
    expect(xml).toContain('ss:Name="Students &lt;Q4&gt;"');
    expect(xml).toContain("Bob &amp; Co");
    expect(xml).toContain('<Data ss:Type="Number">92</Data>');
    expect(xml).toContain("'+1+1");
  });

  it("enforces institute management permissions for management, management_plus, and admin only", () => {
    expect(isManagementRole("management")).toBe(true);
    expect(isManagementRole("management_plus")).toBe(true);
    expect(isManagementRole("teacher")).toBe(false);
    expect(isManagementRole("student")).toBe(false);

    expect(can({ role: "management" }, "reports:view:institute")).toBe(true);
    expect(can({ role: "management_plus" }, "reports:view:institute")).toBe(true);
    expect(can({ role: "admin" }, "reports:view:institute")).toBe(true);
    expect(can({ role: "teacher" }, "reports:view:institute")).toBe(false);
    expect(can({ role: "student" }, "reports:view:institute")).toBe(false);

    expect(roleAllowed("management_plus", ["management"])).toBe(true);
    expect(roleAllowed("student", ["management"])).toBe(false);
  });

  it("formats personalized management exam feedback cleanly within chat limits", () => {
    const passedMsg = formatExamFeedbackMessage({
      examTitle: "SQL Midterm",
      body: "Great consistency this week!",
      includeScore: true,
      score: 42,
      totalMarks: 50,
      percentage: 84,
      passed: true,
    });
    expect(passedMsg).toContain("Exam Feedback · SQL Midterm");
    expect(passedMsg).toContain("Your result: 42/50 (84% · Passed)");
    expect(passedMsg).toContain("Great consistency this week!");

    const missedMsg = formatExamFeedbackMessage({
      examTitle: "SQL Midterm",
      body: "Please connect with your teacher.",
      includeScore: true,
      notTaken: true,
    });
    expect(missedMsg).toContain("Status: Not attempted");
    expect(missedMsg).toContain("Please connect with your teacher.");

    const withoutScore = formatExamFeedbackMessage({
      examTitle: "SQL Midterm",
      body: "General announcement.",
      includeScore: false,
      score: 20,
      totalMarks: 50,
      percentage: 40,
      passed: false,
    });
    expect(withoutScore).not.toContain("20/50");
  });
});
