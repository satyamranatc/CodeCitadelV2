import { addDays, isAttended, weekdayOf, type Mark } from "./attendance";

/** A month of attendance laid out like the institute's own spreadsheet: a row for each class, its students under it, and a column for each day. No database in here. */
export interface SheetStudent { id: string; name: string; roll: string; /** One letter for each day of the month, from LETTER. A month of a big institute stays small this way. */ row: string; came: number; of: number }
/** `days` says what each day was: "c" a class, "t" a test, "n" no class, a space for nothing saved. `came` and `of` count each day. */
export interface SheetClass { id: string; name: string; teacher: string; /** "18:30", or "" without timings. */ start: string; students: SheetStudent[]; days: string; came: number[]; of: number[] }
export interface MonthSheet { month: string; classes: SheetClass[] }

/** What was chosen on the sheet page. It lives in the address, so a view can be shared. */
export interface SheetView { month: string; teacher: string; cls: string }
export const sheetUrl = (v: SheetView) => `/attendance/sheet?${new URLSearchParams({ month: v.month, ...(v.teacher && { teacher: v.teacher }), ...(v.cls && { class: v.cls }) })}`;

export const isMonth = (v: unknown): v is string => typeof v === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(v);
export const monthOf = (day: string) => day.slice(0, 7);
export const addMonths = (month: string, n: number) => { const d = new Date(`${month}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
export const lastDay = (month: string) => addDays(`${addMonths(month, 1)}-01`, -1);
export const daysOf = (month: string) => Array.from({ length: Number(lastDay(month).slice(8)) }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
export const monthName = (month: string) => new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
export const isSunday = (day: string) => weekdayOf(day) === 0;

/** Where a class met but nobody gave this student a mark, it is "-". That is not the same as absent. */
export type Letter = "p" | "o" | "a" | "f" | "-" | " ";
const LETTER: Record<Mark, Letter> = { offline: "p", present: "p", late: "p", online: "o", absent: "a", off: "f" };
/** The words the Google Sheet uses. */
export const SHEET_WORD: Record<Letter, string> = { p: "P (Offline)", o: "P (Online)", a: "A", f: "OFF", "-": "-", " ": "" };
export const PLAIN_WORD: Record<Letter, string> = { p: "Offline", o: "Online", a: "Absent", f: "Off", "-": "Not marked", " ": "" };

/** The start time used on most days, as the Attendance Sheet app picks it. */
export function usualStart(slots: { start: string }[] = []) {
  const count = new Map<string, number>();
  for (const s of slots) count.set(s.start, (count.get(s.start) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? "";
}
/** "18:30" to "06:30 PM", the way the Google Sheet writes it. */
export function sheetTime(start: string) {
  const [h = NaN, m = NaN] = start.split(":").map(Number);
  return Number.isInteger(h) && Number.isInteger(m) ? `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}` : "Time not set";
}

export interface SheetRegister { day: string; held: boolean; kind?: string; marks: { student: string; mark: Mark }[] }
/** One class in one month. `people` are its students in the order they should be shown. */
export function sheetClass(about: Pick<SheetClass, "id" | "name" | "teacher" | "start">, month: string, people: { id: string; name: string; roll: string }[], registers: SheetRegister[]): SheetClass {
  const days = daysOf(month), saved = new Map(registers.map((r) => [r.day, r])), marks = new Map(registers.filter((r) => r.held).map((r) => [r.day, new Map(r.marks.map((m) => [m.student, m.mark]))]));
  const students = people.map((p) => {
    const row = days.map((d): Letter => { const m = marks.get(d)?.get(p.id); return m ? LETTER[m] : marks.has(d) ? "-" : " "; });
    return { ...p, row: row.join(""), came: row.filter((l) => l === "p" || l === "o").length, of: row.filter((l) => l === "p" || l === "o" || l === "a").length };
  });
  const each = days.map((d) => [...(marks.get(d)?.values() ?? [])].filter((m) => m !== "off"));
  return { ...about, students, days: days.map((d) => { const r = saved.get(d); return !r ? " " : !r.held ? "n" : r.kind === "test" ? "t" : "c"; }).join(""), came: each.map((l) => l.filter(isAttended).length), of: each.map((l) => l.length) };
}
/** By time, as in the Google Sheet, and classes without a time last. */
export const bySheetOrder = (a: Pick<SheetClass, "start" | "name">, b: Pick<SheetClass, "start" | "name">) => (a.start || "99").localeCompare(b.start || "99") || a.name.localeCompare(b.name);
export const share = (s: { came: number; of: number }) => (s.of ? Math.round((s.came / s.of) * 100) : null);

/** The month as plain rows, one for each student, for a CSV file. */
export function csvRows({ month, classes }: MonthSheet): Record<string, string | number>[] {
  const days = daysOf(month);
  return classes.flatMap((c) => c.students.map((s) => ({
    Class: c.name, Time: c.start ? sheetTime(c.start) : "", Teacher: c.teacher, Student: s.name, "Roll number": s.roll,
    ...Object.fromEntries(days.map((d, i) => [d, PLAIN_WORD[s.row[i] as Letter]])), Came: s.came, Classes: s.of, "Attendance %": share(s) ?? "",
  })));
}
