import type { ReactNode } from "react";
import Link from "@/components/link";
import { Badge, Choices, cx, Meter, Panel, type Tone } from "@/components/ui";
import { LOW } from "@/lib/attendance";
import { plural } from "@/lib/format";
import type { AcademicStatus } from "@/lib/management-analytics";
import type { DateWindow } from "@/server/management-ops";

/** Marks under this are low. For attendance the line is `LOW`, the same one the attendance page draws. */
export const LOW_MARKS = 50;
/** "45 min" or "9.8 h". Totals of a whole institute drop the decimals. */
export const time = (minutes: number) => minutes < 60 ? `${Math.max(0, Math.round(minutes))} min` : `${(minutes >= 6000 ? Math.round(minutes / 60) : Math.round(minutes / 6) / 10).toLocaleString("en-IN")} h`;

/** "12 of 13" classes. Extra classes beyond the timings would read "20 of 1", so then only the number held is said. */
export const held = (x: { hasSchedule: boolean; conductedClasses: number; scheduledClasses: number }) => x.hasSchedule && x.conductedClasses <= x.scheduledClasses ? `${x.conductedClasses} of ${x.scheduledClasses}` : String(x.conductedClasses);
/** "of 15 h planned", when that is still true. */
export const planned = (x: { hasSchedule: boolean; conductedMinutes: number; scheduledMinutes: number }) => x.hasSchedule && x.conductedMinutes <= x.scheduledMinutes ? `of ${time(x.scheduledMinutes)} planned` : undefined;

const WINDOWS: DateWindow[] = [7, 30, 90];
/** Which days the numbers cover. `extra` stays in the address when the choice changes. */
export function WindowSwitch({ days, basePath, extra }: { days: DateWindow; basePath: string; extra?: Record<string, string | undefined> }) {
  const kept = Object.entries(extra ?? {}).filter((x): x is [string, string] => Boolean(x[1]));
  return <Choices label="Period" items={WINDOWS.map((d) => ({ href: `${basePath}?${new URLSearchParams([...kept, ["days", String(d)]])}`, label: `${d} days`, on: d === days }))} />;
}

/** How a number moved. With `days` it also says compared to what. */
export function Change({ value, unit = "point", days }: { value: number | null; unit?: string; days?: number }) {
  if (value === null) return null;
  const by = plural(Math.abs(value), unit);
  return <span className={cx("num text-sm", value < 0 ? "text-danger" : value > 0 ? "text-brand-strong" : "text-muted")}>{days ? value === 0 ? `Same as the ${days} days before` : `${by} ${value > 0 ? "up on" : "down on"} the ${days} days before` : value === 0 ? "No change" : `${value > 0 ? "Up" : "Down"} ${by}`}</span>;
}

const STATUS: Record<AcademicStatus, [string, Tone]> = { on_track: ["On track", "brand"], watch: ["Watch", "warn"], needs_attention: ["Needs attention", "danger"], no_data: ["No data yet", "neutral"] };
export const StatusBadge = ({ status }: { status: AcademicStatus }) => <Badge tone={STATUS[status][1]}>{STATUS[status][0]}</Badge>;

/** A share out of a hundred in a table or a list. Below `low` it turns red. A missing number says so, it is never a zero. */
export const Percent = ({ value, low = LOW, none = "None yet", sub }: { value: number | null; low?: number; none?: string; sub?: ReactNode }) => value === null ? <span className="text-sm text-muted">{none}</span> : (
  <span className="block whitespace-nowrap"><span className="flex items-center gap-2.5"><span className="w-12 shrink-0 max-md:hidden"><Meter value={value} tone={value < low ? "danger" : "brand"} label={`${value}%`} /></span><span className={cx("num font-semibold", value < low && "text-danger")}>{value}%</span></span>{sub && <span className="num block text-sm text-muted">{sub}</span>}</span>
);

