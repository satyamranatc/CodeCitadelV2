import clsx from "clsx";
import Link from "./link";
import type { ComponentProps, ReactNode } from "react";
import { initials } from "@/lib/format";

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
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors active:translate-y-px disabled:opacity-55 disabled:active:translate-y-0 [&_svg]:size-4 [&_svg]:shrink-0",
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

export function Avatar({ name, className = "size-9 text-sm" }: { name: string; className?: string }) {
  return <span aria-hidden className={cx("grid shrink-0 place-items-center rounded-full bg-brand-soft font-medium text-brand-strong", className)}>{initials(name)}</span>;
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
        return <rect key={i} x={i * 10} y={40 - h} width={9} height={h} className={i < filled ? "fill-brand" : "fill-line"} />;
      })}
    </svg>
  );
}

export function PageHeader({ title, children, lead }: { title: string; children?: ReactNode; lead?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0"><h1 className="break-words">{title}</h1>{lead && <p className="mt-1 max-w-[65ch] text-muted">{lead}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}
export const Panel = ({ className, ...p }: ComponentProps<"section">) => <section className={cx("rounded-xl border border-line bg-surface", className)} {...p} />;
export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl bg-sunken px-6 py-12">
      <h3>{title}</h3>{children && <p className="mt-1 max-w-[60ch] text-muted">{children}</p>}{action && <div className="mt-5">{action}</div>}
    </div>
  );
}
export const Meter = ({ value, tone = "brand", label }: { value: number; tone?: "brand" | "danger" | "gold"; label: string }) => (
  <span className="block h-2 w-full overflow-hidden rounded-sm bg-line" role="img" aria-label={label}>
    <span className={cx("block h-full", tone === "brand" ? "bg-brand" : tone === "gold" ? "bg-gold-mark" : "bg-danger")} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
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
export const TableWrap = ({ children, pin }: { children: ReactNode; pin?: boolean }) => <div className={cx("relative overflow-x-auto overscroll-x-contain rounded-xl border border-line bg-surface", pin && "max-sm:[&_tr>:first-child]:sticky max-sm:[&_tr>:first-child]:left-0 max-sm:[&_tr>:first-child]:z-10 max-sm:[&_tr>:first-child]:bg-surface")}><table className="w-full min-w-[36rem] border-collapse [&_tbody_tr]:border-t [&_tbody_tr]:border-line">{children}</table></div>;
