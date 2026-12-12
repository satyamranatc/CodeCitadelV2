import clsx from "clsx";
import { CalendarClock, ChevronRight } from "lucide-react";
import Link from "./link";
import type { ComponentProps, ReactNode } from "react";
import { dayParts, initials } from "@/lib/format";

export const cx = clsx;

/** A C built as a citadel wall: battlements on top, a gate that stays open, and steps leading in. */
export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="7.5" className="fill-brand" /><path d="M5 5h4.8v3h3.8V5h4.8v3h3.8V5H27v8H13v6h4.7v2.6h4.7v2.7H27V27H5z" className="fill-on-brand" />
    </svg>
  );
}

const VARIANT = {
  primary: "bg-brand text-on-brand hover:bg-brand-strong",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-sunken",
  quiet: "text-brand-strong hover:bg-brand-soft",
  danger: "border border-danger text-danger hover:bg-danger-soft",
};
export function buttonClass(variant: keyof typeof VARIANT = "primary", size: "md" | "sm" = "md", extra?: string) {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-[background-color,border-color,color,scale] duration-150 active:scale-[0.97] disabled:opacity-55 disabled:active:scale-100 [&_svg]:size-4 [&_svg]:shrink-0",
    size === "md" ? "min-h-11 px-4" : "min-h-9 px-3 text-[0.9375rem]", VARIANT[variant], extra,
  );
}
type BtnProps = { variant?: keyof typeof VARIANT; size?: "md" | "sm" };
export const Button = ({ variant, size, className, type = "button", ...p }: ComponentProps<"button"> & BtnProps) =>
  <button type={type} className={buttonClass(variant, size, className)} {...p} />;
export const LinkButton = ({ variant, size, className, ...p }: ComponentProps<typeof Link> & BtnProps) =>
  <Link className={buttonClass(variant, size, className as string)} {...p} />;

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  );
}
export const Check = ({ label, hint, ...p }: ComponentProps<"input"> & { label: string; hint?: string }) => (
  <label className="flex gap-3 py-1.5">
    <input type="checkbox" className="mt-1 size-4.5 shrink-0 accent-brand" {...p} />
    <span><span className="font-medium">{label}</span>{hint && <span className="block text-sm text-muted">{hint}</span>}</span>
  </label>
);

const TONE = { neutral: "bg-sunken text-muted", brand: "bg-brand-soft text-brand-strong", gold: "bg-gold-soft text-gold", warn: "bg-warn-soft text-warn", danger: "bg-danger-soft text-danger" };
export type Tone = keyof typeof TONE;
export const Badge = ({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) =>
  <span className={cx("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-sm font-medium whitespace-nowrap", TONE[tone])}>{children}</span>;
export const LiveDot = () => <span className="size-2 animate-[pulse-dot_1.6s_infinite] rounded-full bg-current" aria-hidden />;

const TINTS = ["#4f46e5", "#0284c7", "#b45309", "#059669", "#db2777", "#9333ea"];
/** Initials on a tint taken from the name, so the same person looks the same on every page. */
export function Avatar({ name, className = "size-9 text-sm" }: { name: string; className?: string }) {
  const tint = TINTS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length];
  return <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-full font-semibold", className)} style={{ background: `color-mix(in oklab, ${tint} 15%, var(--surface))`, color: `color-mix(in oklab, ${tint} 72%, var(--ink))` }}>{initials(name)}</span>;
}

/** Progress as a staircase: the mark of The Prime Step, and it reads at a glance in a list. */
export function Steps({ value, total, className = "h-8", label }: { value: number; total: number; className?: string; label?: string }) {
  const n = Math.min(Math.max(total, 1), 8), done = total > 0 && value >= total;
  // Any progress lights the first step, and the last one is saved for actually finishing.
  const filled = done ? n : value > 0 ? Math.min(Math.max(1, Math.round((value / total) * n)), n - 1) : 0;
  return (
    <svg viewBox={`0 0 ${n * 10} 40`} preserveAspectRatio="none" className={cx("shrink-0", className)} style={{ width: `${n * 0.7}rem` }} role="img" aria-label={label ?? `${value} of ${total} done`}>
      {Array.from({ length: n }, (_, i) => {
        const h = 8 + (32 * (i + 1)) / n;
        return <rect key={i} x={i * 10} y={40 - h} width={9} height={h} className={cx("grow-y", i < filled ? "fill-brand" : "fill-line")} style={{ animationDelay: `${i * 45}ms` }} />;
      })}
    </svg>
  );
}

