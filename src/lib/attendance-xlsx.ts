import { atNoon } from "./attendance";
import { daysOf, isSunday, monthName, share, SHEET_WORD, sheetTime, type Letter, type MonthSheet } from "./attendance-sheet";
import { dayParts } from "./format";
import { workbook, type Cell, type Look, type Tab } from "./xlsx";

/** The colours of the institute's Google Sheet, so both look the same side by side. */
const TOP = "0B3B3B", WEEK = "EAF3F3", CLASS = "008080", TIME = "B2D8D8", NO_TIME = "FDE9B8", TINT = "F7FBFB", WHITE = "FFFFFF";
const MARK: Record<Letter, Look> = {
  p: { bg: "D1FAE5", color: "065F46", bold: true }, o: { bg: "E0F2FE", color: "0369A1", bold: true }, a: { bg: "FEE2E2", color: "991B1B", bold: true },
  f: { bg: "F5F5F4", color: "78716C" }, "-": { bg: "F5F5F4", color: "78716C" }, " ": {},
};
const SUNDAY: Look = { bg: "F1F5F9", color: "94A3B8", size: 9 };

/** One tab for each month: dates on top, a coloured row for each class with its time, and its students below. */
export const attendanceWorkbook = (months: MonthSheet[]) => workbook(months.map(tab));

function tab({ month, classes }: MonthSheet): Tab {
  const days = daysOf(month), top: Look = { bg: TOP, color: WHITE, bold: true }, week: Look = { bg: WEEK, bold: true, size: 9, line: true }, bar: Look = { bg: CLASS, color: WHITE, bold: true, size: 11 };
  const rows: Tab["rows"] = [
    { height: 27, cells: [{ v: "Name", look: { ...top, size: 11, left: true } }, ...["Time", "Teacher", ...days.map((d) => d.split("-").reverse().join("/")), "Came", "Classes", "%"].map((v): Cell => ({ v, look: top }))] },
    { height: 20, cells: [{ look: week }, { look: week }, { look: week }, ...days.map((d): Cell => ({ v: dayParts(atNoon(d)).weekday, look: week })), { look: week }, { look: week }, { look: week }] },
  ];
  classes.forEach((c, i) => {
    if (i) rows.push({ cells: [] });
    const came = c.students.reduce((n, s) => n + s.came, 0), of = c.students.reduce((n, s) => n + s.of, 0);
    rows.push({ height: 28, cells: [
      { v: c.name, look: { ...bar, size: 12, left: true } }, { v: sheetTime(c.start), look: c.start ? { bg: TIME, bold: true } : { bg: NO_TIME, color: "7A4B00", bold: true } }, { v: c.teacher, look: { bg: CLASS, color: WHITE, left: true } },
      ...days.map((_, d): Cell => ({ v: c.days[d] === "n" ? "No class" : c.days[d] === " " ? "" : `${c.days[d] === "t" ? "Test " : ""}${c.came[d]}/${c.of[d]}`, look: { ...bar, size: 9 } })),
      { v: of ? came : "", look: bar }, { v: of || "", look: bar }, { v: of ? came / of : "", look: { ...bar, percent: true } },
    ] });
    c.students.forEach((s, n) => {
      const tint: Look = { ...(n % 2 && { bg: TINT }), line: true };
      rows.push({ height: 22, cells: [
        { v: s.name, look: { ...tint, size: 11, left: true } }, { look: tint }, { look: tint },
        ...days.map((d, x): Cell => { const l = s.row[x] as Letter; return l === " " && isSunday(d) ? { v: "Sunday", look: { ...SUNDAY, line: true } } : { v: SHEET_WORD[l], look: { ...tint, ...MARK[l] } }; }),
        { v: s.of ? s.came : "", look: tint }, { v: s.of || "", look: tint }, { v: s.of ? s.came / s.of : "", look: { ...tint, percent: true, ...((share(s) ?? 100) < 75 && { color: "991B1B", bold: true }) } },
      ] });
    });
  });
  return { name: monthName(month), widths: [33, 15, 24, ...days.map(() => 12), 8, 9, 8], rows, frozen: { rows: 2, cols: 1 } };
}
