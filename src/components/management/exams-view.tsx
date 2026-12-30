"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Search, X } from "@/components/icons";
import Link from "@/components/link";
import { KpiCard, MetricPct } from "@/components/management/charts";
import { Badge, Empty, cx } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import type { ManagementExamRow } from "@/server/management-ops";

type SortKey = "newest" | "lowest_avg" | "highest_avg" | "most_graded" | "lowest_pass";
type RangeKey = "all" | "7" | "30" | "90";

const PHASE_BADGE = {
  open: { label: "Open now", tone: "brand" as const },
  upcoming: { label: "Upcoming", tone: "gold" as const },
  closed: { label: "Closed", tone: "neutral" as const },
  draft: { label: "Draft", tone: "neutral" as const },
};

export function ManagementExamsView({
  exams,
  teachers,
  subjects,
  classrooms,
  nowMs,
  initialTeacher = "",
  initialSubject = "",
  initialBatch = "",
}: {
  exams: ManagementExamRow[];
  teachers: { id: string; name: string }[];
  subjects: string[];
  classrooms: { id: string; name: string; teacherId: string }[];
  nowMs: number;
  initialTeacher?: string;
  initialSubject?: string;
  initialBatch?: string;
}) {
  const [query, setQuery] = useState("");
  const [teacherId, setTeacherId] = useState(initialTeacher);
  const [subject, setSubject] = useState(initialSubject);
  const [batchId, setBatchId] = useState(initialBatch);
  const [phase, setPhase] = useState<string>("all");
  const [kind, setKind] = useState<string>("all");
  const [range, setRange] = useState<RangeKey>("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [moreOpen, setMoreOpen] = useState(false);

  const visibleClassrooms = useMemo(
    () => (teacherId ? classrooms.filter((c) => c.teacherId === teacherId) : classrooms),
    [classrooms, teacherId],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cutoff = range === "all" ? 0 : nowMs - Number(range) * 86_400_000;

    const list = exams.filter((e) => {
      if (teacherId && e.teacherId !== teacherId) return false;
      if (subject && e.subject !== subject) return false;
      if (batchId && !e.batchIds.includes(batchId)) return false;
      if (phase !== "all" && e.phase !== phase) return false;
      if (kind !== "all" && e.kind !== kind) return false;
      if (cutoff && +new Date(e.startDate) < cutoff) return false;
      if (q) {
        const hay = `${e.title} ${e.subject} ${e.teacherName} ${e.batchNames.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sort) {
        case "lowest_avg":
          return (a.avgScore ?? 101) - (b.avgScore ?? 101) || +new Date(b.startDate) - +new Date(a.startDate);
        case "highest_avg":
          return (b.avgScore ?? -1) - (a.avgScore ?? -1) || +new Date(b.startDate) - +new Date(a.startDate);
        case "most_graded":
          return b.gradedCount - a.gradedCount || +new Date(b.startDate) - +new Date(a.startDate);
        case "lowest_pass":
          return (a.passRate ?? 101) - (b.passRate ?? 101) || +new Date(b.startDate) - +new Date(a.startDate);
        case "newest":
        default:
          return +new Date(b.startDate) - +new Date(a.startDate);
      }
    });
  }, [exams, query, teacherId, subject, batchId, phase, kind, range, sort, nowMs]);

  const stats = useMemo(() => {
    let graded = 0;
    let passed = 0;
    let weightedSum = 0;
    let openNow = 0;
    for (const e of filtered) {
      if (e.phase === "open") openNow++;
      if (e.gradedCount > 0 && e.avgScore !== null) {
        graded += e.gradedCount;
        passed += e.passCount;
        weightedSum += e.avgScore * e.gradedCount;
      }
    }
    return {
      totalExams: filtered.length,
      openNow,
      graded,
      avgScore: graded > 0 ? Math.round(weightedSum / graded) : null,
      passRate: graded > 0 ? Math.round((passed / graded) * 100) : null,
    };
  }, [filtered]);

  const hasFilters = Boolean(
    query || teacherId || subject || batchId || phase !== "all" || kind !== "all" || range !== "all",
  );
  const extraCount = [batchId, phase !== "all", kind !== "all", range !== "all"].filter(Boolean).length;

  const resetFilters = () => {
    setQuery("");
    setTeacherId("");
    setSubject("");
    setBatchId("");
    setPhase("all");
    setKind("all");
    setRange("all");
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Live Scoped KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard
          label="Recent Exams"
          value={stats.totalExams}
          sub={stats.openNow > 0 ? `${stats.openNow} open now` : "Published & closed"}
        />
        <KpiCard label="Graded Papers" value={stats.graded} sub="Across filtered exams" />
        <KpiCard
          label="Avg Exam Score"
          value={stats.avgScore !== null ? `${stats.avgScore}%` : "—"}
          sub="Weighted by submissions"
          accent={stats.avgScore !== null && stats.avgScore >= 70 ? "teal" : undefined}
        />
        <KpiCard
          label="Overall Pass Rate"
          value={stats.passRate !== null ? `${stats.passRate}%` : "—"}
          sub="Met exam pass marks"
          accent={stats.passRate !== null && stats.passRate < 60 ? "danger" : "teal"}
        />
      </div>

      {/* Top Filter Dropdowns — 16px on phones (prevents iOS Safari zoom) + clean progressive disclosure */}
      <div className="space-y-3 rounded-2xl border border-line bg-surface p-3.5 sm:p-4">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <label className="relative block">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search exam, subject, teacher..."
              aria-label="Search exams"
              className="field min-h-11! py-2! pl-9! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
            />
          </label>

          <div className="grid grid-cols-2 gap-2 sm:contents">
            <select
              aria-label="Filter by teacher"
              value={teacherId}
              onChange={(e) => {
                setTeacherId(e.target.value);
                setBatchId("");
              }}
              className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
            >
              <option value="">All teachers</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
            >
              <option value="">All subjects</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <select
            aria-label="Filter by classroom"
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className={cx(
              "field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm",
              !moreOpen && "max-sm:hidden",
            )}
          >
            <option value="">All classrooms</option>
            {visibleClassrooms.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Mobile collapsible secondary filters button */}
        <div className="flex items-center justify-between sm:hidden">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className="min-h-9 rounded-lg px-2 text-xs font-medium text-teal-700 hover:bg-sunken dark:text-teal-400"
          >
            {moreOpen ? "Hide extra filters" : `More filters${extraCount ? ` (${extraCount})` : ""} & sort`}
          </button>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted hover:text-ink"
            >
              <X className="size-3.5" /> Reset
            </button>
          )}
        </div>

        <div className={cx("grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4", !moreOpen && "max-sm:hidden")}>
          <select
            aria-label="Filter by status"
            value={phase}
            onChange={(e) => setPhase(e.target.value)}
            className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
          >
            <option value="all">Status: All</option>
            <option value="open">Open now</option>
            <option value="closed">Closed</option>
            <option value="upcoming">Upcoming</option>
          </select>

          <select
            aria-label="Filter by type"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
          >
            <option value="all">Type: Exams &amp; Quizzes</option>
            <option value="exam">Exams only</option>
            <option value="quiz">Quizzes only</option>
          </select>

          <select
            aria-label="Filter by date range"
            value={range}
            onChange={(e) => setRange(e.target.value as RangeKey)}
            className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
          >
            <option value="all">Period: All recent</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>

          <select
            aria-label="Sort exams"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
          >
            <option value="newest">Sort: Most recent</option>
            <option value="lowest_avg">Sort: Lowest average</option>
            <option value="highest_avg">Sort: Highest average</option>
            <option value="lowest_pass">Sort: Lowest pass rate</option>
            <option value="most_graded">Sort: Most submissions</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-muted">
        <span className="num">
          Showing <strong className="text-ink">{filtered.length}</strong> of {exams.length} exams
        </span>
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="hidden items-center gap-1 font-medium text-teal-700 hover:underline sm:inline-flex dark:text-teal-400"
          >
            <X className="size-3.5" /> Clear filters
          </button>
        )}
      </div>

      {/* Exams List — Native iPhone Cards on Mobile, Clean Spacious 5-Column Table on Desktop */}
      {filtered.length === 0 ? (
        <Empty title="No exams match these filters">
          Try clearing one of the dropdown filters to see all recent exams.
        </Empty>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {filtered.map((e) => {
              const badge = PHASE_BADGE[e.phase];
              return (
                <Link
                  key={e.id}
                  href={`/management/exams/${e.id}`}
                  className="block rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-sunken"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                        {e.subject} · {e.teacherName}
                      </p>
                      <h2 className="mt-1 text-base! leading-snug font-semibold break-words text-ink">{e.title}</h2>
                      <p className="num mt-1 text-xs text-muted">
                        {fmtDate(new Date(e.startDate))} · {e.duration}m ·{" "}
                        {e.examType === "open" ? "Open" : e.batchNames[0] || "Classroom"}
                      </p>
                    </div>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </div>

                  <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl bg-sunken/70 p-3 text-center">
                    <div>
                      <p className="num text-base font-semibold text-ink">
                        {e.avgScore !== null ? `${e.avgScore}%` : "—"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">Avg Score</p>
                    </div>
                    <div className="border-x border-line px-1">
                      <p className="num text-base font-semibold text-ink">
                        {e.passRate !== null ? `${e.passRate}%` : "—"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">Pass Rate</p>
                    </div>
                    <div>
                      <p className="num text-base font-semibold text-ink">
                        {e.gradedCount}
                        {e.rosterCount !== null ? `/${e.rosterCount}` : ""}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">Graded</p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs font-medium text-teal-700 dark:text-teal-400">
                    <span>
                      {e.highestScore !== null && e.lowestScore !== null
                        ? `Range: ${e.highestScore}% – ${e.lowestScore}%`
                        : "Open analytics & report card"}
                    </span>
                    <ChevronRight className="size-4" />
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-line bg-surface md:block">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-line bg-sunken/60">
                  <th className="py-3 pr-4 pl-5 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                    Exam
                  </th>
                  <th className="w-32 px-4 py-3 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                    Status
                  </th>
                  <th className="w-36 px-4 py-3 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                    Submissions
                  </th>
                  <th className="w-44 px-4 py-3 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                    Avg Score
                  </th>
                  <th className="w-44 py-3 pr-5 pl-4 text-right text-xs font-semibold tracking-wide text-muted uppercase">
                    Pass Rate
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((e) => {
                  const badge = PHASE_BADGE[e.phase];
                  const batchLabel =
                    e.examType === "open"
                      ? "Open to CodeCitadel"
                      : e.batchNames.length > 0
                        ? e.batchNames.join(", ")
                        : "Classroom";
                  const subNote =
                    [
                      e.inProgressCount > 0 && `${e.inProgressCount} live`,
                      e.pendingReviewCount > 0 && `${e.pendingReviewCount} to mark`,
                    ]
                      .filter(Boolean)
                      .join(" · ") || (e.gradedCount > 0 ? "graded" : "no papers");

                  return (
                    <tr key={e.id} className="group transition-colors hover:bg-sunken/60">
                      <td className="py-4 pr-4 pl-5 align-middle">
                        <Link
                          href={`/management/exams/${e.id}`}
                          className="block text-[15px] leading-snug font-semibold text-ink transition-colors group-hover:text-teal-700 dark:group-hover:text-teal-300"
                        >
                          {e.title}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
                          <span className="font-medium text-teal-700 dark:text-teal-400">{e.subject}</span>
                          <span aria-hidden className="text-line-strong">·</span>
                          <Link href={`/management/teachers/${e.teacherId}`} className="hover:text-ink hover:underline">
                            {e.teacherName}
                          </Link>
                          <span aria-hidden className="text-line-strong">·</span>
                          <span className="max-w-[16rem] truncate">{batchLabel}</span>
                          <span aria-hidden className="text-line-strong">·</span>
                          <span className="num">
                            {fmtDate(new Date(e.startDate))} · {e.duration}m
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <span className="num block text-sm font-semibold text-ink">
                          {e.gradedCount}
                          {e.rosterCount !== null ? ` / ${e.rosterCount}` : ""}
                        </span>
                        <span className="num block text-xs text-muted">{subNote}</span>
                      </td>

                      <td className="px-4 py-4 align-middle">
                        <MetricPct value={e.avgScore} warnAt={65} dangerAt={50} />
                        {e.highestScore !== null && e.lowestScore !== null && (
                          <span className="num mt-0.5 block text-[11px] text-muted">
                            High {e.highestScore}% · Low {e.lowestScore}%
                          </span>
                        )}
                      </td>

                      <td className="py-4 pr-5 pl-4 text-right align-middle">
                        <div className="inline-flex items-center justify-end gap-3">
                          <MetricPct value={e.passRate} warnAt={75} dangerAt={55} />
                          <Link
                            href={`/management/exams/${e.id}`}
                            aria-label={`Open ${e.title} report card`}
                            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition-colors group-hover:bg-surface group-hover:text-teal-700 dark:group-hover:text-teal-300"
                          >
                            <ChevronRight className="size-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
