"use client";
import { useState } from "react";
import Link from "@/components/link";
import { cx } from "@/components/ui";
import type { EnhancedStudentReportRow, ExamAnalyticsSummary, TimeBucket } from "@/lib/exam-report-analytics";
import { fmtDate, fmtDuration, plural } from "@/lib/format";
import type { HistoricalExamPoint } from "@/lib/teacher-exam-intelligence";

/** Marks distribution bar chart across 5 percentage brackets with interactive tooltips and pass-threshold context. */
export function ScoreDistributionChart({
  distribution,
  students,
  summary,
  passingPercent,
}: {
  distribution: { label: string; count: number; percent: number }[];
  students: EnhancedStudentReportRow[];
  summary: ExamAnalyticsSummary;
  passingPercent: number | null;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxCount = Math.max(1, ...distribution.map((d) => d.count));

  const namesByBucket = distribution.map((_, idx) => {
    const min = idx * 20;
    const max = idx === 4 ? 100 : min + 19;
    return students
      .filter(
        (s) =>
          (s.status === "passed" || s.status === "failed") &&
          s.percentage !== null &&
          s.percentage >= min &&
          s.percentage <= max,
      )
      .map((s) => `${s.name} (${s.percentage}%)`);
  });

  if (summary.gradedCount === 0) {
    return (
      <div className="flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-sunken/50 px-4 text-center">
        <p className="text-sm font-medium text-ink">No graded distribution yet</p>
        <p className="mt-1 max-w-xs text-xs text-muted">
          Score brackets populate once submitted papers are evaluated.
        </p>
      </div>
    );
  }

  const activeNames = hovered !== null ? namesByBucket[hovered] ?? [] : [];
  const activeBucket = hovered !== null ? distribution[hovered] : null;

  return (
    <div className="flex flex-col">
      {/* Subtle stat legend */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>
          Denominator: <strong className="font-semibold text-ink">{summary.gradedCount} graded</strong>
          {summary.pendingReviewCount > 0 && ` (${summary.pendingReviewCount} pending excluded)`}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {summary.avgScore !== null && (
            <span>
              Avg <strong className="num font-semibold text-ink">{summary.avgScore}%</strong>
            </span>
          )}
          {summary.medianScore !== null && (
            <span>
              Median <strong className="num font-semibold text-ink">{summary.medianScore}%</strong>
            </span>
          )}
          {passingPercent !== null && (
            <span>
              Pass <strong className="num font-semibold text-teal-700 dark:text-teal-400">≥{passingPercent}%</strong>
            </span>
          )}
        </div>
      </div>

      {/* Interactive bars */}
      <ol className="grid grid-cols-5 gap-2.5 sm:gap-3.5" aria-label="Marks distribution by percentage bracket">
        {distribution.map((bucket, idx) => {
          const isHot = hovered === idx;
          const lowerBound = idx * 20;
          const isPassingBracket = passingPercent !== null && lowerBound + 19 >= passingPercent;
          const barHeight = bucket.count > 0 ? Math.max(10, Math.round((bucket.count / maxCount) * 100)) : 0;

          return (
            <li
              key={bucket.label}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(idx)}
              onBlur={() => setHovered(null)}
              tabIndex={0}
              aria-label={`${bucket.label}%: ${plural(bucket.count, "student")} (${bucket.percent}%)`}
              className="group flex cursor-default flex-col items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40"
            >
              <div className="relative flex h-40 w-full flex-col justify-end border-b border-line pb-0.5">
                <span
                  className={cx(
                    "num mb-1.5 text-center text-xs font-semibold transition-colors",
                    bucket.count === 0 ? "text-muted/60" : isHot ? "text-teal-700 dark:text-teal-300" : "text-ink",
                  )}
                >
                  {bucket.count}
                </span>
                {bucket.count > 0 ? (
                  <div
                    className={cx(
                      "grow-y mx-auto w-full max-w-12 rounded-t-md transition-all duration-200",
                      isPassingBracket
                        ? isHot
                          ? "bg-teal-600 dark:bg-teal-400"
                          : "bg-teal-600/80 dark:bg-teal-500/80"
                        : isHot
                          ? "bg-slate-600 dark:bg-slate-400"
                          : "bg-slate-300 dark:bg-slate-600",
                    )}
                    style={{ height: `${barHeight * 0.78}%` }}
                  />
                ) : (
                  <div className="mx-auto h-0.5 w-8 rounded bg-line" />
                )}
              </div>
              <span className="num mt-2 text-xs font-medium text-muted">{bucket.label}%</span>
              <span className="num text-[11px] text-muted/80">{bucket.percent}%</span>
            </li>
          );
        })}
      </ol>

      {/* Stable contextual detail bar (no layout jump!) */}
      <div className="mt-3.5 min-h-10 rounded-lg border border-line bg-sunken/70 px-3 py-2 text-xs">
        {activeBucket ? (
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold text-ink">
              {activeBucket.label}% bracket · {plural(activeBucket.count, "student")} ({activeBucket.percent}%)
            </span>
            <span className="truncate text-muted">
              {activeNames.length
                ? activeNames.slice(0, 4).join(", ") + (activeNames.length > 4 ? ` +${activeNames.length - 4} more` : "")
                : "No students in this bracket"}
            </span>
          </div>
        ) : (
          <span className="text-muted">
            Hover or focus any bracket to inspect exact percentages and student names. Teal bars indicate pass-range brackets.
          </span>
        )}
      </div>
    </div>
  );
}

/** Pass / Fail & Participation Donut Chart with clear legend and exact denominators. */
export function PassParticipationDonut({ summary }: { summary: ExamAnalyticsSummary }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const segments = [
    { id: "passed", label: "Passed", count: summary.passCount, color: "#0d9488" },
    { id: "failed", label: "Did not pass", count: summary.failCount, color: "#e11d48" },
    { id: "pending", label: "Pending evaluation", count: summary.pendingReviewCount, color: "#d97706" },
    { id: "writing", label: "In progress", count: summary.inProgressCount, color: "#6366f1" },
    { id: "absent", label: "Did not participate", count: summary.notTakenCount, color: "#cbd5e1" },
  ].filter((s) => s.count > 0);

  const total = segments.reduce((sum, s) => sum + s.count, 0);
  if (total === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-line bg-sunken/50 text-xs text-muted">
        Participation breakdown appears once students are enrolled or submit.
      </div>
    );
  }

  const r = 44;
  const circ = 2 * Math.PI * r;
  const arcs = segments.reduce<{ seg: (typeof segments)[number]; dash: number; offset: number }[]>((acc, seg) => {
    const prevSum = acc.reduce((sum, a) => sum + a.dash, 0);
    const dash = (seg.count / total) * circ;
    acc.push({ seg, dash, offset: prevSum });
    return acc;
  }, []);

  const active = segments.find((s) => s.id === hovered);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative size-32 shrink-0">
        <svg viewBox="0 0 112 112" className="size-full -rotate-90" role="img" aria-label={`Pass rate ${summary.passRate ?? 0}%`}>
          <circle cx="56" cy="56" r={r} fill="none" stroke="currentColor" strokeWidth="14" className="text-sunken" />
          {arcs.map(({ seg, dash, offset }) => (
            <circle
              key={seg.id}
              cx="56"
              cy="56"
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth={hovered === seg.id ? 16 : 14}
              strokeDasharray={`${Math.max(0, dash - 1.5)} ${circ}`}
              strokeDashoffset={-offset}
              className="cursor-pointer transition-all duration-200"
              onMouseEnter={() => setHovered(seg.id)}
              onMouseLeave={() => setHovered(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="num text-xl font-semibold text-ink">
            {active ? active.count : summary.passRate !== null ? `${summary.passRate}%` : "—"}
          </span>
          <span className="max-w-18 truncate text-[11px] text-muted">
            {active ? active.label : "Pass rate"}
          </span>
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 space-y-2">
        {segments.map((seg) => {
          const pct = Math.round((seg.count / total) * 100);
          return (
            <li
              key={seg.id}
              onMouseEnter={() => setHovered(seg.id)}
              onMouseLeave={() => setHovered(null)}
              className={cx(
                "flex items-center justify-between gap-3 rounded-lg px-2 py-1 text-sm transition-colors",
                hovered === seg.id && "bg-sunken",
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: seg.color }} />
                <span className="truncate text-ink">{seg.label}</span>
              </span>
              <span className="num shrink-0 font-medium text-ink">
                {seg.count} <span className="font-normal text-muted">({pct}%)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Completion Time Distribution horizontal bars with clear pacing context. */
export function CompletionTimeChart({
  buckets,
  durationMin,
  avgSeconds,
}: {
  buckets: TimeBucket[];
  durationMin: number;
  avgSeconds: number | null;
}) {
  if (avgSeconds === null) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-line bg-sunken/50 text-xs text-muted">
        Completion time data appears once students submit.
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-muted">
        <span>
          Avg completion: <strong className="num font-semibold text-ink">{fmtDuration(avgSeconds)}</strong> of {durationMin} min
        </span>
        <span className="num">{Math.round((avgSeconds / (durationMin * 60)) * 100)}% of allotted time</span>
      </div>
      <ul className="space-y-3">
        {buckets.map((b) => (
          <li key={b.label}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
              <span className="font-medium text-ink">
                {b.label} <span className="font-normal text-muted">({b.rangeText})</span>
              </span>
              <span className="num font-semibold text-ink">
                {b.count} <span className="font-normal text-muted">({b.percent}%)</span>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-sunken">
              <div
                className="grow-x h-full rounded-full bg-slate-700/80 dark:bg-slate-300/80"
                style={{ width: `${Math.max(b.count ? 4 : 0, b.percent)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Score % vs. Completion Time scatter plot — helps teachers spot rushed low scores vs. mastery. */
export function ScoreVsTimeScatter({
  students,
  durationMin,
  passingPercent,
  avgTimeSeconds,
}: {
  students: EnhancedStudentReportRow[];
  durationMin: number;
  passingPercent: number | null;
  avgTimeSeconds: number | null;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const points = students.filter(
    (s) =>
      (s.status === "passed" || s.status === "failed") &&
      s.percentage !== null &&
      s.timeTaken > 0,
  );

  if (points.length < 2) {
    return (
      <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-sunken/50 px-4 text-center">
        <p className="text-sm font-medium text-ink">Not enough timed submissions yet</p>
        <p className="mt-1 text-xs text-muted">
          Score vs. time patterns appear once at least 2 graded papers have completion times.
        </p>
      </div>
    );
  }

  const maxSec = Math.max(durationMin * 60, ...points.map((p) => p.timeTaken));
  const W = 440, H = 190, PAD_L = 36, PAD_R = 16, PAD_T = 14, PAD_B = 26;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const xOf = (sec: number) => PAD_L + Math.min(1, sec / maxSec) * plotW;
  const yOf = (pct: number) => PAD_T + (1 - Math.max(0, Math.min(100, pct)) / 100) * plotH;

  const selected = points.find((p) => p.studentId === selectedId) ?? null;

  return (
    <div className="flex flex-col">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-48 w-full overflow-visible" role="img" aria-label="Score versus time taken scatter plot">
        {/* Horizontal gridlines */}
        {[0, 25, 50, 75, 100].map((v) => {
          const y = yOf(v);
          return (
            <g key={v}>
              <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke="currentColor" strokeOpacity="0.1" strokeWidth="1" />
              <text x={PAD_L - 6} y={y + 3.5} textAnchor="end" fontSize="10" fill="currentColor" opacity="0.55">
                {v}%
              </text>
            </g>
          );
        })}

        {/* X axis ticks */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const x = PAD_L + f * plotW;
          const mins = Math.round((maxSec * f) / 60);
          return (
            <text key={f} x={x} y={H - 6} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.55">
              {mins}m
            </text>
          );
        })}

        {/* Pass threshold dashed line */}
        {passingPercent !== null && (
          <line
            x1={PAD_L}
            y1={yOf(passingPercent)}
            x2={W - PAD_R}
            y2={yOf(passingPercent)}
            stroke="#0d9488"
            strokeWidth="1.25"
            strokeDasharray="4 3"
            opacity="0.7"
          />
        )}

        {/* Avg time dashed line */}
        {avgTimeSeconds !== null && (
          <line
            x1={xOf(avgTimeSeconds)}
            y1={PAD_T}
            x2={xOf(avgTimeSeconds)}
            y2={H - PAD_B}
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="3 3"
            opacity="0.25"
          />
        )}

        {/* Student dots */}
        {points.map((p) => {
          const cxPos = xOf(p.timeTaken);
          const cyPos = yOf(p.percentage!);
          const isHot = selectedId === p.studentId;
          const fill = p.status === "passed" ? "#0d9488" : "#e11d48";
          return (
            <circle
              key={p.studentId}
              cx={cxPos}
              cy={cyPos}
              r={isHot ? 6.5 : 4.5}
              fill={fill}
              fillOpacity={isHot ? 1 : 0.82}
              stroke="#ffffff"
              strokeWidth="1.5"
              className="cursor-pointer transition-all duration-150"
              onMouseEnter={() => setSelectedId(p.studentId)}
              onMouseLeave={() => setSelectedId(null)}
              onClick={() => setSelectedId(p.studentId)}
            />
          );
        })}
      </svg>

      <div className="mt-2 flex min-h-10 items-center justify-between gap-3 rounded-lg border border-line bg-sunken/70 px-3 py-2 text-xs">
        {selected ? (
          <>
            <span className="truncate font-medium text-ink">
              {selected.name} · <strong className="num">{selected.percentage}%</strong> ({selected.score}/{selected.totalMarks}) in{" "}
              <span className="num">{fmtDuration(selected.timeTaken)}</span>
            </span>
            {selected.attemptId && (
              <Link href={`/attempts/${selected.attemptId}`} className="shrink-0 font-semibold text-teal-700 hover:underline dark:text-teal-400">
                Open paper
              </Link>
            )}
          </>
        ) : (
          <span className="text-muted">
            Each dot is a graded student (teal = passed, rose = did not pass). Hover a dot to inspect pacing vs. score.
          </span>
        )}
      </div>
    </div>
  );
}

/** Multi-exam Historical Trend SVG Line Chart (Average Score % and Pass Rate % across chronological exams). */
export function HistoricalTrendChart({ history }: { history: HistoricalExamPoint[] }) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const valid = history.filter((h) => h.avgScore !== null);

  if (valid.length < 2) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-sunken/50 p-6 text-center">
        <p className="text-sm font-semibold text-ink">Historical trend will appear after more assessments</p>
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">
          Once you conduct another exam for this batch or subject, CodeCitadel will plot average marks, pass rates, and question-type accuracy trends automatically — with zero fabricated sample data.
        </p>
      </div>
    );
  }

  const W = 680, H = 210, PAD_L = 40, PAD_R = 24, PAD_T = 20, PAD_B = 34;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;
  const xOf = (i: number) => PAD_L + (valid.length === 1 ? plotW / 2 : (i / (valid.length - 1)) * plotW);
  const yOf = (pct: number) => PAD_T + (1 - Math.max(0, Math.min(100, pct)) / 100) * plotH;

  const avgPath = valid.map((pt, i) => `${i === 0 ? "M" : "L"} ${xOf(i).toFixed(1)} ${yOf(pt.avgScore!).toFixed(1)}`).join(" ");
  const passPoints = valid.map((pt, i) => ({ pt, i })).filter(({ pt }) => pt.passRate !== null);
  const passPath = passPoints
    .map(({ pt, i }, idx) => `${idx === 0 ? "M" : "L"} ${xOf(i).toFixed(1)} ${yOf(pt.passRate!).toFixed(1)}`)
    .join(" ");

  const active = valid.find((h) => h.examId === hoveredId) ?? valid.find((h) => h.isCurrent) ?? valid[valid.length - 1]!;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <span className="h-0.5 w-4 rounded bg-teal-600" />
            Average score %
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-muted">
            <span className="h-0.5 w-4 rounded border-b border-dashed border-indigo-500" />
            Pass rate %
          </span>
        </div>
        <span className="text-muted">
          Comparing <strong className="font-semibold text-ink">{valid.length} exams</strong> chronologically
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="h-52 w-full overflow-visible" role="img" aria-label="Historical exam performance trend">
        {[0, 25, 50, 75, 100].map((v) => {
          const y = yOf(v);
          return (
            <g key={v}>
              <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke="currentColor" strokeOpacity="0.1" strokeWidth="1" />
              <text x={PAD_L - 8} y={y + 3.5} textAnchor="end" fontSize="10" fill="currentColor" opacity="0.55">
                {v}%
              </text>
            </g>
          );
        })}

        {/* Pass rate dashed curve */}
        {passPoints.length >= 2 && (
          <path d={passPath} fill="none" stroke="#6366f1" strokeWidth="1.75" strokeDasharray="5 4" opacity="0.7" />
        )}

        {/* Avg score primary teal line */}
        <path d={avgPath} fill="none" stroke="#0d9488" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* Data nodes & labels */}
        {valid.map((pt, i) => {
          const x = xOf(i);
          const yAvg = yOf(pt.avgScore!);
          const isHot = active.examId === pt.examId;
          const shortTitle = pt.title.length > 16 ? `${pt.title.slice(0, 15)}…` : pt.title;
          return (
            <g
              key={pt.examId}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredId(pt.examId)}
              onMouseLeave={() => setHoveredId(null)}
            >
              {pt.passRate !== null && (
                <circle cx={x} cy={yOf(pt.passRate)} r={isHot ? 4.5 : 3} fill="#6366f1" stroke="#fff" strokeWidth="1.5" />
              )}
              <circle
                cx={x}
                cy={yAvg}
                r={pt.isCurrent || isHot ? 6 : 4.5}
                fill={pt.isCurrent ? "#0f766e" : "#0d9488"}
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={x}
                y={yAvg - 10}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight={pt.isCurrent || isHot ? "700" : "500"}
                fill="currentColor"
              >
                {pt.avgScore}%
              </text>
              <text x={x} y={H - 12} textAnchor="middle" fontSize="10" fill="currentColor" opacity={pt.isCurrent ? 0.95 : 0.6} fontWeight={pt.isCurrent ? "600" : "400"}>
                {shortTitle}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Active exam detail readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-sunken/70 px-4 py-2.5 text-xs">
        <div className="min-w-0">
          <span className="font-semibold text-ink">
            {active.title} {active.isCurrent && "(Current)"}
          </span>
          <span className="ml-2 text-muted">{fmtDate(active.date)}</span>
          <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-muted">
            <span>Avg: <strong className="num text-ink">{active.avgScore}%</strong></span>
            {active.passRate !== null && <span>Pass: <strong className="num text-ink">{active.passRate}%</strong></span>}
            <span>Graded: <strong className="num text-ink">{active.gradedCount}</strong></span>
            {active.mcqAccuracy !== null && <span>MCQ: <strong className="num text-ink">{active.mcqAccuracy}%</strong></span>}
            {active.practicalAccuracy !== null && <span>Coding: <strong className="num text-ink">{active.practicalAccuracy}%</strong></span>}
          </div>
        </div>
        {!active.isCurrent && (
          <Link href={`/exams/${active.examId}/results`} className="shrink-0 font-semibold text-teal-700 hover:underline dark:text-teal-400">
            Open results
          </Link>
        )}
      </div>
    </div>
  );
}
