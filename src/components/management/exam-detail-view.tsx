"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ChevronRight, Printer, Search, X } from "@/components/icons";
import Link from "@/components/link";
import { KpiCard } from "@/components/management/charts";
import { ExamFeedbackButton } from "@/components/management/exam-feedback-modal";
import { ExamPdfReport } from "@/components/management/exam-pdf-report";
import { ManagerWelcomeOverlay, ShareReportButton } from "@/components/management/exam-share-welcome";
import { Avatar, Badge, Button, Empty, Meter, Panel, Section, cx } from "@/components/ui";
import { fmtDateTime, fmtDuration } from "@/lib/format";
import { buildCsv } from "@/lib/management-analytics";
import type { ExamStudentReportRow, getManagementExamDetail } from "@/server/management-ops";

type Detail = NonNullable<Awaited<ReturnType<typeof getManagementExamDetail>>>;
type FilterStatus = "all" | "passed" | "failed" | "pending_review" | "not_taken";
type SortKey = "rank" | "lowest" | "name" | "time" | "risk";

const STATUS_BADGE: Record<
  ExamStudentReportRow["status"],
  { label: string; tone: "brand" | "danger" | "warn" | "gold" | "neutral" }
> = {
  passed: { label: "Passed", tone: "brand" },
  failed: { label: "Below pass", tone: "danger" },
  pending_review: { label: "To mark", tone: "warn" },
  in_progress: { label: "Writing now", tone: "gold" },
  not_taken: { label: "Not taken", tone: "neutral" },
};

function scoreTone(pct: number | null) {
  if (pct === null) return { bar: "bg-line", text: "text-muted" };
  if (pct < 50) return { bar: "bg-danger", text: "text-danger" };
  if (pct < 65) return { bar: "bg-amber-500", text: "text-warn" };
  return { bar: "bg-teal-600 dark:bg-teal-400", text: "text-teal-700 dark:text-teal-300" };
}

