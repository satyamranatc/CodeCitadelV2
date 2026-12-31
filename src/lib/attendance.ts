/** Batch timings and attendance rules, with no database in them. Days are "yyyy-mm-dd" in India, times are "HH:MM". */
import { dayKey } from "./format";

export interface Slot { day: number; start: string; end: string }
export type SessionKind = "class" | "test";
export const SESSION_KINDS: { id: SessionKind; label: string }[] = [{ id: "class", label: "Class" }, { id: "test", label: "Test" }];
export type Mark = "offline" | "online" | "absent" | "off" | "present" | "late";
/** Where someone was when they marked themselves: in the room, or in the live class. */
export type Here = "offline" | "online";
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

/** Attendance takes itself this long after a class begins, and the card stays up this long. */
export const ASK_AFTER_MS = 10 * 60_000, ASK_FOR_MS = 10 * 60_000;
/** A teacher who goes live this much early is setting up, so the class still begins when the timetable says. */
const EARLY_MS = 20 * 60_000;
export const slotTime = (day: string, t: string) => new Date(`${day}T${t}:00+05:30`);
/** When a class that went live at this moment is asked. */
export function askAt(slots: Slot[] | undefined, live: Date) {
  const day = dayKey(live), begins = slotsOn(slots, day).map((s) => +slotTime(day, s.start)).find((t) => t > +live && t - +live <= EARLY_MS);
  return new Date((begins ?? +live) + ASK_AFTER_MS);
}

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
/** One class day in numbers. In the room, online and absent always add up to `students`; who had the day off is not one of them. */
export interface Split { students: number; offline: number; online: number; absent: number; off: number }
export function splitOf(marks: readonly { mark: Mark }[]): Split {
  const n = (...of: Mark[]) => marks.filter((m) => of.includes(m.mark)).length, offline = n("offline", "present", "late"), online = n("online"), absent = n("absent");
  return { students: offline + online + absent, offline, online, absent, off: n("off") };
}
export const needsCall = (t: Tally) => t.missedInARow >= 3 || (t.held >= 4 && t.percent !== null && t.percent < LOW);

/** Current weekday (0=Sun..6=Sat) and "HH:MM" clock in India Standard Time (UTC+05:30). */
export function indiaNow(now: Date = new Date()): { day: number; time: string } {
  const ist = new Date(now.getTime() + 330 * 60_000);
  const hh = String(ist.getUTCHours()).padStart(2, "0");
  const mm = String(ist.getUTCMinutes()).padStart(2, "0");
  return { day: ist.getUTCDay(), time: `${hh}:${mm}` };
}

export interface ScheduleState {
  /** 0 = live/in-session now, 1 = upcoming today, 2 = finished earlier today, 3 = other weekday, 4 = unscheduled */
  bucket: 0 | 1 | 2 | 3 | 4;
  dayGap: number;
  start: string;
  slot: Slot | null;
  label: string;
}

/** Classifies a batch's slots relative to the current India day & time so classes sort automatically. */
export function scheduleOf(slots: Slot[] | undefined, now: Date = new Date(), isLive = false): ScheduleState {
  const list = slots ?? [];
  const { day, time } = indiaNow(now);
  const today = list.filter((s) => s.day === day).sort(byStart);

  const active = today.find((s) => s.start <= time && time < s.end);
  if (isLive || active) {
    const slot = active ?? today[0] ?? null;
    return { bucket: 0, dayGap: 0, start: slot?.start ?? "00:00", slot, label: slot ? `Now · ${span(slot)}` : "Live now" };
  }

  const upcoming = today.find((s) => s.start > time);
  if (upcoming) {
    return { bucket: 1, dayGap: 0, start: upcoming.start, slot: upcoming, label: `Today · ${span(upcoming)}` };
  }

  if (today.length) {
    const first = today[0]!;
    return { bucket: 2, dayGap: 0, start: first.start, slot: first, label: `Earlier · ${span(first)}` };
  }

  if (list.length) {
    let best: { gap: number; slot: Slot } | null = null;
    for (const s of list) {
      const gap = (s.day - day + 7) % 7 || 7;
      if (!best || gap < best.gap || (gap === best.gap && s.start < best.slot.start)) {
        best = { gap, slot: s };
      }
    }
    if (best) {
      const shortDay = WEEKDAYS.find((w) => w.n === best.slot.day)?.short ?? "";
      return { bucket: 3, dayGap: best.gap, start: best.slot.start, slot: best.slot, label: `${shortDay} · ${span(best.slot)}` };
    }
  }

  return { bucket: 4, dayGap: 99, start: "99:99", slot: null, label: "" };
}

