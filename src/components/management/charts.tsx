import type { ReactNode } from "react";
import Link from "@/components/link";
import { cx } from "@/components/ui";
import { fmtHours, type AcademicStatus } from "@/lib/management-analytics";
import type { DateWindow } from "@/server/management-ops";

const WINDOWS: { days: DateWindow; label: string }[] = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
];

/** Clean segmented date-range switcher that preserves extra query params. */
export function WindowSwitch({
  days,
  basePath,
  extra,
}: {
  days: DateWindow;
  basePath: string;
  extra?: Record<string, string | undefined>;
}) {
  const hrefFor = (d: DateWindow) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(extra ?? {})) if (v) q.set(k, v);
    q.set("days", String(d));
    return `${basePath}?${q.toString()}`;
  };
  return (
    <div role="group" aria-label="Time window" className="inline-flex rounded-lg border border-line bg-sunken p-0.5 text-sm print:hidden">
      {WINDOWS.map((w) => {
        const active = w.days === days;
        return (
          <Link
            key={w.days}
            href={hrefFor(w.days)}
            className={cx(
              "rounded-md px-3 py-1.5 font-medium transition-colors",
              active ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink",
            )}
          >
            {w.label}
          </Link>
        );
      })}
    </div>
  );
}

/** Period-over-period delta indicator (e.g., +4 pts, -3 pts). */
export function DeltaTag({
  value,
  unit = " pts",
  higherIsBetter = true,
}: {
  value: number | null;
  unit?: string;
  higherIsBetter?: boolean;
}) {
  if (value === null) return <span className="text-xs text-muted">No prior baseline</span>;
  if (value === 0) return <span className="num text-xs text-muted">0{unit} vs prev</span>;
  const good = higherIsBetter ? value > 0 : value < 0;
  return (
    <span
      className={cx(
        "num inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium",
        good ? "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300" : "bg-danger-soft text-danger",
      )}
    >
      {value > 0 ? `+${value}` : value}
      {unit} vs prev
    </span>
  );
}

const STATUS_META: Record<AcademicStatus, { label: string; cls: string; dot: string }> = {
  on_track: {
    label: "On track",
    cls: "bg-teal-50 text-teal-700 border-teal-200/70 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60",
    dot: "bg-teal-600 dark:bg-teal-400",
  },
  watch: {
    label: "Watch",
    cls: "bg-warn-soft text-warn border-amber-200/70 dark:border-amber-800/60",
    dot: "bg-amber-500",
  },
  needs_attention: {
    label: "Needs attention",
    cls: "bg-danger-soft text-danger border-rose-200/70 dark:border-rose-900/60",
    dot: "bg-danger",
  },
  no_data: {
    label: "No data",
    cls: "bg-sunken text-muted border-line",
    dot: "bg-line-strong",
  },
};

export function AcademicStatusBadge({ status }: { status: AcademicStatus }) {
  const m = STATUS_META[status];
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", m.cls)}>
      <span className={cx("size-1.5 rounded-full", m.dot)} aria-hidden />
      {m.label}
    </span>
  );
}