export function ManagementExamDetailView({
  detail,
  viewerName,
  viewerRoleLabel,
  showWelcome = false,
  sharedBy,
}: {
  detail: Detail;
  viewerName: string;
  viewerRoleLabel: string;
  showWelcome?: boolean;
  sharedBy?: string;
}) {
  const { exam, summary, distribution, questions, students } = detail;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<FilterStatus>("all");
  const [sort, setSort] = useState<SortKey>("rank");
  const [showAllQuestions, setShowAllQuestions] = useState(false);
  const [preparingPdf, setPreparingPdf] = useState(false);

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = students.filter((s) => {
      if (status !== "all" && s.status !== status) return false;
      if (q) {
        const hay = `${s.name} ${s.rollNumber} ${s.email} ${s.batchNames.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sort) {
        case "lowest":
          return (a.percentage ?? 101) - (b.percentage ?? 101) || a.name.localeCompare(b.name);
        case "name":
          return a.name.localeCompare(b.name);
        case "time":
          return b.timeTaken - a.timeTaken || a.name.localeCompare(b.name);
        case "risk":
          return b.risk - a.risk || b.leaves - a.leaves || a.name.localeCompare(b.name);
        case "rank":
        default:
          return (a.rank ?? 99999) - (b.rank ?? 99999) || a.name.localeCompare(b.name);
      }
    });
  }, [students, query, status, sort]);

  const sortedQuestions = useMemo(
    () =>
      [...questions].sort(
        (a, b) => (b.wrongPercent ?? -1) - (a.wrongPercent ?? -1) || b.wrong - a.wrong || a.n - b.n,
      ),
    [questions],
  );
  const visibleQuestions = showAllQuestions ? questions : sortedQuestions.slice(0, 6);
  const maxDistCount = useMemo(() => Math.max(1, ...distribution.map((b) => b.count)), [distribution]);

  const downloadCsv = () => {
    const headers = [
      "Rank",
      "Student",
      "Roll No",
      "Batch",
      "Status",
      "Score",
      "Out Of",
      "Percentage %",
      "Correct",
      "Wrong",
      "Skipped",
      "Time Taken",
      "Attempt",
      "Tab Leaves",
      "Integrity Band",
      "Submitted At",
    ];
    const rows = filteredStudents.map((s) => [
      s.rank ?? "—",
      s.name,
      s.rollNumber || "—",
      s.batchNames.join("; ") || "—",
      STATUS_BADGE[s.status].label,
      s.score ?? "—",
      s.totalMarks,
      s.percentage ?? "—",
      s.correctCount,
      s.wrongCount,
      s.skippedCount,
      s.timeTaken > 0 ? fmtDuration(s.timeTaken) : "—",
      s.attemptNo || "—",
      s.leaves,
      s.band,
      s.submittedAt ? fmtDateTime(new Date(s.submittedAt)) : "—",
    ]);
    const csv = buildCsv(headers, rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exam.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50)}-report-card.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reviewSub =
    summary.pendingReviewCount === 0 && summary.flaggedIntegrityCount === 0
      ? "All clear · No flags"
      : [
          summary.pendingReviewCount > 0 && `${summary.pendingReviewCount} to mark`,
          summary.flaggedIntegrityCount > 0 && `${summary.flaggedIntegrityCount} flagged`,
        ]
          .filter(Boolean)
          .join(" · ");

  const handlePrintPdf = async () => {
    if (preparingPdf) return;
    setPreparingPdf(true);
    try {
      // Ensure the Sakura canopy asset is decoded before print layout captures the Cover Page.
      await new Promise<void>((resolve) => {
        const img = new window.Image();
        const done = () => resolve();
        img.onload = done;
        img.onerror = done;
        img.src = "/sakura/branch-main.webp";
        if (img.complete) resolve();
      });
    } finally {
      setPreparingPdf(false);
    }

    const prevTitle = document.title;
    const cleanTitle = `${exam.title} - Exam Report Card - CodeCitadel`;
    document.title = cleanTitle;
    const restore = () => {
      document.title = prevTitle;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
    setTimeout(restore, 1500);
  };

  return (
    <>
      {/* Dedicated Print-Only Executive PDF Document (Cover Page + Paginated Report Card) */}
      <ExamPdfReport
        detail={detail}
        students={filteredStudents}
        isFiltered={Boolean(query || status !== "all")}
        viewerName={viewerName}
        viewerRoleLabel={viewerRoleLabel}
      />

      {/* Interactive Screen UI */}
      <div className="space-y-8 print:hidden">
      {showWelcome && (
        <ManagerWelcomeOverlay
          recipientName={viewerName}
          roleLabel={viewerRoleLabel}
          sharedBy={sharedBy}
          examTitle={exam.title}
          subject={exam.subject}
          teacherName={exam.teacherName}
          avgScore={summary.avgScore}
          passRate={summary.passRate}
          studentCount={students.length}
        />
      )}

      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <Link
          href="/management/exams"
          className="hidden items-center gap-1.5 text-sm font-medium text-muted hover:text-ink lg:inline-flex"
        >
          <ArrowLeft className="size-4" /> Back to Exams
        </Link>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <ExamFeedbackButton
            examId={exam.id}
            examTitle={exam.title}
            isClosed={exam.phase === "closed"}
            counts={{
              all: students.length,
              submitted: summary.submittedCount,
              passed: summary.passCount,
              failed: summary.failCount,
              notTaken: summary.notTakenCount,
            }}
          />
          <ShareReportButton
            examId={exam.id}
            examTitle={exam.title}
            senderName={viewerName}
            className="w-full sm:w-auto"
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={downloadCsv}
            className="min-h-11 w-full sm:min-h-9 sm:w-auto"
          >
            <ArrowDown className="size-4" /> CSV
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={preparingPdf}
            onClick={handlePrintPdf}
            className="min-h-11 w-full sm:min-h-9 sm:w-auto"
          >
            <Printer className="size-4" /> {preparingPdf ? "Preparing PDF..." : "Export PDF"}
          </Button>
        </div>
      </div>

      {/* Exam Header + Clean 4-Card Summary */}
      <Panel className="p-5 sm:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold tracking-wider text-teal-700 uppercase dark:text-teal-400">
              {exam.subject} · {exam.kind === "quiz" ? "Quiz" : "Exam"}
            </span>
            <Badge tone={exam.phase === "open" ? "brand" : exam.phase === "upcoming" ? "gold" : "neutral"}>
              {exam.phase === "open" ? "Open now" : exam.phase === "upcoming" ? "Upcoming" : "Closed"}
            </Badge>
          </div>

          <h1 className="mt-2 text-xl font-semibold tracking-tight break-words sm:text-2xl">{exam.title}</h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span>
              Teacher:{" "}
              <Link href={`/management/teachers/${exam.teacherId}`} className="font-medium text-ink hover:underline">
                {exam.teacherName}
              </Link>
            </span>
            <span aria-hidden className="text-line-strong">·</span>
            <span>
              {exam.examType === "open"
                ? "Open to CodeCitadel"
                : exam.batches.length > 0
                  ? exam.batches.map((b, idx) => (
                      <span key={b.id}>
                        {idx > 0 && ", "}
                        <Link href={`/management/classrooms/${b.id}`} className="font-medium text-ink hover:underline">
                          {b.name}
                        </Link>
                      </span>
                    ))
                  : "Classroom exam"}
            </span>
            <span aria-hidden className="text-line-strong">·</span>
            <span className="num">{fmtDateTime(new Date(exam.startDate))}</span>
            <span aria-hidden className="text-line-strong">·</span>
            <span className="num">
              {exam.duration} min · {exam.questionCount} Qs · Pass {exam.passingMarks}/{exam.totalMarks}
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard
            label="Average Score"
            value={summary.avgScore !== null ? `${summary.avgScore}%` : "—"}
            sub={
              summary.highestScore !== null && summary.lowestScore !== null
                ? `High ${summary.highestScore}% · Low ${summary.lowestScore}%`
                : "No graded papers yet"
            }
            accent={summary.avgScore !== null && summary.avgScore >= 70 ? "teal" : undefined}
          />
          <KpiCard
            label="Pass Rate"
            value={summary.passRate !== null ? `${summary.passRate}%` : "—"}
            sub={
              summary.gradedCount > 0
                ? `${summary.passCount} passed · ${summary.failCount} below pass`
                : "Awaiting results"
            }
            accent={summary.passRate !== null && summary.passRate < 60 ? "danger" : "teal"}
          />
          <KpiCard
            label="Participation"
            value={
              summary.rosterCount !== null
                ? `${summary.submittedCount} / ${summary.rosterCount}`
                : summary.submittedCount
            }
            sub={
              summary.notTakenCount > 0
                ? `${summary.notTakenCount} not taken`
                : summary.inProgressCount > 0
                  ? `${summary.inProgressCount} writing now`
                  : "Submitted"
            }
          />
          <KpiCard
            label="Avg Time Taken"
            value={summary.avgTimeSeconds !== null ? fmtDuration(summary.avgTimeSeconds) : "—"}
            sub={reviewSub}
            accent={summary.flaggedIntegrityCount > 0 ? "danger" : undefined}
          />
        </div>
      </Panel>

      {/* Student Exam Report Card — Primary Section, Clean & Spacious by Each Student Name */}
      <Section
        title={`Student Report Card (${students.length})`}
        end={
          filteredStudents.length !== students.length && (
            <span className="num text-xs text-muted">
              Showing {filteredStudents.length} of {students.length}
            </span>
          )
        }
      >
        <div className="space-y-4">
          {/* Clean Filter & Search Toolbar */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between print:hidden">
            <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {(
                [
                  ["all", `All (${students.length})`],
                  ["passed", `Passed (${summary.passCount})`],
                  ["failed", `Below pass (${summary.failCount})`],
                  ...(summary.pendingReviewCount > 0
                    ? ([["pending_review", `To mark (${summary.pendingReviewCount})`]] as const)
                    : []),
                  ...(summary.notTakenCount > 0
                    ? ([["not_taken", `Not taken (${summary.notTakenCount})`]] as const)
                    : []),
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setStatus(val as FilterStatus)}
                  className={cx(
                    "min-h-9 shrink-0 rounded-full border px-3.5 py-1 text-xs font-medium whitespace-nowrap transition-colors active:scale-95",
                    status === val
                      ? "border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-200"
                      : "border-line bg-surface text-muted hover:text-ink",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="relative block sm:w-60">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search student name or roll no..."
                  aria-label="Search students in exam report card"
                  className="field min-h-11! py-2! pl-9! text-base sm:min-h-9! sm:py-1.5! sm:text-xs"
                />
              </label>

              <select
                aria-label="Sort student report card"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="field min-h-11! py-2! text-base sm:min-h-9! sm:w-auto! sm:py-1.5! sm:text-xs"
              >
                <option value="rank">Sort: Highest score</option>
                <option value="name">Sort: Name A–Z</option>
                <option value="lowest">Sort: Lowest score</option>
                <option value="time">Sort: Time taken</option>
                <option value="risk">Sort: Integrity risk</option>
              </select>

              {(query || status !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setStatus("all");
                  }}
                  className="inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium text-teal-700 hover:bg-sunken dark:text-teal-400"
                >
                  <X className="size-3.5" /> Reset
                </button>
              )}
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <Empty title="No student records match this filter" />
          ) : (
            <>
              {/* Mobile / iPhone Card View — Clean, Breathable, Unclipped Student Names */}
              <div className="space-y-3 md:hidden print:hidden">
                {filteredStudents.map((s) => {
                  const st = STATUS_BADGE[s.status];
                  const tone = scoreTone(s.percentage);
                  const subtitle = [s.rollNumber, s.batchNames[0]].filter(Boolean).join(" · ") || s.email;
                  const hasFlag = s.status !== "not_taken" && (s.band !== "low" || s.leaves > 0);

                  return (
                    <Link
                      key={s.studentId}
                      href={`/management/students/${s.studentId}`}
                      className="block rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-sunken"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={cx(
                              "num grid size-8 shrink-0 place-items-center rounded-lg text-xs font-semibold",
                              s.rank !== null && s.rank <= 3
                                ? "bg-brand-soft text-brand-strong"
                                : "bg-sunken text-muted",
                            )}
                          >
                            {s.rank !== null ? `#${s.rank}` : "—"}
                          </span>
                          <Avatar name={s.name} photo={s.photo} className="size-10 shrink-0 text-xs" />
                          <div className="min-w-0">
                            <p className="text-[15px] leading-snug font-semibold break-words text-ink">{s.name}</p>
                            <p className="mt-0.5 truncate text-xs text-muted">{subtitle}</p>
                          </div>
                        </div>
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </div>

                      <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl bg-sunken/70 p-3 text-center">
                        <div>
                          <p className={cx("num text-base font-semibold", tone.text)}>
                            {s.percentage !== null ? `${s.percentage}%` : "—"}
                          </p>
                          <p className="num mt-0.5 text-[11px] text-muted">
                            {s.score !== null ? `${s.score}/${s.totalMarks} marks` : "Marks"}
                          </p>
                        </div>
                        <div className="border-x border-line px-1">
                          {s.status === "not_taken" || s.status === "in_progress" ? (
                            <p className="num text-base font-semibold text-muted">—</p>
                          ) : (
                            <p className="num text-sm font-semibold">
                              <span className="text-teal-700 dark:text-teal-400">{s.correctCount}✓</span>{" "}
                              <span className="text-danger">{s.wrongCount}✕</span>{" "}
                              <span className="text-muted">{s.skippedCount}–</span>
                            </p>
                          )}
                          <p className="mt-0.5 text-[11px] text-muted">Answers</p>
                        </div>
                        <div>
                          <p className="num text-sm font-semibold text-ink">
                            {s.timeTaken > 0 ? fmtDuration(s.timeTaken) : "—"}
                          </p>
                          <p className={cx("mt-0.5 text-[11px]", hasFlag ? "font-medium text-danger" : "text-muted")}>
                            {hasFlag
                              ? s.leaves > 0
                                ? `${s.leaves} tab leaves`
                                : s.band === "high"
                                  ? "Flagged"
                                  : "Medium risk"
                              : "Time"}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Desktop / Print Spacious 5-Column Report Table — Zero Horizontal Cramping */}
              <div className="hidden overflow-hidden rounded-2xl border border-line bg-surface md:block print:block">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b border-line bg-sunken/60">
                      <th className="w-16 py-3 pr-2 pl-5 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                        Rank
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                        Student
                      </th>
                      <th className="w-48 px-4 py-3 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                        Score
                      </th>
                      <th className="w-48 px-4 py-3 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                        Answers &amp; Time
                      </th>
                      <th className="w-48 py-3 pr-5 pl-4 text-right text-xs font-semibold tracking-wide text-muted uppercase">
                        Result
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredStudents.map((s) => {
                      const st = STATUS_BADGE[s.status];
                      const tone = scoreTone(s.percentage);
                      const subtitle = [s.rollNumber, s.batchNames[0]].filter(Boolean).join(" · ") || s.email;
                      const showFlag = s.status !== "not_taken" && (s.band !== "low" || s.leaves > 0);

                      return (
                        <tr key={s.studentId} className="group transition-colors hover:bg-sunken/60">
                          <td className="py-4 pr-2 pl-5 align-middle">
                            <span
                              className={cx(
                                "num inline-grid size-8 place-items-center rounded-lg text-xs font-semibold",
                                s.rank !== null && s.rank <= 3
                                  ? "bg-brand-soft text-brand-strong"
                                  : "bg-sunken/80 text-muted",
                              )}
                            >
                              {s.rank !== null ? `#${s.rank}` : "—"}
                            </span>
                          </td>

                          <td className="px-4 py-4 align-middle">
                            <Link
                              href={`/management/students/${s.studentId}`}
                              className="flex items-center gap-3.5"
                            >
                              <Avatar name={s.name} photo={s.photo} className="size-10 shrink-0 text-xs" />
                              <div className="min-w-0">
                                <span className="block text-[15px] leading-snug font-semibold text-ink transition-colors group-hover:text-teal-700 dark:group-hover:text-teal-300">
                                  {s.name}
                                </span>
                                <span className="mt-0.5 block truncate text-xs text-muted">{subtitle}</span>
                              </div>
                            </Link>
                          </td>

                          <td className="px-4 py-4 align-middle">
                            {s.percentage !== null ? (
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-2.5">
                                  <span className={cx("num text-base font-semibold", tone.text)}>
                                    {s.percentage}%
                                  </span>
                                  <span
                                    className="h-1.5 w-20 overflow-hidden rounded-full bg-line"
                                    aria-hidden
                                  >
                                    <span
                                      className={cx("block h-full rounded-full", tone.bar)}
                                      style={{ width: `${Math.min(100, Math.max(4, s.percentage))}%` }}
                                    />
                                  </span>
                                </div>
                                <p className="num text-xs text-muted">
                                  {s.score !== null ? `${s.score} / ${s.totalMarks} marks` : "—"}
                                  {s.attemptNo > 1 && ` · Attempt #${s.attemptNo}`}
                                </p>
                              </div>
                            ) : (
                              <span className="text-sm text-muted">—</span>
                            )}
                          </td>

                          <td
                            className="px-4 py-4 align-middle"
                            title={s.submittedAt ? `Submitted ${fmtDateTime(new Date(s.submittedAt))}` : undefined}
                          >
                            {s.status === "not_taken" || s.status === "in_progress" ? (
                              <span className="text-sm text-muted">—</span>
                            ) : (
                              <div className="space-y-1">
                                <p className="num text-xs font-medium">
                                  <span className="text-teal-700 dark:text-teal-400">{s.correctCount} right</span>
                                  <span className="mx-1.5 text-line-strong">·</span>
                                  <span className="text-danger">{s.wrongCount} wrong</span>
                                  {s.skippedCount > 0 && (
                                    <>
                                      <span className="mx-1.5 text-line-strong">·</span>
                                      <span className="text-muted">{s.skippedCount} skip</span>
                                    </>
                                  )}
                                </p>
                                <p className="num text-xs text-muted">
                                  {s.timeTaken > 0 ? fmtDuration(s.timeTaken) : "—"}
                                </p>
                              </div>
                            )}
                          </td>

                          <td className="py-4 pr-5 pl-4 text-right align-middle">
                            <div className="inline-flex items-center justify-end gap-3">
                              <div className="text-right">
                                <Badge tone={st.tone}>{st.label}</Badge>
                                {s.needsReviewCount > 0 && (
                                  <span className="num mt-1 block text-[11px] font-medium text-warn">
                                    {s.needsReviewCount} Qs to mark
                                  </span>
                                )}
                                {showFlag && (
                                  <span
                                    className={cx(
                                      "num mt-1 block text-[11px] font-medium",
                                      s.band === "high" ? "text-danger" : "text-warn",
                                    )}
                                  >
                                    {s.band === "high" ? "Flagged" : "Check"}
                                    {s.leaves > 0 ? ` · ${s.leaves} leaves` : ""}
                                  </span>
                                )}
                              </div>
                              <Link
                                href={`/management/students/${s.studentId}`}
                                aria-label={`Open ${s.name}'s profile`}
                                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition-colors group-hover:bg-surface group-hover:text-teal-700 dark:group-hover:text-teal-300 print:hidden"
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
      </Section>

      {/* Score Distribution — Clean Histogram on Desktop, Bars on Mobile */}
      <Section title="Score Distribution">
        <Panel className="p-5 sm:p-6">
          {summary.gradedCount === 0 ? (
            <p className="text-sm text-muted">Distribution will appear once students submit graded attempts.</p>
          ) : (
            <>
              {/* Desktop clean 5-band histogram */}
              <ol className="hidden grid-cols-5 gap-4 sm:grid">
                {distribution.map((b) => {
                  const tone =
                    b.label.startsWith("0") || b.label.startsWith("20")
                      ? "bg-danger/85"
                      : b.label.startsWith("40")
                        ? "bg-amber-500/85"
                        : "bg-gradient-to-t from-[#4f46e5] to-[#818cf8]";
                  return (
                    <li
                      key={b.label}
                      title={`${b.count} ${b.count === 1 ? "student" : "students"} (${b.percent}%)`}
                      className="flex min-h-40 flex-col text-center"
                    >
                      <span className="flex flex-1 flex-col justify-end border-b border-line-strong pb-0.5">
                        <span className={cx("num mb-1.5 text-sm font-semibold", !b.count && "text-muted")}>
                          {b.count}
                        </span>
                        {b.count > 0 && (
                          <span
                            aria-hidden
                            className={cx("mx-auto w-1/2 max-w-14 rounded-t-lg transition-all", tone)}
                            style={{ height: `${Math.max(10, (b.count / maxDistCount) * 76)}%` }}
                          />
                        )}
                      </span>
                      <span className="num mt-2 text-xs font-medium text-ink">{b.label}%</span>
                      <span className="num text-[11px] text-muted">{b.percent}% of class</span>
                    </li>
                  );
                })}
              </ol>

              {/* Mobile clean horizontal bars */}
              <div className="space-y-3.5 sm:hidden">
                {distribution.map((b) => (
                  <div key={b.label}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium text-ink">{b.label}%</span>
                      <span className="num text-muted">
                        {b.count} {b.count === 1 ? "student" : "students"} ({b.percent}%)
                      </span>
                    </div>
                    <Meter
                      value={b.percent}
                      tone={
                        b.label.startsWith("0") || b.label.startsWith("20")
                          ? "danger"
                          : b.label.startsWith("40")
                            ? "gold"
                            : "brand"
                      }
                      label={`${b.label}%: ${b.count}`}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </Panel>
      </Section>

      {/* Question Accuracy — Full-Width Clean List (Never Cramped) */}
      <Section
        title={`Question Accuracy (${questions.length})`}
        end={
          questions.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllQuestions((v) => !v)}
              className="min-h-9 rounded-lg px-2.5 text-xs font-medium text-teal-700 hover:bg-sunken dark:text-teal-400 print:hidden"
            >
              {showAllQuestions ? "Show hardest 6" : `Show all ${questions.length}`}
            </button>
          )
        }
      >
        {questions.length === 0 ? (
          <Empty title="No questions found for this exam" />
        ) : (
          <Panel className="divide-y divide-line overflow-hidden">
            {visibleQuestions.map((q) => (
              <div
                key={q.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5 sm:py-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-3">
                    <span className="num mt-0.5 shrink-0 rounded-md bg-sunken px-2 py-0.5 text-xs font-semibold text-muted">
                      Q{q.n}
                      {q.practical ? " · Code" : ""}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-relaxed font-medium text-ink">{q.text}</p>
                      {q.trap && (
                        <p className="mt-1.5 text-xs text-muted">
                          Most picked wrong answer:{" "}
                          <strong className="font-medium text-ink">{q.trap.id}</strong> ({q.trap.count}×) —{" "}
                          {q.trap.text}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 sm:w-52 sm:justify-end">
                  {q.wrongPercent !== null ? (
                    <>
                      <div className="w-28 sm:w-24">
                        <Meter
                          value={q.wrongPercent}
                          tone={q.wrongPercent >= 50 ? "danger" : q.wrongPercent >= 30 ? "gold" : "brand"}
                          label={`${q.wrongPercent}% missed`}
                        />
                      </div>
                      <div className="num w-20 text-right">
                        <span
                          className={cx(
                            "block text-sm font-semibold",
                            q.wrongPercent >= 50 ? "text-danger" : "text-ink",
                          )}
                        >
                          {q.wrongPercent}% missed
                        </span>
                        <span className="block text-[11px] text-muted">
                          {q.wrong}/{q.marked}
                          {q.skipped > 0 ? ` · ${q.skipped} skip` : ""}
                        </span>
                      </div>
                    </>
                  ) : (
                    <span className="text-xs text-muted">No attempts yet</span>
                  )}
                </div>
              </div>
            ))}
          </Panel>
        )}
      </Section>
      </div>
    </>
  );
}