export function PageHeader({ title, children, lead }: { title: string; children?: ReactNode; lead?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0"><h1 className="text-[1.75rem] break-words sm:text-[2rem]">{title}</h1>{lead && <p className="mt-1.5 max-w-[65ch] text-muted">{lead}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}
export const Panel = ({ className, ...p }: ComponentProps<"section">) => <section className={cx("rounded-2xl border border-line bg-surface", className)} {...p} />;
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-6 py-12 text-center">
      <svg viewBox="0 0 120 48" className="mx-auto mb-5 h-12" aria-hidden>{[14, 22, 30, 38, 46].map((h, i) => <path key={h} d={`M${i * 24} 48V${48 - h}h7v5h8v-5h7V48z`} className={cx("grow-y", i === 4 ? "fill-brand" : "fill-brand-pale")} style={{ animationDelay: `${i * 70}ms` }} />)}</svg>
      <h3 className="text-lg">{title}</h3>{children && <p className="mx-auto mt-1 max-w-[52ch] text-muted">{children}</p>}{action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
export const Meter = ({ value, tone = "brand", label }: { value: number; tone?: "brand" | "danger" | "gold"; label: string }) => (
  <span className="block h-2 w-full overflow-hidden rounded-full bg-line" role="img" aria-label={label}>
    <span className={cx("grow-x block h-full rounded-full", tone === "brand" ? "bg-brand" : tone === "gold" ? "bg-gold-mark" : "bg-danger")} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
  </span>
);
/** Facts set as a sentence-like row instead of a grid of stat cards. */
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-wrap gap-x-10 gap-y-4">
      {items.map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="num text-lg font-medium">{v}</dd></div>)}
    </dl>
  );
}
export const th = "px-4 py-2.5 text-left text-sm font-medium text-muted";
export const td = "px-4 py-3 align-middle";
/** `pin` keeps the first column in view while a wide table scrolls sideways on a phone. */
export const TableWrap = ({ children, pin }: { children: ReactNode; pin?: boolean }) => <div className={cx("relative overflow-x-auto overscroll-x-contain rounded-2xl border border-line bg-surface", pin && "max-sm:[&_tr>:first-child]:sticky max-sm:[&_tr>:first-child]:left-0 max-sm:[&_tr>:first-child]:z-10 max-sm:[&_tr>:first-child]:bg-surface")}><table className="w-full min-w-[36rem] border-collapse [&_tbody_tr]:border-t [&_tbody_tr]:border-line [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-sunken">{children}</table></div>;

/** A leaf from a wall calendar: the fastest way to see when something is. */
export function DateTile({ date, tone = "plain" }: { date: Date | string | null; tone?: "plain" | "brand" | "danger" }) {
  const d = date && dayParts(date);
  return (
    <span aria-hidden className={cx("grid size-12 shrink-0 place-content-center rounded-xl text-center leading-none", tone === "brand" ? "bg-brand text-on-brand" : tone === "danger" ? "bg-danger-soft text-danger" : "bg-sunken")}>
      {d ? <><span className="num text-lg font-semibold">{d.day}</span><span className={cx("mt-0.5 text-xs", tone === "plain" && "text-muted")}>{d.month}</span></> : <CalendarClock className="size-5" />}
    </span>
  );
}

/** One line in a list of things to open. */
export function Row({ href, lead, title, sub, end }: { href?: string; lead?: ReactNode; title: ReactNode; sub?: ReactNode; end?: ReactNode }) {
  const inner = <>{lead}<span className="min-w-0 flex-1"><span className="block font-medium break-words">{title}</span>{sub && <span className="block text-sm text-muted">{sub}</span>}</span>{end && <span className="shrink-0 text-right">{end}</span>}</>;
  const cls = "flex min-h-18 items-center gap-4 px-4 py-3 sm:px-5";
  return <li className="border-t border-line first:border-0">{href ? <Link href={href} className={cx(cls, "group transition-colors hover:bg-sunken")}>{inner}<ChevronRight aria-hidden className="size-4.5 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand max-sm:hidden" /></Link> : <div className={cls}>{inner}</div>}</li>;
}
export const List = ({ children }: { children: ReactNode }) => <Panel className="overflow-hidden"><ul>{children}</ul></Panel>;
export const Section = ({ title, end, children, className }: { title: ReactNode; end?: ReactNode; children: ReactNode; className?: string }) =>
  <section className={className}><div className="mb-4 flex min-h-9 items-center justify-between gap-4"><h2>{title}</h2>{end}</div>{children}</section>;

/** A score drawn as a circle that fills when the page opens. */
export function Ring({ value, className = "size-28", children }: { value: number; className?: string; children?: ReactNode }) {
  const v = Math.min(100, Math.max(0, value));
  return (
    <span className={cx("relative grid shrink-0 place-items-center", className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r="44" fill="none" strokeWidth="9" className="stroke-line" />
        {v > 0 && <circle cx="50" cy="50" r="44" fill="none" strokeWidth="9" strokeLinecap="round" pathLength={100} strokeDasharray={`${v} 100`} className="ring-fill stroke-brand" />}
      </svg>
      <span className="num relative text-center leading-tight">{children ?? <strong className="font-semibold">{Math.round(v)}%</strong>}</span>
    </span>
  );
}
