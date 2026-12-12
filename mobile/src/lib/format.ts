/** All times are India time, whatever the phone is set to, so "due 9 pm" means the same to everyone. */
type D = string | number | Date;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const ist = (d: D) => new Date(+new Date(d) + 5.5 * 3600_000);
const two = (n: number) => String(n).padStart(2, "0");
export const parts = (d: D) => { const x = ist(d); return { day: x.getUTCDate(), month: MONTHS[x.getUTCMonth()]!, weekday: DAYS[x.getUTCDay()]! }; };
export const dayKey = (d: D) => ist(d).toISOString().slice(0, 10);
export const time = (d: D) => { const x = ist(d), h = x.getUTCHours(); return `${h % 12 || 12}:${two(x.getUTCMinutes())} ${h < 12 ? "am" : "pm"}`; };
export const day = (d: D) => { const p = parts(d); return `${p.day} ${p.month}`; };
export const date = (d: D) => `${day(d)} ${ist(d).getUTCFullYear()}`;
export const dateTime = (d: D) => `${day(d)}, ${time(d)}`;
export const localInput = (d: D) => ist(d).toISOString().slice(0, 16);
export const isPast = (d: string | null) => Boolean(d) && +new Date(d!) < Date.now();
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
export const first = (name: string) => name.split(" ")[0] ?? name;
export function ago(d: D) {
  const s = Math.max(0, (Date.now() - +new Date(d)) / 1000);
  return s < 60 ? "now" : s < 3600 ? `${Math.floor(s / 60)} min` : s < 86400 ? `${Math.floor(s / 3600)} h` : s < 604800 ? `${Math.floor(s / 86400)} d` : day(d);
}
export function clock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}` : `${two(Math.floor(s / 60))}:${two(s % 60)}`;
}
export function duration(sec: number) {
  const s = Math.max(0, Math.round(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${m} min` : m ? `${m} min` : `${s} s`;
}
export const greeting = () => { const h = ist(Date.now()).getUTCHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
