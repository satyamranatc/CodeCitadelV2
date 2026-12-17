import clsx from "clsx";
import { CalendarClock, ChevronRight } from "./icons";
import Link from "./link";
import { Photo } from "./photo";
import type { ComponentProps, ReactNode } from "react";
import { dayParts, initials } from "@/lib/format";

export const cx = clsx;

/** A C built as a citadel wall: battlements on top, a gate that stays open, and steps leading in. */
const C = "M22.48 9.44A9.8 9.8 0 1 0 22.48 22.56L18.92 19.35A5 5 0 1 1 18.92 12.65Z", BLOCK = "M20.4 13.6h4.8v4.8h-4.8z";
/** The app icon: a C with one block in its opening, the same block that dots the i in the wordmark. */
export function Logo({ className = "size-8" }: { className?: string }) {
  return <svg viewBox="0 0 32 32" className={className} aria-hidden><rect width="32" height="32" rx="7.5" className="fill-brand" /><path d={C} className="fill-on-brand" /><path d={BLOCK} className="fill-on-brand" opacity={0.72} /></svg>;
}
const WORD = "M12.4 0.62Q6.94 0.62 4.24 -1.96Q1.56 -4.52 1.56 -9.22V-10.38Q1.56 -14.96 4.24 -17.52Q6.94 -20.08 12.36 -20.08Q13.86 -20.08 15.18 -19.86Q16.48 -19.64 17.56 -19.26Q18.64 -18.9 19.44 -18.48L19.98 -13.56Q18.7 -14.26 17.1 -14.74Q15.5 -15.22 13.46 -15.22Q10.44 -15.22 9.02 -13.96Q7.6 -12.7 7.6 -10.34V-9.32Q7.6 -6.92 9.1 -5.62Q10.58 -4.32 13.62 -4.32Q15.62 -4.32 17.2 -4.78Q18.78 -5.24 20.18 -5.94L19.66 -1.02Q18.4 -0.34 16.54 0.14Q14.7 0.62 12.4 0.62ZM33.7 0.64Q28.26 0.64 25.4 -1.86Q22.56 -4.36 22.56 -8.98V-10.42Q22.56 -15.04 25.4 -17.56Q28.26 -20.08 33.7 -20.08Q39.16 -20.08 42.02 -17.56Q44.86 -15.04 44.86 -10.42V-8.98Q44.86 -4.36 42.02 -1.86Q39.16 0.64 33.7 0.64ZM33.7 -4.06Q36.18 -4.06 37.5 -5.3Q38.84 -6.54 38.84 -8.88V-10.52Q38.84 -12.88 37.52 -14.14Q36.18 -15.38 33.7 -15.38Q31.24 -15.38 29.92 -14.14Q28.58 -12.88 28.58 -10.52V-8.88Q28.58 -6.54 29.92 -5.3Q31.24 -4.06 33.7 -4.06ZM56.22 0.54Q52.1 0.54 49.84 -1.86Q47.56 -4.28 47.56 -8.98V-10.34Q47.56 -15.08 49.86 -17.52Q52.16 -19.96 56.38 -19.96Q58.56 -19.96 60.06 -19.32Q61.58 -18.7 62.5 -17.54Q63.42 -16.38 63.78 -14.78H65.54L63.98 -10.54Q63.92 -12.04 63.26 -13.08Q62.6 -14.12 61.42 -14.66Q60.24 -15.18 58.58 -15.18Q56.22 -15.18 54.92 -14.02Q53.6 -12.84 53.6 -10.56V-9Q53.6 -6.74 54.9 -5.56Q56.18 -4.38 58.56 -4.38Q59.96 -4.38 61.08 -4.84Q62.2 -5.3 62.98 -6.1Q63.76 -6.88 64.12 -7.9L65.68 -4.62H63.84Q63.52 -3.2 62.62 -2.02Q61.72 -0.84 60.14 -0.16Q58.58 0.54 56.22 0.54ZM63.88 0 64.08 -5.32 63.98 -6.52V-13.24L64 -14.14L63.9 -19.76V-26.36H69.86V0ZM85.1 0.62Q79.18 0.62 76.3 -1.88Q73.42 -4.4 73.42 -9.1V-10.34Q73.42 -15 76.16 -17.54Q78.92 -20.08 84.1 -20.08Q87.62 -20.08 89.96 -18.96Q92.32 -17.86 93.5 -15.82Q94.68 -13.78 94.68 -11V-10.6Q94.68 -9.9 94.62 -9.18Q94.56 -8.46 94.44 -7.9H88.96Q89.06 -8.78 89.08 -9.68Q89.12 -10.6 89.12 -11.3Q89.12 -12.7 88.58 -13.68Q88.02 -14.66 86.92 -15.18Q85.8 -15.7 84.1 -15.7Q81.58 -15.7 80.36 -14.52Q79.14 -13.32 79.14 -11.22V-10.08L79.16 -9.54V-8.36Q79.16 -7.5 79.46 -6.72Q79.76 -5.94 80.52 -5.32Q81.28 -4.7 82.64 -4.34Q84 -4 86.14 -4Q88.34 -4 90.4 -4.44Q92.44 -4.88 94.34 -5.66L93.78 -1.2Q92.16 -0.34 89.98 0.14Q87.8 0.62 85.1 0.62ZM76.32 -7.9V-11.58H93.28V-7.9ZM108.1 0.62Q102.64 0.62 99.94 -1.96Q97.26 -4.52 97.26 -9.22V-10.38Q97.26 -14.96 99.94 -17.52Q102.64 -20.08 108.06 -20.08Q109.56 -20.08 110.88 -19.86Q112.18 -19.64 113.26 -19.26Q114.34 -18.9 115.14 -18.48L115.68 -13.56Q114.4 -14.26 112.8 -14.74Q111.2 -15.22 109.16 -15.22Q106.14 -15.22 104.72 -13.96Q103.3 -12.7 103.3 -10.34V-9.32Q103.3 -6.92 104.8 -5.62Q106.28 -4.32 109.32 -4.32Q111.32 -4.32 112.9 -4.78Q114.48 -5.24 115.88 -5.94L115.36 -1.02Q114.1 -0.34 112.24 0.14Q110.4 0.62 108.1 0.62ZM119.2 0V-19.4H125.18V0ZM138.62 0.5Q135.6 0.5 133.84 -0.38Q132.08 -1.24 131.32 -2.98Q130.58 -4.72 130.58 -7.28V-16.8H136.52V-8.06Q136.52 -6.24 137.38 -5.38Q138.22 -4.54 140.52 -4.54Q141.8 -4.54 143.1 -4.82Q144.38 -5.1 145.4 -5.56L144.84 -0.68Q143.64 -0.12 142.06 0.18Q140.46 0.5 138.62 0.5ZM127.36 -14.62V-19.26H145.28L144.7 -14.62ZM130.68 -18.8 130.66 -24.18 136.58 -24.68 136.38 -18.8ZM161.82 0 162.02 -5.18 161.92 -5.84V-10.98L161.9 -11.84Q161.9 -13.64 160.64 -14.52Q159.4 -15.42 156.64 -15.42Q154.2 -15.42 152.1 -14.84Q149.98 -14.26 148.14 -13.52L148.7 -18.08Q149.78 -18.58 151.14 -19.02Q152.5 -19.46 154.12 -19.72Q155.76 -20 157.66 -20Q160.6 -20 162.56 -19.34Q164.52 -18.68 165.66 -17.5Q166.78 -16.32 167.28 -14.74Q167.76 -13.18 167.76 -11.34V0ZM154.1 0.54Q150.7 0.54 148.88 -0.96Q147.08 -2.44 147.08 -5.16V-5.52Q147.08 -8.6 149.22 -9.96Q151.38 -11.34 155.72 -11.76L162.38 -12.4L162.58 -8.92L156.34 -8.26Q154.44 -8.06 153.68 -7.58Q152.92 -7.08 152.92 -6.06V-5.94Q152.92 -4.98 153.68 -4.44Q154.44 -3.9 156.08 -3.9Q157.72 -3.9 158.92 -4.36Q160.12 -4.8 160.9 -5.56Q161.66 -6.3 162 -7.18L162.94 -4.5H161.8Q161.44 -3.1 160.58 -1.96Q159.72 -0.82 158.16 -0.14Q156.6 0.54 154.1 0.54ZM179.7 0.54Q175.58 0.54 173.32 -1.86Q171.04 -4.28 171.04 -8.98V-10.34Q171.04 -15.08 173.34 -17.52Q175.64 -19.96 179.86 -19.96Q182.04 -19.96 183.54 -19.32Q185.06 -18.7 185.98 -17.54Q186.9 -16.38 187.26 -14.78H189.02L187.46 -10.54Q187.4 -12.04 186.74 -13.08Q186.08 -14.12 184.9 -14.66Q183.72 -15.18 182.06 -15.18Q179.7 -15.18 178.4 -14.02Q177.08 -12.84 177.08 -10.56V-9Q177.08 -6.74 178.38 -5.56Q179.66 -4.38 182.04 -4.38Q183.44 -4.38 184.56 -4.84Q185.68 -5.3 186.46 -6.1Q187.24 -6.88 187.6 -7.9L189.16 -4.62H187.32Q187 -3.2 186.1 -2.02Q185.2 -0.84 183.62 -0.16Q182.06 0.54 179.7 0.54ZM187.36 0 187.56 -5.32 187.46 -6.52V-13.24L187.48 -14.14L187.38 -19.76V-26.36H193.34V0ZM208.58 0.62Q202.66 0.62 199.78 -1.88Q196.9 -4.4 196.9 -9.1V-10.34Q196.9 -15 199.64 -17.54Q202.4 -20.08 207.58 -20.08Q211.1 -20.08 213.44 -18.96Q215.8 -17.86 216.98 -15.82Q218.16 -13.78 218.16 -11V-10.6Q218.16 -9.9 218.1 -9.18Q218.04 -8.46 217.92 -7.9H212.44Q212.54 -8.78 212.56 -9.68Q212.6 -10.6 212.6 -11.3Q212.6 -12.7 212.06 -13.68Q211.5 -14.66 210.4 -15.18Q209.28 -15.7 207.58 -15.7Q205.06 -15.7 203.84 -14.52Q202.62 -13.32 202.62 -11.22V-10.08L202.64 -9.54V-8.36Q202.64 -7.5 202.94 -6.72Q203.24 -5.94 204 -5.32Q204.76 -4.7 206.12 -4.34Q207.48 -4 209.62 -4Q211.82 -4 213.88 -4.44Q215.92 -4.88 217.82 -5.66L217.26 -1.2Q215.64 -0.34 213.46 0.14Q211.28 0.62 208.58 0.62ZM199.8 -7.9V-11.58H216.76V-7.9ZM221.68 0V-26.36H227.68V0Z";
/** The name as it is always drawn. Size it by height. */
export function Wordmark({ className = "h-5" }: { className?: string }) {
  return <svg viewBox="1.56 -27.70 226.13 28.22" className={cx("w-auto shrink-0", className)} role="img" aria-label="CodeCitadel"><path d={WORD} fill="currentColor" /><path d="M119.02 -27.7h6.34v6.34h-6.34z" className="fill-brand" /></svg>;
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
/** Their photo, or initials on a tint taken from the name. The initials stay underneath, so a photo that fails to load leaves no gap. */
export function Avatar({ name, photo, className = "size-9 text-sm" }: { name: string; photo?: string; className?: string }) {
  const tint = TINTS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length];
  return <span aria-hidden className={cx("relative grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold", className)} style={{ background: `color-mix(in oklab, ${tint} 15%, var(--surface))`, color: `color-mix(in oklab, ${tint} 72%, var(--ink))` }}>{initials(name)}{photo && <Photo src={photo} />}</span>;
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

/** `art` is the little character that belongs to the page, the same one wherever the page is mentioned. */
export function PageHeader({ title, children, lead, art }: { title: string; children?: ReactNode; lead?: ReactNode; art?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className={cx("min-w-0", art && "flex items-center gap-3 sm:gap-5")}>{art && <span aria-hidden className="size-14 shrink-0 sm:size-18 print:hidden [&>svg]:size-full">{art}</span>}<div className="min-w-0"><h1 className="text-[1.75rem] break-words sm:text-[2rem]">{title}</h1>{lead && <p className="mt-1.5 max-w-[65ch] text-muted">{lead}</p>}</div></div>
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
export function Row({ href, lead, title, sub, end, aside }: { href?: string; lead?: ReactNode; title: ReactNode; sub?: ReactNode; end?: ReactNode; aside?: ReactNode }) {
  const inner = <>{lead}<span className="min-w-0 flex-1"><span className="block font-medium break-words">{title}</span>{sub && <span className="block text-sm text-muted">{sub}</span>}</span>{end && <span className="shrink-0 text-right">{end}</span>}</>;
  const cls = "flex min-h-18 items-center gap-4 px-4 py-3 sm:px-5";
  const body = href ? <Link href={href} className={cx(cls, "group min-w-0 flex-1 transition-colors hover:bg-sunken")}>{inner}<ChevronRight aria-hidden className="size-4.5 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand max-sm:hidden" /></Link> : <div className={cx(cls, "min-w-0 flex-1")}>{inner}</div>;
  return <li className={cx("border-t border-line first:border-0", aside && "flex items-center")}>{body}{aside && <div className="shrink-0 pr-2.5 sm:pr-3.5">{aside}</div>}</li>;
}
export const List = ({ children, className }: { children: ReactNode; className?: string }) => <Panel className={cx("overflow-hidden", className)}><ul>{children}</ul></Panel>;
export const Section = ({ title, end, children, className }: { title: ReactNode; end?: ReactNode; children: ReactNode; className?: string }) =>
  <section className={className}><div className="mb-4 flex min-h-9 items-center justify-between gap-4"><h2>{title}</h2>{end}</div>{children}</section>;

/** Long lists of people begin with this many. All of them at once made a page of 800 KB that nobody reads to the end. */
export const FIRST = 40;
/** `href` is the page as it is now; this adds the rest to it. */
export const ShowAll = ({ n, href }: { n: number; href: string }) => n > FIRST && <p className="mt-4 text-center"><Link href={`${href.replace(/\?$/, "")}${/\?./.test(href) ? "&" : "?"}all=1`} scroll={false} className={buttonClass("secondary")}>Show all {n} students</Link></p>;

/** A few choices that change what a page shows. They are links, so a choice can be shared and Back undoes it. */
export const Choices = ({ label, items }: { label: string; items: { href: string; label: ReactNode; on: boolean }[] }) => (
  <nav aria-label={label} className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-sunken p-1 [scrollbar-width:none]">{items.map((i) => <Link key={i.href} href={i.href} scroll={false} aria-current={i.on ? "true" : undefined} className={cx("inline-flex min-h-10 shrink-0 items-center rounded-lg px-3.5 font-medium whitespace-nowrap transition-colors", i.on ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>{i.label}</Link>)}</nav>
);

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
