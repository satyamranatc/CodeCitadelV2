/**
 * Pure, unit-testable calculations for CodeCitadel's Academic Performance & Operations Management System.
 * Keeps scheduled vs conducted hours, attendance vs lecture engagement, and exam vs assignment scores
 * strictly separated with zero double-counting.
 */

export interface TimeSlot {
  day: number; // 0 = Sun .. 6 = Sat
  start: string; // "HH:MM"
  end: string; // "HH:MM"
}

export type AttentionSeverity = "high" | "medium";

export interface AttentionSignal {
  code: "low_attendance" | "consecutive_absences" | "declining_scores" | "low_exam_avg" | "incomplete_assignments" | "low_activity";
  label: string;
  detail: string;
  severity: AttentionSeverity;
}

export type AcademicStatus = "on_track" | "watch" | "needs_attention" | "no_data";

/** Parses "HH:MM" into minutes since midnight; returns null when invalid. */
export function parseTimeMinutes(hhmm: string | undefined): number | null {
  if (!hhmm) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

/** Duration of a scheduled slot in minutes (returns 0 if invalid or non-positive). */
export function slotDurationMinutes(slot: TimeSlot): number {
  const s = parseTimeMinutes(slot.start);
  const e = parseTimeMinutes(slot.end);
  if (s === null || e === null || e <= s) return 0;
  return Math.min(240, e - s);
}

/** Formats "YYYY-MM-DD" weekday in 0..6 (Sun..Sat) deterministically without local timezone drift. */
export function weekdayOfDayKey(dayStr: string): number {
  const [y, m, d] = dayStr.split("-").map(Number);
  if (!y || !m || !d) return 0;
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/**
 * Counts scheduled class sessions and scheduled minutes across [fromDay, toDay] (inclusive, YYYY-MM-DD),
 * respecting `createdDay` so classes don't accrue scheduled sessions before they existed.
 */
export function countScheduledInRange(
  slots: TimeSlot[] | undefined,
  dayKeys: string[],
  createdDay?: string | null,
): { classes: number; minutes: number; byDay: Map<string, number> } {
  const byDay = new Map<string, number>();
  if (!slots?.length || !dayKeys.length) return { classes: 0, minutes: 0, byDay };

  const perWeekday = new Map<number, { count: number; minutes: number }>();
  for (const s of slots) {
    const mins = slotDurationMinutes(s);
    const prev = perWeekday.get(s.day) ?? { count: 0, minutes: 0 };
    perWeekday.set(s.day, { count: prev.count + 1, minutes: prev.minutes + (mins || 45) });
  }

  let classes = 0;
  let minutes = 0;
  for (const dk of dayKeys) {
    if (createdDay && dk < createdDay) continue;
    const entry = perWeekday.get(weekdayOfDayKey(dk));
    if (!entry) continue;
    classes += entry.count;
    minutes += entry.minutes;
    byDay.set(dk, entry.minutes);
  }
  return { classes, minutes, byDay };
}

/** Clamps a LiveSession duration (in minutes) to a sane conducted window (5–240 min). */
export function liveSessionMinutes(startedAt: Date | string, endedAt?: Date | string | null, lastActivityAt?: Date | string | null): number {
  const start = +new Date(startedAt);
  const end = endedAt ? +new Date(endedAt) : lastActivityAt ? +new Date(lastActivityAt) : start;
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  const mins = Math.round((end - start) / 60_000);
  if (mins < 5) return 0;
  return Math.min(240, mins);
}

/**
 * Computes actual conducted classroom hours for a batch without double-counting:
 * - On days where an ended LiveSession ran, uses the actual measured LiveSession duration.
 * - On other days where a Register was marked `held: true`, uses that weekday's scheduled slot duration (or null if untimed).
 */
export function computeConductedMinutes(params: {
  heldDays: string[];
  liveMinutesByDay: Map<string, number>;
  slots: TimeSlot[] | undefined;
}): { conductedClasses: number; minutes: number; untimedHeldDays: number } {
  const weekdayMinutes = new Map<number, number>();
  for (const s of params.slots ?? []) {
    const mins = slotDurationMinutes(s);
    if (mins > 0) weekdayMinutes.set(s.day, (weekdayMinutes.get(s.day) ?? 0) + mins);
  }

  const allDays = new Set<string>([...params.heldDays, ...params.liveMinutesByDay.keys()]);
  let minutes = 0;
  let untimedHeldDays = 0;
  for (const dk of allDays) {
    const liveMins = params.liveMinutesByDay.get(dk) ?? 0;
    if (liveMins > 0) {
      minutes += liveMins;
    } else {
      const slotMins = weekdayMinutes.get(weekdayOfDayKey(dk)) ?? 0;
      if (slotMins > 0) minutes += slotMins;
      else untimedHeldDays++;
    }
  }
  return { conductedClasses: allDays.size, minutes, untimedHeldDays };
}

/** Evaluates multi-signal academic attention flags with concrete, human-readable reasons. */
export function evaluateStudentAttention(input: {
  attendancePercent: number | null;
  attendanceHeld: number;
  missedInARow: number;
  examAverage: number | null;
  examCount: number;
  examDelta: number | null; // recent minus earlier average
  assignmentsAssigned: number;
  assignmentsCompleted: number;
  weekCodingSeconds: number;
  weekSolved: number;
  monthCodingSeconds: number;
}): { status: AcademicStatus; signals: AttentionSignal[] } {
  const signals: AttentionSignal[] = [];

  if (input.missedInARow >= 3) {
    signals.push({
      code: "consecutive_absences",
      label: `Missed ${input.missedInARow} classes in a row`,
      detail: `Absent for the last ${input.missedInARow} consecutive held classes.`,
      severity: "high",
    });
  }
  if (input.attendanceHeld >= 3 && input.attendancePercent !== null && input.attendancePercent < 75) {
    signals.push({
      code: "low_attendance",
      label: `Low attendance (${input.attendancePercent}%)`,
      detail: `Attended ${input.attendancePercent}% across ${input.attendanceHeld} held classes (below 75% threshold).`,
      severity: input.attendancePercent < 60 ? "high" : "medium",
    });
  }
  if (input.examCount >= 2 && input.examAverage !== null && input.examAverage < 50) {
    signals.push({
      code: "low_exam_avg",
      label: `Low exam average (${input.examAverage}%)`,
      detail: `Averaging ${input.examAverage}% across ${input.examCount} graded exams.`,
      severity: input.examAverage < 35 ? "high" : "medium",
    });
  }
  if (input.examDelta !== null && input.examDelta <= -10) {
    signals.push({
      code: "declining_scores",
      label: `Scores declining (${input.examDelta} pts)`,
      detail: `Recent exam scores dropped by ${Math.abs(input.examDelta)} percentage points compared to earlier exams.`,
      severity: input.examDelta <= -20 ? "high" : "medium",
    });
  }
  if (input.assignmentsAssigned >= 2) {
    const pct = Math.round((input.assignmentsCompleted / input.assignmentsAssigned) * 100);
    if (pct < 60) {
      signals.push({
        code: "incomplete_assignments",
        label: `Incomplete assignments (${input.assignmentsCompleted}/${input.assignmentsAssigned})`,
        detail: `Completed only ${pct}% of published assignments (${input.assignmentsCompleted} of ${input.assignmentsAssigned}).`,
        severity: pct < 35 ? "high" : "medium",
      });
    }
  }
  if (input.weekCodingSeconds < 900 && input.weekSolved === 0 && input.attendanceHeld > 0) {
    signals.push({
      code: "low_activity",
      label: "Low learning activity (7d)",
      detail:
        input.monthCodingSeconds === 0
          ? "No verified coding lab time or workbook solves recorded in the last 30 days."
          : "Under 15 minutes of coding practice and zero problems solved this week.",
      severity: input.monthCodingSeconds === 0 ? "medium" : "medium",
    });
  }

  const hasAnyData =
    input.attendanceHeld > 0 ||
    input.examCount > 0 ||
    input.assignmentsAssigned > 0 ||
    input.monthCodingSeconds > 0 ||
    input.weekSolved > 0;

  if (!hasAnyData) return { status: "no_data", signals: [] };
  if (signals.some((s) => s.severity === "high") || signals.length >= 2) {
    return { status: "needs_attention", signals };
  }
  if (signals.length === 1) return { status: "watch", signals };
  return { status: "on_track", signals: [] };
}

/** Formats minutes cleanly as "12.5h", "45m", or "0h". */
export function fmtHours(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "0h";
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hrs = minutes / 60;
  return `${hrs >= 100 ? Math.round(hrs) : Math.round(hrs * 10) / 10}h`;
}

/** Computes safe CSV cell escaping (also neutralizing spreadsheet formula injection `=`, `+`, `-`, `@`). */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  let s = String(value).replace(/\r\n|\r|\n/g, " ");
  if (/^[=+\-@\t]/.test(s)) s = `'${s}`;
  if (/[",]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function buildCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const lines = [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))];
  return `\uFEFF${lines.join("\r\n")}`;
}

/** Builds an Excel-compatible SpreadsheetML XML workbook (`.xls`) with safe XML escaping and zero native deps. */
export function buildExcelXml(sheetName: string, headers: string[], rows: (string | number | null | undefined)[][]): string {
  const escXml = (v: string) =>
    v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const safeSheet = escXml(sheetName.replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31) || "Report");

  const cellXml = (v: string | number | null | undefined, isHeader = false) => {
    if (v === null || v === undefined || v === "") return `<Cell${isHeader ? ' ss:StyleID="hdr"' : ""}><Data ss:Type="String"></Data></Cell>`;
    if (!isHeader && typeof v === "number" && Number.isFinite(v)) {
      return `<Cell><Data ss:Type="Number">${v}</Data></Cell>`;
    }
    let s = String(v);
    if (!isHeader && /^[=+\-@\t]/.test(s)) s = `'${s}`;
    return `<Cell${isHeader ? ' ss:StyleID="hdr"' : ""}><Data ss:Type="String">${escXml(s)}</Data></Cell>`;
  };

  const bodyRows = [
    `<Row>${headers.map((h) => cellXml(h, true)).join("")}</Row>`,
    ...rows.map((r) => `<Row>${r.map((c) => cellXml(c)).join("")}</Row>`),
  ].join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="hdr"><Font ss:Bold="1"/><Interior ss:Color="#F1F5F9" ss:Pattern="Solid"/></Style>
  </Styles>
  <Worksheet ss:Name="${safeSheet}">
    <Table>${bodyRows}</Table>
  </Worksheet>
</Workbook>`;
}

/** Formats a personalized management exam feedback message cleanly within the 1000-char chat limit. */
export function formatExamFeedbackMessage(params: {
  examTitle: string;
  body: string;
  includeScore: boolean;
  score?: number | null;
  totalMarks?: number;
  percentage?: number | null;
  passed?: boolean | null;
  notTaken?: boolean;
}): string {
  const header = `Exam Feedback · ${params.examTitle}`;
  let summary = "";
  if (params.includeScore) {
    if (params.notTaken) {
      summary = "Status: Not attempted";
    } else if (params.score !== null && params.score !== undefined && params.percentage !== null && params.percentage !== undefined) {
      const verdict = params.passed === true ? "Passed" : params.passed === false ? "Below pass mark" : "Submitted";
      summary = `Your result: ${params.score}/${params.totalMarks ?? 0} (${Math.round(params.percentage)}% · ${verdict})`;
    }
  }
  const parts = [header, summary, params.body.trim()].filter(Boolean);
  return parts.join("\n\n").slice(0, 1000);
}