/** Compact KPI card designed for instant scannability. */
export function KpiCard({
  label,
  value,
  sub,
  delta,
  href,
  accent,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  delta?: ReactNode;
  href?: string;
  accent?: "teal" | "danger" | "warn";
}) {
  const inner = (
    <div
      className={cx(
        "flex h-full flex-col justify-between rounded-xl border border-line bg-surface p-4 transition-colors",
        href && "hover:border-line-strong hover:bg-sunken/50",
        accent === "danger" && "border-rose-200/80 dark:border-rose-900/60",
        accent === "teal" && "border-teal-200/70 dark:border-teal-900/60",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium tracking-wide text-muted uppercase">{label}</p>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <p
          className={cx(
            "num text-2xl font-semibold tracking-tight",
            accent === "danger" && "text-danger",
            accent === "teal" && "text-teal-700 dark:text-teal-300",
          )}
        >
          {value}
        </p>
      </div>
      {(delta || sub) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          {delta}
          {sub && <span>{sub}</span>}
        </div>
      )}
    </div>
  );
  return href ? <Link href={href} className="block h-full">{inner}</Link> : inner;
}

/** Inline percentage with a slim, restrained progress bar (never fabricates missing values). */
export function MetricPct({
  value,
  warnAt = 75,
  dangerAt = 55,
  unavailable = "—",
}: {
  value: number | null;
  warnAt?: number;
  dangerAt?: number;
  unavailable?: string;
}) {
  if (value === null) return <span className="text-sm text-muted">{unavailable}</span>;
  const tone =
    value < dangerAt
      ? "bg-danger"
      : value < warnAt
        ? "bg-amber-500"
        : "bg-teal-600 dark:bg-teal-400";
  const textTone =
    value < dangerAt
      ? "text-danger"
      : value < warnAt
        ? "text-warn"
        : "text-ink";
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-line sm:inline-block" aria-hidden>
        <span className={cx("block h-full rounded-full", tone)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </span>
      <span className={cx("num text-sm font-medium", textTone)}>{value}%</span>
    </span>
  );
}

/** Minimal SVG bar trend chart for percentage or hours series, handling null gaps honestly. */
export function TrendChart({
  title,
  summary,
  delta,
  points,
  unit = "%",
  max = 100,
  color = "teal",
  emptyNote = "No recorded data in this period.",
}: {
  title: string;
  summary: string;
  delta?: ReactNode;
  points: { label: string; value: number | null }[];
  unit?: string;
  max?: number;
  color?: "teal" | "indigo" | "slate";
  emptyNote?: string;
}) {
  const valid = points.filter((p) => p.value !== null && p.value > 0);
  const effectiveMax = max || Math.max(1, ...valid.map((p) => p.value ?? 0));
  const fillCls =
    color === "teal"
      ? "fill-teal-600/85 hover:fill-teal-600 dark:fill-teal-400/85"
      : color === "indigo"
        ? "fill-brand/85 hover:fill-brand"
        : "fill-slate-500/80 hover:fill-slate-600";

  const w = 280;
  const h = 92;
  const padTop = 8;
  const padBottom = 18;
  const plotH = h - padTop - padBottom;
  const n = Math.max(1, points.length);
  const step = w / n;
  const barW = Math.max(8, Math.min(24, step * 0.56));

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium tracking-wide text-muted uppercase">{title}</p>
          <p className="num mt-1 text-xl font-semibold">{summary}</p>
        </div>
        {delta}
      </div>

      {valid.length === 0 ? (
        <div className="mt-4 flex h-[92px] items-center justify-center rounded-lg bg-sunken/70 px-3 text-center text-xs text-muted">
          {emptyNote}
        </div>
      ) : (
        <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 h-24 w-full overflow-visible" role="img" aria-label={`${title}: ${summary}`}>
          {/* Subtle reference lines at 50% and 100% */}
          <line x1={0} x2={w} y1={padTop} y2={padTop} className="stroke-line" strokeDasharray="2 3" strokeWidth={1} />
          <line x1={0} x2={w} y1={padTop + plotH / 2} y2={padTop + plotH / 2} className="stroke-line" strokeDasharray="2 3" strokeWidth={1} />
          <line x1={0} x2={w} y1={padTop + plotH} y2={padTop + plotH} className="stroke-line" strokeWidth={1} />

          {points.map((pt, i) => {
            const x = i * step + (step - barW) / 2;
            const val = pt.value;
            const barH = val !== null && val > 0 ? Math.max(3, Math.min(plotH, (val / effectiveMax) * plotH)) : 0;
            const y = padTop + plotH - barH;
            const showLabel = i === 0 || i === points.length - 1 || i === Math.floor(points.length / 2);
            return (
              <g key={`${pt.label}-${i}`}>
                <title>{`${pt.label}: ${val === null ? "No data" : `${val}${unit}`}`}</title>
                {barH > 0 ? (
                  <rect x={x} y={y} width={barW} height={barH} rx={3} className={cx("transition-colors", fillCls)} />
                ) : (
                  <rect x={x} y={padTop + plotH - 2} width={barW} height={2} rx={1} className="fill-line" />
                )}
                {showLabel && (
                  <text
                    x={i * step + step / 2}
                    y={h - 3}
                    textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
                    className="fill-muted text-[9px]"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}

/** Proportional breakdown bar separating Classroom, Coding Labs, Verified Lectures, and Reading without overlap. */
export function HoursBreakdownBar({
  classroomMinutes,
  codingMinutes,
  lectureMinutes,
  readingMinutes,
}: {
  classroomMinutes: number;
  codingMinutes: number;
  lectureMinutes: number;
  readingMinutes: number;
}) {
  const total = classroomMinutes + codingMinutes + lectureMinutes + readingMinutes;
  const parts = [
    { key: "classroom", label: "Classroom", minutes: classroomMinutes, bar: "bg-teal-600 dark:bg-teal-400", dot: "bg-teal-600 dark:bg-teal-400" },
    { key: "coding", label: "Coding labs", minutes: codingMinutes, bar: "bg-brand", dot: "bg-brand" },
    { key: "lectures", label: "Lectures", minutes: lectureMinutes, bar: "bg-sky-500", dot: "bg-sky-500" },
    { key: "reading", label: "Reading", minutes: readingMinutes, bar: "bg-slate-400", dot: "bg-slate-400" },
  ];

  return (
    <div>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-sunken">
        {total > 0 &&
          parts.map((p) => {
            const pct = (p.minutes / total) * 100;
            if (pct <= 0) return null;
            return <div key={p.key} className={p.bar} style={{ width: `${pct}%` }} title={`${p.label}: ${fmtHours(p.minutes)}`} />;
          })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted">
        {parts.map((p) => (
          <span key={p.key} className="inline-flex items-center gap-1.5">
            <span className={cx("size-2 rounded-full", p.dot)} aria-hidden />
            <span>{p.label}:</span>
            <strong className="num font-medium text-ink">{fmtHours(p.minutes)}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}

/** CodeCitadel-styled horizontal bar chart for teacher & subject score rankings. */
export function CitadelBarChart({
  items,
  max = 100,
  emptyText = "No graded data yet.",
}: {
  items: {
    id: string;
    label: string;
    sub?: string;
    value: number | null;
    valueText: string;
    href?: string;
    tone?: "brand" | "teal" | "warn" | "danger";
    lead?: ReactNode;
  }[];
  max?: number;
  emptyText?: string;
}) {
  if (!items.length) {
    return (
      <div className="flex min-h-36 items-center justify-center rounded-xl bg-sunken/70 p-4 text-center text-sm text-muted">
        {emptyText}
      </div>
    );
  }

  const barTone = {
    brand: "bg-gradient-to-r from-[#4f46e5] to-[#818cf8]",
    teal: "bg-gradient-to-r from-teal-600 to-teal-400",
    warn: "bg-gradient-to-r from-amber-500 to-amber-400",
    danger: "bg-gradient-to-r from-rose-600 to-rose-400",
  };

  return (
    <ul className="space-y-3.5">
      {items.map((item) => {
        const pct = item.value !== null && max > 0 ? Math.min(100, Math.max(4, Math.round((item.value / max) * 100))) : 0;
        const tone =
          item.tone ??
          (item.value === null
            ? "brand"
            : item.value < 50
              ? "danger"
              : item.value < 68
                ? "warn"
                : "brand");
        const content = (
          <div className="group space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                {item.lead}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink group-hover:text-brand-strong">{item.label}</p>
                  {item.sub && <p className="truncate text-xs text-muted">{item.sub}</p>}
                </div>
              </div>
              <span
                className={cx(
                  "num shrink-0 text-sm font-semibold",
                  tone === "danger"
                    ? "text-danger"
                    : tone === "warn"
                      ? "text-warn"
                      : tone === "teal"
                        ? "text-teal-700 dark:text-teal-400"
                        : "text-brand-strong",
                )}
              >
                {item.valueText}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-sunken">
              {item.value !== null ? (
                <div
                  className={cx("h-full rounded-full transition-all duration-500", barTone[tone])}
                  style={{ width: `${pct}%` }}
                />
              ) : (
                <div className="h-full w-0 rounded-full" />
              )}
            </div>
          </div>
        );

        return (
          <li key={item.id}>
            {item.href ? (
              <Link href={item.href} className="block rounded-xl p-1 -m-1 transition-colors hover:bg-sunken/60">
                {content}
              </Link>
            ) : (
              content
            )}
          </li>
        );
      })}
    </ul>
  );
}