export interface Stat { label: string; value: ReactNode; sub?: ReactNode; href?: string; /** Red, for a number somebody has to act on. */ bad?: boolean }
/** A few numbers side by side in one box, the way the teacher's home shows them. */
export function Stats({ items, className }: { items: Stat[]; className?: string }) {
  return (
    <Panel className={cx("grid grid-cols-2 gap-px overflow-hidden bg-line!", items.length % 3 === 0 && items.length % 4 ? "md:grid-cols-3" : "md:grid-cols-4", className)}>{items.map((s, i) => {
      const inner = <><span className={cx("num block leading-tight font-semibold break-words [font-stretch:112%]", typeof s.value === "string" && s.value.length > 8 ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl", s.bad && "text-danger")}>{s.value}</span><span className="mt-0.5 block font-medium">{s.label}</span>{s.sub && <span className="num block text-sm text-muted">{s.sub}</span>}</>;
      // An odd one at the end takes the whole row on a phone, so no empty square is left over.
      const cls = cx("block bg-surface p-4 sm:p-5", i === items.length - 1 && items.length % 2 === 1 && "max-md:col-span-2");
      return s.href ? <Link key={s.label} href={s.href} className={cx(cls, "transition-colors hover:bg-sunken")}>{inner}</Link> : <div key={s.label} className={cls}>{inner}</div>;
    })}</Panel>
  );
}

/** One number over time. Pointing at a bar names its day. A day without data keeps a thin grey line, so a gap never looks like a zero. */
export function Trend({ title, value, note, points, unit = "%", max = 100, empty }: { title: string; value: ReactNode; note?: ReactNode; points: { label: string; value: number | null }[]; unit?: string; max?: number; empty: string }) {
  const any = points.some((p) => p.value), last = points.length - 1;
  return (
    <Panel className="flex flex-col p-5">
      <h3 className="text-base!">{title}</h3>
      <p className="num mt-1 text-2xl font-semibold [font-stretch:112%]">{value}</p>
      <p className="min-h-6">{note}</p>
      {any ? <div className="mt-auto pt-8">
        <ol className={cx("flex h-28 items-end border-b border-line", last > 11 ? "gap-0.5 sm:gap-1" : "gap-1.5")}>{points.map((p, i) => (
          <li key={i} className="group relative flex h-full max-w-14 flex-1 items-end">
            <span role="img" aria-label={`${p.label}: ${p.value === null ? "no data" : `${p.value}${unit}`}`} className="flex size-full items-end"><span className={cx("grow-y block w-full rounded-t-sm transition-colors", p.value === null ? "bg-line" : "bg-brand-mid group-hover:bg-brand")} style={{ height: p.value === null ? "3px" : `${Math.min(100, Math.max((p.value / Math.max(max, 1)) * 100, 3))}%` }} /></span>
            <span aria-hidden className={cx("num pointer-events-none absolute bottom-full z-10 mb-1 w-max rounded-md bg-ink px-2 py-1 text-sm text-bg opacity-0 transition-opacity group-hover:opacity-100", i > last / 2 ? "right-0" : "left-0")}>{p.label}: {p.value === null ? "no data" : `${p.value}${unit}`}</span>
          </li>
        ))}</ol>
        <p className="num mt-2 flex justify-between text-sm text-muted"><span>{points[0]!.label}</span>{last > 0 && <span>{points[last]!.label}</span>}</p>
      </div> : <p className="mt-4 text-muted">{empty}</p>}
    </Panel>
  );
}

export interface Learning { classroomMinutes: number; codingMinutes: number; lectureMinutes: number; readingMinutes: number }
/** Where learning time went. Each source is counted once, so the four add up to the total. */
export function LearningTime({ of, className }: { of: Learning; className?: string }) {
  const parts: [string, number][] = [["In class", of.classroomMinutes], ["Coding labs", of.codingMinutes], ["Lectures", of.lectureMinutes], ["Reading notes", of.readingMinutes]], total = parts.reduce((n, [, m]) => n + m, 0);
  return <ul className={cx("space-y-4", className)}>{parts.map(([label, minutes]) => <li key={label}><p className="mb-1.5 flex justify-between gap-3"><span>{label}</span><span className="num font-semibold">{time(minutes)}</span></p><Meter value={total ? (minutes / total) * 100 : 0} label={`${label}: ${total ? Math.round((minutes / total) * 100) : 0}% of learning time`} /></li>)}</ul>;
}

/** "All teachers" at the end of a section's title. */
export const More = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="-my-2 inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 font-medium text-brand-strong hover:bg-brand-soft">{children}</Link>;
/** A name in a table that opens its own page. */
export const nameLink = "tap font-medium break-words hover:text-brand-strong hover:underline";
