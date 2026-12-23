import { addDays, isDay, slotsOn, type Slot } from "./attendance";

/** What management chose on the attendance page. It all lives in the address, so a view can be shared and Back undoes a choice. No database in here. */
export const PERIODS = [{ days: 1, label: "Today" }, { days: 7, label: "7 days" }, { days: 30, label: "30 days" }, { days: 90, label: "90 days" }] as const;
export const VIEWS = ["students", "classes", "teachers", "unmarked"] as const;
export type View = (typeof VIEWS)[number];
/** `call` and `absent` narrow the students, `low` narrows the classes. */
export type Status = "" | "call" | "absent" | "low";
const STATUS: Record<View, Status[]> = { students: ["call", "absent"], classes: ["low"], teachers: [], unmarked: [] };
const USUAL = 30;

export interface AttendanceView { days: number; /** One date that isn't today, or "". */ day: string; teacher: string; cls: string; q: string; view: View; status: Status; page: number }
type Params = Record<string, string | string[] | undefined>;

/** Reads the address. Anything unknown falls back to the usual page instead of breaking it. */
export function readView(sp: Params, today: string): AttendanceView {
  const one = (k: string) => { const v = sp[k]; return typeof v === "string" ? v.trim() : ""; };
  const asked = one("day"), day = isDay(asked) && asked < today && asked >= oldest(today) ? asked : "";
  const days = day || asked === today ? 1 : PERIODS.find((p) => String(p.days) === one("days"))?.days ?? USUAL, view = VIEWS.find((v) => v === one("view")) ?? "students";
  const status = STATUS[view].find((s) => s === one("status")) ?? "";
  // One day can't show who keeps staying away, so that choice doesn't exist there.
  return { days, day, view, status: days === 1 && status === "call" ? "" : status, teacher: one("teacher"), cls: one("class"), q: one("q").slice(0, 80), page: Math.max(1, Math.min(500, Math.floor(Number(one("page"))) || 1)) };
}
export const oldest = (today: string) => addDays(today, 1 - 90);

/** The page as it is now with something changed. Any change starts again at the first page. */
export function viewUrl(now: AttendanceView, change: Partial<AttendanceView> = {}) {
  const v = { ...now, page: 1, ...change }, q = new URLSearchParams();
  if (v.day) q.set("day", v.day); else if (v.days !== USUAL) q.set("days", String(v.days));
  if (v.teacher) q.set("teacher", v.teacher);
  if (v.cls) q.set("class", v.cls);
  if (v.q) q.set("q", v.q);
  if (v.view !== "students") q.set("view", v.view);
  if (v.status && STATUS[v.view].includes(v.status)) q.set("status", v.status);
  if (v.page > 1) q.set("page", String(v.page));
  return q.size ? `/attendance?${q}` : "/attendance";
}
export const isNarrowed = (v: AttendanceView) => Boolean(v.day || v.days !== USUAL || v.teacher || v.cls || v.q || v.status);

/** The first and last day looked at. */
export const rangeOf = (v: Pick<AttendanceView, "days" | "day">, today: string) => ({ from: v.day || addDays(today, 1 - v.days), to: v.day || today });

/**
 * The days a class should have met, by its timetable, with nothing saved: no marks, and no "there was no class" either.
 * `since` is the day the class was made. Today counts once a class of it is over.
 */
export function unmarkedDays(slots: Slot[] | undefined, at: { from: string; to: string; since: string; today: string; time: string }, saved: (day: string) => boolean) {
  const out: string[] = [];
  if (!slots?.length) return out;
  for (let d = at.from > at.since ? at.from : at.since; d <= at.to && d <= at.today; d = addDays(d, 1)) {
    const met = slotsOn(slots, d);
    if (met.length && !saved(d) && (d < at.today || met.some((s) => s.end <= at.time))) out.push(d);
  }
  return out;
}