/** Sorts classes automatically by current India day & time: live/now -> upcoming today -> earlier today -> next weekday -> unscheduled. */
export function sortBySchedule<T extends { name: string; slots?: Slot[]; live?: boolean }>(items: T[], now: Date = new Date()): T[] {
  return [...items]
    .map((item) => ({ item, sched: scheduleOf(item.slots, now, Boolean(item.live)) }))
    .sort((a, b) =>
      a.sched.bucket - b.sched.bucket ||
      a.sched.dayGap - b.sched.dayGap ||
      a.sched.start.localeCompare(b.sched.start) ||
      a.item.name.localeCompare(b.item.name),
    )
    .map((x) => x.item);
}

/**
 * Computes which unmarked enrolled students should receive automatic attendance marks
 * once a live class ends (or during historical backfill):
 * - Preserves all existing register marks (offline, online, present, late, absent, off).
 * - Recovers any online/tapped student from the session who wasn't shut out by the teacher.
 * - Marks every remaining unmarked enrolled student as "absent" whenever at least 1 student attended,
 *   skipping anyone currently writing an exam or who signed up after the class day.
 */
export function computeClassEndMarks({
  enrolledStudentIds,
  existingMarks,
  onlineStudentIds = [],
  tappedMarks = [],
  shutStudentIds = [],
  excludedStudentIds = [],
}: {
  enrolledStudentIds: readonly string[];
  existingMarks: readonly { student: string; mark: Mark }[];
  onlineStudentIds?: readonly string[];
  tappedMarks?: readonly { student: string; how: Here }[];
  shutStudentIds?: readonly string[];
  excludedStudentIds?: readonly string[];
}): { presentToAdd: { student: string; mark: Here }[]; absentToAdd: string[] } {
  const existingMap = new Map<string, Mark>(existingMarks.map((m) => [m.student, m.mark]));
  const shut = new Set(shutStudentIds);
  const excluded = new Set(excludedStudentIds);
  const enrolled = [...new Set(enrolledStudentIds)];
  const enrolledSet = new Set(enrolled);

  const presentToAdd: { student: string; mark: Here }[] = [];
  const willBeMarked = new Map<string, Mark>(existingMap);

  for (const t of tappedMarks) {
    if (!enrolledSet.has(t.student) || shut.has(t.student) || willBeMarked.has(t.student)) continue;
    presentToAdd.push({ student: t.student, mark: t.how });
    willBeMarked.set(t.student, t.how);
  }
  for (const sid of onlineStudentIds) {
    if (!enrolledSet.has(sid) || shut.has(sid) || willBeMarked.has(sid)) continue;
    presentToAdd.push({ student: sid, mark: "online" });
    willBeMarked.set(sid, "online");
  }

  let attendedCount = 0;
  for (const mark of willBeMarked.values()) {
    if (isAttended(mark)) attendedCount++;
  }
  // Safety guard: if 0 students attended (e.g. a teacher's empty mic-check session), don't mark everyone absent.
  if (attendedCount === 0) {
    return { presentToAdd: [], absentToAdd: [] };
  }

  const absentToAdd = enrolled.filter((sid) => !willBeMarked.has(sid) && !excluded.has(sid));
  return { presentToAdd, absentToAdd };
}
