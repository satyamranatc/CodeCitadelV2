/** Batch timings and attendance rules, with no database in them. Days are "yyyy-mm-dd" in India, times are "HH:MM". */
export interface Slot { day: number; start: string; end: string }
export type SessionKind = "class" | "test";
export const SESSION_KINDS: { id: SessionKind; label: string }[] = [{ id: "class", label: "Class" }, { id: "test", label: "Test" }];
export type Mark = "offline" | "online" | "absent" | "off" | "present" | "late";
export const MARKS: { id: Mark; label: string }[] = [
  { id: "offline", label: "Offline" },
  { id: "online", label: "Online" },
  { id: "absent", label: "Absent" },
  { id: "off", label: "Off" },
];
export const isAttended = (m: Mark) => m === "offline" || m === "online" || m === "present" || m === "late";
/** Monday first, as a week is planned here. `n` is the number JavaScript gives that day. */
export const WEEKDAYS = [{ n: 1, short: "Mon", name: "Monday" }, { n: 2, short: "Tue", name: "Tuesday" }, { n: 3, short: "Wed", name: "Wednesday" }, { n: 4, short: "Thu", name: "Thursday" }, { n: 5, short: "Fri", name: "Friday" }, { n: 6, short: "Sat", name: "Saturday" }, { n: 0, short: "Sun", name: "Sunday" }];
/** Below this share, a student is pointed out to the teacher. */
export const LOW = 75;
/** How far back a register can still be taken or corrected. */
export const BACK_DAYS = 60;

export const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
export const addDays = (day: string, n: number) => new Date(+new Date(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(+new Date(`${v}T00:00:00Z`)) && addDays(v, 0) === v;
/** Noon in India, so the date reads the same wherever it is formatted. */
export const atNoon = (day: string) => new Date(`${day}T12:00:00+05:30`);
export const byStart = (a: { start: string }, b: { start: string }) => a.start.localeCompare(b.start);
export const slotsOn = (slots: Slot[] | undefined, day: string) => (slots ?? []).filter((s) => s.day === weekdayOf(day)).sort(byStart);
export function clock(t: string) {
  const [h = 0, m = 0] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
/** "6 to 7:30 pm": short enough for a narrow column. */
export function span(s: Pick<Slot, "start" | "end">) {
  const a = clock(s.start).replace(":00", ""), b = clock(s.end).replace(":00", "");
  return `${a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a} to ${b}`;
}
export const overlaps = (a: Slot, b: Slot) => a.day === b.day && a.start < b.end && b.start < a.end;

/** What is wrong with a set of timings, or nothing. */
export function slotProblem(slots: Slot[]): string | null {
  if (slots.some((s) => s.end <= s.start)) return "Each class must end after it starts.";
  if (slots.some((a, i) => slots.some((b, j) => i < j && overlaps(a, b)))) return "Two of these timings overlap.";
  return null;
}
/** Days that share a time, as people say it: "Mon, Wed, Fri" at one time, "Sat" at another. */
export function grouped(slots: Slot[] = []) {
  const rank = (n: number) => WEEKDAYS.findIndex((w) => w.n === n);
  return [...Map.groupBy(slots, (s) => `${s.start}-${s.end}`).values()]
    .map((l) => ({ days: l.map((s) => s.day).sort((a, b) => rank(a) - rank(b)), start: l[0]!.start, end: l[0]!.end }))
    .sort((a, b) => rank(a.days[0]!) - rank(b.days[0]!) || byStart(a, b));
}
/** "Mon to Fri, Sun": three or more days in a row are said as a range. */
export function dayNames(days: number[]) {
  if (days.length === 7) return "Every day";
  const runs: string[][] = []; let open = false;
  for (const w of WEEKDAYS) { const on = days.includes(w.n); if (on && open) runs.at(-1)!.push(w.short); else if (on) runs.push([w.short]); open = on; }
  return runs.map((r) => (r.length > 2 ? `${r[0]} to ${r.at(-1)}` : r.join(", "))).join(", ");
}

export interface Tally { held: number; attended: number; offline: number; online: number; late: number; absent: number; off: number; percent: number | null; missedInARow: number }
/** One student's marks, oldest first. Offline, online, present and late count as attended; "off" is excluded from held days. */
export function tally(marks: Mark[]): Tally {
  const off = marks.filter((m) => m === "off").length;
  const counted = marks.filter((m) => m !== "off");
  const offline = counted.filter((m) => m === "offline" || m === "present").length;
  const online = counted.filter((m) => m === "online").length;
  const late = counted.filter((m) => m === "late").length;
  const absent = counted.filter((m) => m === "absent").length;
  const attended = counted.length - absent;
  const last = counted.findLastIndex((m) => m !== "absent");
  return {
    held: counted.length,
    attended,
    offline,
    online,
    late,
    absent,
    off,
    percent: counted.length ? Math.round((attended / counted.length) * 100) : null,
    missedInARow: counted.length - 1 - last,
  };
}
export const needsCall = (t: Tally) => t.missedInARow >= 3 || (t.held >= 4 && t.percent !== null && t.percent < LOW);
