const TZ = "Asia/Kolkata";
type D = Date | string | number;
export const fmtDate = (d: D) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: TZ }).format(new Date(d));
export const fmtDay = (d: D) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: TZ }).format(new Date(d));
export const fmtDateTime = (d: D) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: TZ }).format(new Date(d));
export const fmtTime = (d: D) => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit", timeZone: TZ }).format(new Date(d));

export function fmtDuration(sec: number) {
  const s = Math.max(0, Math.round(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${m} min` : m ? `${m} min${s % 60 ? ` ${s % 60} s` : ""}` : `${s} s`;
}
export function fmtClock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000)), p = (n: number) => String(n).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}` : `${p(Math.floor(s / 60))}:${p(s % 60)}`;
}
/** datetime-local inputs have no timezone, so they are always read and written as India time. */
export const toLocalInput = (d?: D | null) => (d ? new Date(+new Date(d) + 5.5 * 3600_000).toISOString().slice(0, 16) : "");
export const fromLocalInput = (v: string) => new Date(`${v}:00+05:30`);
export const isPast = (d?: Date | string | null) => Boolean(d) && +new Date(d!) < Date.now();
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
export function youtubeId(url: string) {
  return url.match(/(?:youtu\.be\/|v=|embed\/|live\/|shorts\/)([\w-]{11})/)?.[1] ?? null;
}
export function dayParts(d: D) {
  const p = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", weekday: "short", timeZone: TZ }).formatToParts(new Date(d)), get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return { day: get("day"), month: get("month"), weekday: get("weekday") };
}
/** The date in India as yyyy-mm-dd, for comparing days. */
export const dayKey = (d: D) => toLocalInput(d).slice(0, 10);
export const hourInIndia = (at: Date | number = Date.now()) => new Date(+at + 5.5 * 3600_000).getUTCHours();
export function fmtAgo(d: D) {
  const s = Math.max(0, (Date.now() - +new Date(d)) / 1000);
  return s < 60 ? "now" : s < 3600 ? `${Math.floor(s / 60)} min` : s < 86400 ? `${Math.floor(s / 3600)} h` : s < 604800 ? `${Math.floor(s / 86400)} d` : fmtDay(d);
}
export const fmtTimeShort = (d: D) => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: TZ }).format(new Date(d));
/** When something is due, the way a person would say it. Days are counted in India. */
export function dueIn(d: D, now = Date.now()) {
  const days = Math.round((+new Date(dayKey(d)) - +new Date(dayKey(new Date(now)))) / 86_400_000), late = +new Date(d) < now, at = fmtTimeShort(d);
  if (late) return days === 0 ? `Was due today, ${at}` : days === -1 ? "Was due yesterday" : `Was due ${-days} days ago`;
  return days === 0 ? `Due today, ${at}` : days === 1 ? `Due tomorrow, ${at}` : days < 7 ? `Due in ${days} days` : `Due ${fmtDay(d)}`;
}
