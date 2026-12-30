"use client";

import { useMemo, useState } from "react";
import { AethriaBody } from "@/components/aethria-mascot";
import { ArrowDown, ArrowLeft, ChevronRight, Printer, Search, ShieldCheck, X } from "@/components/icons";
import Link from "@/components/link";
import { KpiCard } from "@/components/management/charts";
import { ExamFeedbackButton } from "@/components/management/exam-feedback-modal";
import { ExamPdfReport } from "@/components/management/exam-pdf-report";
import { ManagerWelcomeOverlay, ShareReportButton } from "@/components/management/exam-share-welcome";
import { Avatar, Badge, Button, Empty, Meter, Panel, Section, cx } from "@/components/ui";
import {
  classifyObservedDifficulty,
  type DifficultyThresholds,
  type IntegrityReviewStatus,
  type ObservedDifficulty,
} from "@/lib/exam-report-analytics";
import { fmtDateTime, fmtDuration } from "@/lib/format";
import { buildCsv } from "@/lib/management-analytics";
import type { ExamStudentReportRow, getManagementExamDetail } from "@/server/management-ops";

type Detail = NonNullable<Awaited<ReturnType<typeof getManagementExamDetail>>>;
type FilterStatus = "all" | "passed" | "failed" | "pending_review" | "not_taken" | "review_required";
type SortKey = "rank" | "lowest" | "name" | "time" | "risk";

const STATUS_BADGE: Record<
  ExamStudentReportRow["status"],
  { label: string; tone: "brand" | "danger" | "warn" | "gold" | "neutral" }
> = {
  passed: { label: "Passed", tone: "brand" },
  failed: { label: "Below pass", tone: "danger" },
  pending_review: { label: "Pending eval", tone: "warn" },
  in_progress: { label: "In progress", tone: "gold" },
  not_taken: { label: "Not taken", tone: "neutral" },
};

const INTEGRITY_LABEL: Record<IntegrityReviewStatus, { label: string; tone: "neutral" | "warn" | "danger" }> = {
  no_flags: { label: "No flags", tone: "neutral" },
  monitor_notice: { label: "Monitor notice", tone: "warn" },
  review_required: { label: "Review required", tone: "danger" },
};

const DIFF_BADGE: Record<ObservedDifficulty, { label: string; cls: string }> = {
  easy: {
    label: "Easy",
    cls: "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-800/60 dark:bg-teal-950/60 dark:text-teal-300",
  },
  moderate: {
    label: "Moderate",
    cls: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300",
  },
  difficult: {
    label: "Difficult",
    cls: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-300",
  },
  unrated: {
    label: "Unrated",
    cls: "border-line bg-sunken text-muted",
  },
};

const THRESHOLD_PRESETS: { id: string; label: string; value: DifficultyThresholds }[] = [
  { id: "strict", label: "Strict (80% / 50%)", value: { easyMinAccuracy: 80, moderateMinAccuracy: 50 } },
  { id: "standard", label: "Standard (75% / 45%)", value: { easyMinAccuracy: 75, moderateMinAccuracy: 45 } },
  { id: "flexible", label: "Flexible (70% / 40%)", value: { easyMinAccuracy: 70, moderateMinAccuracy: 40 } },
];

const QTYPE_TEXT: Record<string, string> = {
  text: "MCQ",
  code: "Code MCQ",
  image: "Image MCQ",
  practical: "Coding",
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
  mode = "management",
}: {
  detail: Detail;
  viewerName: string;
  viewerRoleLabel: string;
  showWelcome?: boolean;
  sharedBy?: string;
  mode?: "management" | "teacher";
}) {
  const isTeacher = mode === "teacher";
  const {
    exam,
    summary,
    distribution,
    timeDistribution,
    questionsSortedByNeed,
    topicIntelligence,
    insights,
    supportCases,
    integrity,
    students,
  } = detail;

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<FilterStatus>("all");
  const [sort, setSort] = useState<SortKey>("rank");
  const [showAllQuestions, setShowAllQuestions] = useState(false);
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>(null);
  const [thresholdPreset, setThresholdPreset] = useState<string>("standard");
  const [preparingPdf, setPreparingPdf] = useState(false);

  const activeThresholds = useMemo(
    () => THRESHOLD_PRESETS.find((p) => p.id === thresholdPreset)?.value ?? detail.thresholds,
    [thresholdPreset, detail.thresholds],
  );

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = students.filter((s) => {
      if (status === "review_required") {
        if (s.integrityStatus !== "review_required") return false;
      } else if (status !== "all" && s.status !== status) {
        return false;
      }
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

  const visibleQuestions = showAllQuestions ? questionsSortedByNeed : questionsSortedByNeed.slice(0, 8);
  const maxDistCount = useMemo(() => Math.max(1, ...distribution.map((b) => b.count)), [distribution]);
  const hasPartialMarks = useMemo(() => students.some((s) => s.partialCount > 0), [students]);
  const studentById = useMemo(() => new Map(students.map((s) => [s.studentId, s])), [students]);

  const studentHref = (s: ExamStudentReportRow): string | null => {
    if (!isTeacher) return `/management/students/${s.studentId}`;
    if (s.attemptId) return `/attempts/${s.attemptId}`;
    if (s.primaryBatchId) return `/classes/${s.primaryBatchId}/people/${s.studentId}`;
    return null;
  };

  const downloadCsv = () => {
    const headers = [
      "Rank",
      "Student Name",
      "Student ID / Roll No",
      "Batch",
      "Attempt Status",
      "Grading Status",
      "Passing Status",
      "Obtained Marks",
      "Max Marks",
      "Score %",
      "Correct",
      "Partial",
      "Incorrect",
      "Unanswered",
      "Time Taken",
      "Attempt #",
      "Integrity Status",
      "Recorded Events",
      "Submitted At",
    ];
    const rows = filteredStudents.map((s) => [
      s.rank ?? "—",
      s.name,
      s.rollNumber || "—",
      s.batchNames.join("; ") || "—",
      s.attemptStatus,
      s.gradingStatus,
      STATUS_BADGE[s.status].label,
      s.score ?? "—",
      s.totalMarks,
      s.percentage ?? "—",
      s.correctCount,
      s.partialCount,
      s.wrongCount,
      s.skippedCount,
      s.timeTaken > 0 ? fmtDuration(s.timeTaken) : "—",
      s.attemptNo || "—",
      INTEGRITY_LABEL[s.integrityStatus].label,
      s.eventCount,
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

  const handlePrintPdf = async () => {
    if (preparingPdf) return;
    setPreparingPdf(true);
    try {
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
    document.title = `${exam.title} - Exam Report Card - CodeCitadel`;
    const restore = () => {
      document.title = prevTitle;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
    setTimeout(restore, 1500);
  };

  const passPctBar =
    summary.gradedCount > 0 ? Math.round((summary.passCount / summary.gradedCount) * 100) : 0;

  return (
    <>
      {/* Dedicated Print-Only Enterprise PDF Document (Zero Blank Pages) */}
      <ExamPdfReport
        detail={detail}
        students={filteredStudents}
        isFiltered={Boolean(query || status !== "all")}
        thresholds={activeThresholds}
        viewerName={viewerName}
        viewerRoleLabel={viewerRoleLabel}
      />

      {/* Interactive Web UI */}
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
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {!isTeacher ? (
            <Link
              href="/management/exams"
              className="hidden items-center gap-1.5 text-sm font-medium text-muted hover:text-ink lg:inline-flex"
            >
              <ArrowLeft className="size-4" /> Back to Exams
            </Link>
          ) : (
            <p className="text-sm text-muted">
              Full exam intelligence, student report cards, and exportable PDF summary.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            {!isTeacher && (
              <>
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
              </>
            )}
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

        {/* ================================================================= */}
        {/* 1. WHAT HAPPENED? — EXECUTIVE EXAMINATION OVERVIEW                */}
        {/* ================================================================= */}
        <Panel className="overflow-hidden">
          <div
            className="border-b border-line p-5 sm:p-6"
            style={{
              backgroundImage:
                "linear-gradient(100deg, rgba(79, 70, 229, 0.05) 0%, rgba(20, 184, 166, 0.04) 100%)",
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold tracking-wider text-brand-strong uppercase">
                    {exam.subject} · {exam.kind === "quiz" ? "Quiz" : "Examination"}
                  </span>
                  <Badge tone={exam.phase === "open" ? "brand" : exam.phase === "upcoming" ? "gold" : "neutral"}>
                    {exam.phase === "open" ? "Open now" : exam.phase === "upcoming" ? "Upcoming" : "Closed"}
                  </Badge>
                  <Badge tone="neutral">
                    {exam.examType === "open" ? "Open access" : "Classroom"}
                  </Badge>
                </div>

                <h1 className="mt-2 text-xl font-semibold tracking-tight break-words sm:text-2xl">
                  {exam.title}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                  <span>
                    Faculty:{" "}
                    {isTeacher ? (
                      <strong className="font-medium text-ink">{exam.teacherName}</strong>
                    ) : (
                      <Link href={`/management/teachers/${exam.teacherId}`} className="font-medium text-ink hover:underline">
                        {exam.teacherName}
                      </Link>
                    )}
                  </span>
                  <span aria-hidden className="text-line-strong">·</span>
                  <span>
                    {exam.examType === "open"
                      ? "Open to everyone on CodeCitadel"
                      : exam.batches.length > 0
                        ? exam.batches.map((b, idx) => (
                            <span key={b.id}>
                              {idx > 0 && ", "}
                              <Link
                                href={isTeacher ? `/classes/${b.id}` : `/management/classrooms/${b.id}`}
                                className="font-medium text-ink hover:underline"
                              >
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

              {/* Cute CodeCitadel Aethria Intelligence Pill */}
              <div className="hidden items-center gap-2.5 rounded-2xl border border-brand-pale/70 bg-surface/90 px-3.5 py-2 sm:flex">
                <span className="grid size-9 shrink-0 place-items-center">
                  <AethriaBody mood="calm" />
                </span>
                <div className="text-xs leading-tight">
                  <p className="font-semibold text-ink">Academic Intelligence</p>
                  <p className="text-muted">Verified live exam records</p>
                </div>
              </div>
            </div>

            {/* Population Clarity Bar — Explicit Denominators */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              {summary.registeredCount !== null && (
                <span className="num inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-muted">
                  Registered <strong className="text-ink">{summary.registeredCount}</strong>
                </span>
              )}
              <span className="num inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-muted">
                Participants <strong className="text-ink">{summary.participantCount}</strong>
              </span>
              <span className="num inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-muted">
                Submitted <strong className="text-ink">{summary.submittedCount}</strong>
              </span>
              <span className="num inline-flex items-center gap-1.5 rounded-full border border-teal-200/80 bg-teal-50/80 px-3 py-1 text-teal-800 dark:border-teal-800/60 dark:bg-teal-950/50 dark:text-teal-300">
                Graded <strong>{summary.gradedCount}</strong>
              </span>
              {summary.pendingReviewCount > 0 && (
                <span className="num inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50/80 px-3 py-1 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
                  Pending evaluation <strong>{summary.pendingReviewCount}</strong>
                </span>
              )}
              {summary.inProgressCount > 0 && (
                <span className="num inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-muted">
                  In progress <strong className="text-ink">{summary.inProgressCount}</strong>
                </span>
              )}
              {summary.notTakenCount > 0 && (
                <span className="num inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-muted">
                  Not taken <strong className="text-ink">{summary.notTakenCount}</strong>
                </span>
              )}
            </div>
          </div>

          {/* 6 Balanced Enterprise KPI Cards (2x3 on desktop, 2x3 on mobile) */}
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 sm:p-6">
            <KpiCard
              label="Average Score"
              value={summary.avgScore !== null ? `${summary.avgScore}%` : "—"}
              sub={
                summary.medianScore !== null
                  ? `Median ${summary.medianScore}% · of ${summary.gradedCount} graded`
                  : "Awaiting graded papers"
              }
              accent={summary.avgScore !== null && summary.avgScore >= 70 ? "teal" : undefined}
            />
            <KpiCard
              label="Pass Rate"
              value={summary.passRate !== null ? `${summary.passRate}%` : "—"}
              sub={
                summary.gradedCount > 0
                  ? `${summary.passCount} passed · ${summary.failCount} below pass`
                  : `Pass mark ${exam.passingMarks}/${exam.totalMarks}`
              }
              accent={summary.passRate !== null && summary.passRate < 60 ? "danger" : "teal"}
            />
            <KpiCard
              label="Score Range"
              value={
                summary.highestScore !== null && summary.lowestScore !== null
                  ? `${summary.highestScore}% – ${summary.lowestScore}%`
                  : "—"
              }
              sub={summary.gradedCount > 0 ? "Highest – Lowest graded" : "No graded range yet"}
            />
            <KpiCard
              label="Completion & Grading"
              value={
                summary.registeredCount !== null
                  ? `${summary.submittedCount} / ${summary.registeredCount}`
                  : summary.submittedCount
              }
              sub={
                summary.pendingReviewCount > 0
                  ? `${summary.gradedCount} graded · ${summary.pendingReviewCount} pending`
                  : `${summary.gradedCount} graded · ${summary.notTakenCount} not taken`
              }
            />
            <KpiCard
              label="Avg Completion Time"
              value={summary.avgTimeSeconds !== null ? fmtDuration(summary.avgTimeSeconds) : "—"}
              sub={`of ${exam.duration}m allowed · ${summary.submittedCount} submitted`}
            />
            <KpiCard
              label="Paper Structure"
              value={`${exam.totalMarks} marks`}
              sub={`${exam.questionCount} Qs · Pass ${exam.passingMarks}${exam.negativeMarking ? ` · -${exam.negativeMarking} neg` : ""}`}
            />
          </div>
        </Panel>

        {/* ================================================================= */}
        {/* 2. HOW DID STUDENTS PERFORM? — DISTRIBUTION & STUDENT REPORT CARD */}
        {/* ================================================================= */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Score Distribution + Pass vs Fail */}
          <Section
            title="Score Distribution"
            end={<span className="num text-xs text-muted">Denominator: {summary.gradedCount} graded</span>}
          >
            <Panel className="flex h-full flex-col justify-between p-5">
              {summary.gradedCount === 0 ? (
                <p className="text-sm text-muted">
                  Distribution bars appear once submitted attempts finish grading.
                </p>
              ) : (
                <>
                  {/* Pass vs Fail ratio bar */}
                  <div className="mb-5 rounded-xl bg-sunken/70 p-3.5">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-teal-700 dark:text-teal-300">
                        Passed: <strong className="num">{summary.passCount}</strong> ({passPctBar}%)
                      </span>
                      <span className="font-medium text-danger">
                        Below pass: <strong className="num">{summary.failCount}</strong> ({100 - passPctBar}%)
                      </span>
                    </div>
                    <div className="flex h-2.5 overflow-hidden rounded-full bg-danger/25">
                      <div
                        className="h-full bg-teal-600 transition-all dark:bg-teal-400"
                        style={{ width: `${passPctBar}%` }}
                      />
                    </div>
                    <div className="num mt-2 flex items-center justify-between text-[11px] text-muted">
                      <span>Avg: {summary.avgScoreExact ?? summary.avgScore}%</span>
                      <span>Median: {summary.medianScore}%</span>
                      <span>
                        Range: {summary.lowestScore}%–{summary.highestScore}%
                      </span>
                    </div>
                  </div>

                  {/* 5-Bracket Histogram (desktop) + Horizontal bars (mobile) */}
                  <ol className="hidden grid-cols-5 gap-3 sm:grid">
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
                          className="flex min-h-36 flex-col text-center"
                        >
                          <span className="flex flex-1 flex-col justify-end border-b border-line-strong pb-0.5">
                            <span className={cx("num mb-1 text-sm font-semibold", !b.count && "text-muted")}>
                              {b.count}
                            </span>
                            {b.count > 0 && (
                              <span
                                aria-hidden
                                className={cx("mx-auto w-3/5 max-w-12 rounded-t-lg", tone)}
                                style={{ height: `${Math.max(10, (b.count / maxDistCount) * 76)}%` }}
                              />
                            )}
                          </span>
                          <span className="num mt-2 text-xs font-medium text-ink">{b.label}%</span>
                          <span className="num text-[11px] text-muted">{b.percent}%</span>
                        </li>
                      );
                    })}
                  </ol>

                  <div className="space-y-3 sm:hidden">
                    {distribution.map((b) => (
                      <div key={b.label}>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="font-medium text-ink">{b.label}%</span>
                          <span className="num text-muted">
                            {b.count} ({b.percent}%)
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

          {/* Completion-Time Distribution */}
          <Section
            title="Completion-Time Distribution"
            end={<span className="num text-xs text-muted">Limit: {exam.duration} min</span>}
          >
            <Panel className="flex h-full flex-col justify-between p-5">
              {summary.avgTimeSeconds === null ? (
                <p className="text-sm text-muted">
                  Completion-time distribution appears once students submit attempts.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between rounded-xl bg-sunken/70 px-3.5 py-2.5">
                    <span className="text-xs font-medium text-muted">Average time taken</span>
                    <span className="num text-base font-semibold text-ink">
                      {fmtDuration(summary.avgTimeSeconds)}{" "}
                      <span className="text-xs font-normal text-muted">
                        ({Math.round((summary.avgTimeSeconds / (exam.duration * 60)) * 100)}% of limit)
                      </span>
                    </span>
                  </div>

                  <div className="space-y-3.5">
                    {timeDistribution.map((b) => (
                      <div key={b.label}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span>
                            <strong className="font-medium text-ink">{b.label}</strong>{" "}
                            <span className="num text-muted">({b.rangeText})</span>
                          </span>
                          <span className="num text-muted">
                            <strong className="text-ink">{b.count}</strong> ({b.percent}%)
                          </span>
                        </div>
                        <Meter value={b.percent} tone="brand" label={`${b.label}: ${b.count}`} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Panel>
          </Section>
        </div>

        {/* Upgraded Student Performance Report Card */}
        <Section
          title={`Student Performance Report Card (${students.length})`}
          end={
            filteredStudents.length !== students.length && (
              <span className="num text-xs text-muted">
                Showing {filteredStudents.length} of {students.length}
              </span>
            )
          }
        >
          <div className="space-y-4">
            {/* Visible Notation & Integrity Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-sunken/50 px-3.5 py-2 text-xs text-muted">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-medium text-ink">Answer legend:</span>
                <span>
                  <strong className="text-teal-700 dark:text-teal-400">✓</strong> Correct
                </span>
                {hasPartialMarks && (
                  <span>
                    <strong className="text-amber-600 dark:text-amber-400">½</strong> Partial
                  </span>
                )}
                <span>
                  <strong className="text-danger">✕</strong> Incorrect
                </span>
                <span>
                  <strong className="text-ink">–</strong> Unanswered
                </span>
              </div>
              <span className="text-[11px]">
                Integrity labels reflect automated session events and never imply malpractice on their own.
              </span>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                {(
                  [
                    ["all", `All (${students.length})`],
                    ["passed", `Passed (${summary.passCount})`],
                    ["failed", `Below pass (${summary.failCount})`],
                    ...(summary.pendingReviewCount > 0
                      ? ([["pending_review", `Pending eval (${summary.pendingReviewCount})`]] as const)
                      : []),
                    ...(summary.notTakenCount > 0
                      ? ([["not_taken", `Not taken (${summary.notTakenCount})`]] as const)
                      : []),
                    ...(summary.flaggedIntegrityCount > 0
                      ? ([["review_required", `Review required (${summary.flaggedIntegrityCount})`]] as const)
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
                        ? "border-brand bg-brand-soft text-brand-strong"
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
                    placeholder="Search student name or ID..."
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
                  <option value="rank">Sort: Rank (Highest first)</option>
                  <option value="name">Sort: Name A–Z</option>
                  <option value="lowest">Sort: Lowest score</option>
                  <option value="time">Sort: Time taken</option>
                  <option value="risk">Sort: Integrity events</option>
                </select>

                {(query || status !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setStatus("all");
                    }}
                    className="inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-medium text-brand-strong hover:bg-sunken"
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
                {/* Mobile / iPhone Card View */}
                <div className="space-y-3 md:hidden">
                  {filteredStudents.map((s) => {
                    const st = STATUS_BADGE[s.status];
                    const tone = scoreTone(s.percentage);
                    const integ = INTEGRITY_LABEL[s.integrityStatus];
                    const subtitle = [s.rollNumber, s.batchNames[0]].filter(Boolean).join(" · ") || s.email;
                    const href = studentHref(s);
                    const cardBody = (
                      <>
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
                              {s.score !== null ? `${s.score}/${s.totalMarks}` : "Marks"}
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
                            <p className="mt-0.5 text-[11px] text-muted">✓ / ✕ / –</p>
                          </div>
                          <div>
                            <p className="num text-sm font-semibold text-ink">
                              {s.timeTaken > 0 ? fmtDuration(s.timeTaken) : "—"}
                            </p>
                            <p
                              className={cx(
                                "mt-0.5 text-[11px]",
                                s.integrityStatus === "review_required"
                                  ? "font-medium text-danger"
                                  : s.integrityStatus === "monitor_notice"
                                    ? "font-medium text-warn"
                                    : "text-muted",
                              )}
                            >
                              {s.status === "not_taken" ? "Not started" : integ.label}
                            </p>
                          </div>
                        </div>
                      </>
                    );

                    return href ? (
                      <Link
                        key={s.studentId}
                        href={href}
                        className="block rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-sunken"
                      >
                        {cardBody}
                      </Link>
                    ) : (
                      <div key={s.studentId} className="rounded-2xl border border-line bg-surface p-4">
                        {cardBody}
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Spacious Table */}
                <div className="hidden overflow-hidden rounded-2xl border border-line bg-surface md:block">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-line bg-sunken/60">
                        <th className="w-16 py-3 pr-2 pl-5 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                          Rank
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                          Student &amp; ID
                        </th>
                        <th className="w-44 px-4 py-3 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                          Score
                        </th>
                        <th className="w-48 px-4 py-3 text-left text-xs font-semibold tracking-wide text-muted uppercase">
                          Answers (✓/✕/–) &amp; Time
                        </th>
                        <th className="w-48 py-3 pr-5 pl-4 text-right text-xs font-semibold tracking-wide text-muted uppercase">
                          Status &amp; Review
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filteredStudents.map((s) => {
                        const st = STATUS_BADGE[s.status];
                        const integ = INTEGRITY_LABEL[s.integrityStatus];
                        const tone = scoreTone(s.percentage);
                        const subtitle = [s.rollNumber, s.batchNames[0]].filter(Boolean).join(" · ") || s.email;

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
                              {(() => {
                                const href = studentHref(s);
                                const inner = (
                                  <div className="flex items-center gap-3.5">
                                    <Avatar name={s.name} photo={s.photo} className="size-10 shrink-0 text-xs" />
                                    <div className="min-w-0">
                                      <span className="block text-[15px] leading-snug font-semibold text-ink transition-colors group-hover:text-brand-strong">
                                        {s.name}
                                      </span>
                                      <span className="mt-0.5 block truncate text-xs text-muted">{subtitle}</span>
                                    </div>
                                  </div>
                                );
                                return href ? <Link href={href}>{inner}</Link> : inner;
                              })()}
                            </td>

                            <td className="px-4 py-4 align-middle">
                              {s.percentage !== null ? (
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-2.5">
                                    <span className={cx("num text-base font-semibold", tone.text)}>
                                      {s.percentage}%
                                    </span>
                                    <span className="h-1.5 w-16 overflow-hidden rounded-full bg-line" aria-hidden>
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
                                    <span className="text-teal-700 dark:text-teal-400">{s.correctCount}✓</span>
                                    {s.partialCount > 0 && (
                                      <>
                                        <span className="mx-1 text-line-strong">·</span>
                                        <span className="text-amber-600 dark:text-amber-400">{s.partialCount}½</span>
                                      </>
                                    )}
                                    <span className="mx-1.5 text-line-strong">·</span>
                                    <span className="text-danger">{s.wrongCount}✕</span>
                                    <span className="mx-1.5 text-line-strong">·</span>
                                    <span className="text-muted">{s.skippedCount}–</span>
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
                                      {s.needsReviewCount} Qs pending grading
                                    </span>
                                  )}
                                  {s.status !== "not_taken" && (
                                    <span
                                      className={cx(
                                        "mt-1 block text-[11px]",
                                        s.integrityStatus === "review_required"
                                          ? "font-medium text-danger"
                                          : s.integrityStatus === "monitor_notice"
                                            ? "font-medium text-warn"
                                            : "text-muted",
                                      )}
                                    >
                                      {integ.label}
                                      {s.eventCount > 0 ? ` (${s.eventCount})` : ""}
                                    </span>
                                  )}
                                </div>
                                {(() => {
                                  const href = studentHref(s);
                                  if (!href) return null;
                                  if (isTeacher && s.attemptId) {
                                    return (
                                      <Link
                                        href={href}
                                        className={cx(
                                          "shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
                                          s.needsReviewCount > 0
                                            ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                            : "border-line bg-surface text-brand-strong hover:border-brand hover:bg-brand-soft",
                                        )}
                                      >
                                        {s.needsReviewCount > 0 ? "Mark" : "Open"}
                                      </Link>
                                    );
                                  }
                                  return (
                                    <Link
                                      href={href}
                                      aria-label={`Open ${s.name}'s profile`}
                                      className="grid size-8 shrink-0 place-items-center rounded-lg text-muted transition-colors group-hover:bg-surface group-hover:text-brand-strong"
                                    >
                                      <ChevronRight className="size-4" />
                                    </Link>
                                  );
                                })()}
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

        {/* ================================================================= */}
        {/* 3. WHY DID THEY PERFORM THIS WAY? — TOPIC & QUESTION INTELLIGENCE */}
        {/* ================================================================= */}
        <Section
          title="Topic-Wise Academic Intelligence"
          end={
            <span className="text-xs text-muted">
              {topicIntelligence.metadataAvailable
                ? `${topicIntelligence.taggedQuestionCount} of ${topicIntelligence.totalQuestionCount} Qs tagged`
                : "Metadata-honest breakdown"}
            </span>
          }
        >
          <div className="space-y-4">
            {topicIntelligence.metadataAvailable ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {topicIntelligence.topics.map((t) => {
                  const obs = classifyObservedDifficulty(t.avgAccuracy, activeThresholds);
                  const dBadge = DIFF_BADGE[obs];
                  return (
                    <Panel key={t.key} className="flex flex-col justify-between p-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-ink">{t.label}</h3>
                          <span className={cx("rounded-full border px-2 py-0.5 text-[11px] font-medium", dBadge.cls)}>
                            {dBadge.label}
                          </span>
                        </div>
                        <p className="num mt-1 text-xs text-muted">
                          {t.questionCount} Qs · {t.totalMarks} marks · {t.strugglingCount} struggling (&lt;50%)
                        </p>
                      </div>
                      <div className="mt-3.5 space-y-2">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="text-muted">Avg accuracy</span>
                          <span className="num text-base font-semibold text-ink">
                            {t.avgAccuracy !== null ? `${t.avgAccuracy}%` : "—"}
                          </span>
                        </div>
                        <Meter
                          value={t.avgAccuracy ?? 0}
                          tone={obs === "difficult" ? "danger" : obs === "moderate" ? "gold" : "brand"}
                          label={`${t.label}: ${t.avgAccuracy ?? 0}%`}
                        />
                        {t.highestStudent && t.lowestStudent && (
                          <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2 text-[11px] text-muted">
                            <span className="truncate">
                              High: <strong className="text-ink">{t.highestStudent.name}</strong> ({t.highestStudent.accuracy}%)
                            </span>
                            <span className="truncate">
                              Low: <strong className="text-ink">{t.lowestStudent.name}</strong> ({t.lowestStudent.accuracy}%)
                            </span>
                          </div>
                        )}
                      </div>
                    </Panel>
                  );
                })}
              </div>
            ) : (
              <>
                <Panel className="border-brand-pale/80 bg-brand-soft/40 p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold tracking-wider text-brand-strong uppercase">
                        Topic Metadata Not Yet Tagged on Questions
                      </p>
                      <p className="mt-1 text-sm text-ink">
                        Questions in this exam do not carry individual <code className="rounded bg-surface px-1.5 py-0.5 text-xs">topic</code> tags yet, so CodeCitadel does not invent synthetic topic classifications.
                        {topicIntelligence.examModules.length > 0 && (
                          <> Exam-level syllabus modules linked: <strong>{topicIntelligence.examModules.join(", ")}</strong>.</>
                        )}
                      </p>
                    </div>
                  </div>
                  <details className="mt-3 rounded-xl border border-line bg-surface">
                    <summary className="px-3.5 py-2.5 text-xs font-medium text-brand-strong">
                      Recommended question-tagging schema to enable Topic-Wise Intelligence
                    </summary>
                    <div className="grid gap-2.5 border-t border-line p-3.5 sm:grid-cols-3">
                      {topicIntelligence.recommendedTaggingFields.map((f) => (
                        <div key={f.field} className="rounded-lg bg-sunken/70 p-2.5 text-xs">
                          <code className="font-semibold text-brand-strong">{f.field}</code>
                          <p className="mt-1 font-mono text-[11px] text-ink">{f.example}</p>
                          <p className="mt-1 text-muted">{f.purpose}</p>
                        </div>
                      ))}
                    </div>
                  </details>
                </Panel>

                {/* Genuine Existing Question Metadata Breakdown (Authored Difficulty + Question Type) */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {topicIntelligence.byDifficulty.map((grp) => {
                    const obs = classifyObservedDifficulty(grp.avgAccuracy, activeThresholds);
                    const dBadge = DIFF_BADGE[obs];
                    return (
                      <Panel key={grp.key} className="flex flex-col justify-between p-4">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold text-ink">{grp.label}</h3>
                            <span className={cx("rounded-full border px-2 py-0.5 text-[11px] font-medium", dBadge.cls)}>
                              Obs: {dBadge.label}
                            </span>
                          </div>
                          <p className="num mt-1 text-xs text-muted">
                            {grp.questionCount} Qs · {grp.totalMarks} marks · {grp.strugglingCount} below 50%
                          </p>
                        </div>
                        <div className="mt-3 space-y-2">
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="text-muted">Batch accuracy</span>
                            <span className="num text-base font-semibold text-ink">
                              {grp.avgAccuracy !== null ? `${grp.avgAccuracy}%` : "—"}
                            </span>
                          </div>
                          <Meter
                            value={grp.avgAccuracy ?? 0}
                            tone={obs === "difficult" ? "danger" : obs === "moderate" ? "gold" : "brand"}
                            label={`${grp.label}: ${grp.avgAccuracy ?? 0}%`}
                          />
                          {grp.highestStudent && grp.lowestStudent && (
                            <div className="flex items-center justify-between gap-2 border-t border-line pt-2 text-[11px] text-muted">
                              <span className="truncate">
                                High: <strong className="text-ink">{grp.highestStudent.name}</strong> ({grp.highestStudent.accuracy}%)
                              </span>
                              <span className="truncate">
                                Low: <strong className="text-ink">{grp.lowestStudent.name}</strong> ({grp.lowestStudent.accuracy}%)
                              </span>
                            </div>
                          )}
                        </div>
                      </Panel>
                    );
                  })}
                  {topicIntelligence.byQuestionType.length > 1 &&
                    topicIntelligence.byQuestionType.map((grp) => {
                      const obs = classifyObservedDifficulty(grp.avgAccuracy, activeThresholds);
                      return (
                        <Panel key={`type-${grp.key}`} className="flex flex-col justify-between p-4">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-semibold text-ink">{grp.label}</h3>
                              <Badge tone="neutral">Format</Badge>
                            </div>
                            <p className="num mt-1 text-xs text-muted">
                              {grp.questionCount} Qs · {grp.totalMarks} marks
                            </p>
                          </div>
                          <div className="mt-3 space-y-2">
                            <div className="flex items-baseline justify-between text-xs">
                              <span className="text-muted">Batch accuracy</span>
                              <span className="num text-base font-semibold text-ink">
                                {grp.avgAccuracy !== null ? `${grp.avgAccuracy}%` : "—"}
                              </span>
                            </div>
                            <Meter
                              value={grp.avgAccuracy ?? 0}
                              tone={obs === "difficult" ? "danger" : obs === "moderate" ? "gold" : "brand"}
                              label={`${grp.label}: ${grp.avgAccuracy ?? 0}%`}
                            />
                          </div>
                        </Panel>
                      );
                    })}
                </div>
              </>
            )}
          </div>
        </Section>

        {/* Question-Level Analysis */}
        <Section
          title={`Question-Level Analysis (${questionsSortedByNeed.length})`}
          end={
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Observed difficulty threshold preset"
                value={thresholdPreset}
                onChange={(e) => setThresholdPreset(e.target.value)}
                className="field min-h-9! w-auto! py-1! text-xs"
              >
                {THRESHOLD_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    Thresholds: {p.label}
                  </option>
                ))}
              </select>
              {questionsSortedByNeed.length > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAllQuestions((v) => !v)}
                  className="min-h-9 rounded-lg px-2.5 text-xs font-medium text-brand-strong hover:bg-sunken"
                >
                  {showAllQuestions ? "Show top 8 priority" : `Show all ${questionsSortedByNeed.length}`}
                </button>
              )}
            </div>
          }
        >
          <p className="mb-3 text-xs text-muted">
            Sorted by lowest accuracy, then highest incorrect count, then highest unanswered count.{" "}
            <strong>Observed difficulty</strong> reflects student accuracy in this exam (&ge;{activeThresholds.easyMinAccuracy}% Easy,{" "}
            {activeThresholds.moderateMinAccuracy}–{activeThresholds.easyMinAccuracy - 1}% Moderate, &lt;{activeThresholds.moderateMinAccuracy}% Difficult), not absolute question quality.
          </p>

          {questionsSortedByNeed.length === 0 ? (
            <Empty title="No questions found for this exam" />
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {visibleQuestions.map((q) => {
                const obs = classifyObservedDifficulty(q.accuracyPercent, activeThresholds);
                const dBadge = DIFF_BADGE[obs];
                const isExpanded = expandedQuestionId === q.id;

                return (
                  <div key={q.id} className="p-4 sm:px-5 sm:py-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="num rounded-md bg-sunken px-2 py-0.5 text-xs font-semibold text-ink">
                            Q{q.n}
                          </span>
                          <span className={cx("rounded-full border px-2 py-0.5 text-[11px] font-medium", dBadge.cls)}>
                            {dBadge.label}
                          </span>
                          <span className="rounded-md bg-sunken px-2 py-0.5 text-[11px] text-muted">
                            {QTYPE_TEXT[q.questionType] ?? q.questionType} · {q.marks}m
                          </span>
                          {q.topic && (
                            <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand-strong">
                              {q.topic}
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-sm leading-relaxed font-medium text-ink">{q.text}</p>

                        <div className="num mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                          <span className="font-medium text-teal-700 dark:text-teal-400">{q.correctCount}✓ correct</span>
                          {q.partialCount > 0 && (
                            <span className="font-medium text-amber-600 dark:text-amber-400">{q.partialCount}½ partial</span>
                          )}
                          <span className="font-medium text-danger">{q.incorrectCount}✕ incorrect</span>
                          <span>{q.unansweredCount}– unanswered</span>
                          {q.pendingCount > 0 && (
                            <span className="text-warn">{q.pendingCount} pending eval</span>
                          )}
                        </div>

                        {q.mostWrongOption && (
                          <p className="mt-1.5 text-xs text-muted">
                            Most chosen wrong option:{" "}
                            <strong className="font-medium text-ink">{q.mostWrongOption.id}</strong> (
                            {q.mostWrongOption.count}× · {q.mostWrongOption.percent}%) — {q.mostWrongOption.text}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-3 sm:w-52 sm:flex-col sm:items-end sm:justify-start">
                        {q.accuracyPercent !== null ? (
                          <div className="flex items-center gap-3 sm:w-full">
                            <div className="w-24 flex-1">
                              <Meter
                                value={q.accuracyPercent}
                                tone={obs === "difficult" ? "danger" : obs === "moderate" ? "gold" : "brand"}
                                label={`Q${q.n} accuracy ${q.accuracyPercent}%`}
                              />
                            </div>
                            <div className="num text-right">
                              <span
                                className={cx(
                                  "block text-sm font-semibold",
                                  obs === "difficult"
                                    ? "text-danger"
                                    : obs === "easy"
                                      ? "text-teal-700 dark:text-teal-300"
                                      : "text-ink",
                                )}
                              >
                                {q.accuracyPercent}% acc
                              </span>
                              <span className="block text-[11px] text-muted">{q.evaluatedCount} graded</span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-muted">No graded responses</span>
                        )}

                        {q.optionDistribution.length > 0 && q.evaluatedCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setExpandedQuestionId(isExpanded ? null : q.id)}
                            className="text-xs font-medium text-brand-strong hover:underline"
                          >
                            {isExpanded ? "Hide option breakdown" : "Option distribution"}
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && q.optionDistribution.length > 0 && (
                      <div className="mt-3.5 space-y-2 rounded-xl border border-line bg-sunken/50 p-3">
                        {q.optionDistribution.map((opt) => (
                          <div key={opt.id} className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-3 text-xs">
                            <div className="min-w-0">
                              <span className="flex items-center gap-1.5">
                                <span
                                  className={cx(
                                    "num inline-grid size-5 shrink-0 place-items-center rounded text-[11px] font-semibold",
                                    opt.isCorrect
                                      ? "bg-teal-600 text-white"
                                      : "bg-surface text-muted ring-1 ring-line",
                                  )}
                                >
                                  {opt.id}
                                </span>
                                <span className={cx("truncate", opt.isCorrect ? "font-medium text-ink" : "text-muted")}>
                                  {opt.text}
                                </span>
                                {opt.isCorrect && (
                                  <span className="shrink-0 text-[10px] font-semibold text-teal-700 dark:text-teal-400">
                                    Correct
                                  </span>
                                )}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                                <div
                                  className={cx(
                                    "h-full rounded-full",
                                    opt.isCorrect ? "bg-teal-600" : "bg-brand/70",
                                  )}
                                  style={{ width: `${opt.percent}%` }}
                                />
                              </div>
                              <span className="num w-11 text-right text-[11px] text-muted">
                                {opt.count} ({opt.percent}%)
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </Panel>
          )}
        </Section>

        {/* ================================================================= */}
        {/* 4. WHAT SHOULD FACULTY DO NEXT? — INSIGHTS, SUPPORT & INTEGRITY   */}
        {/* ================================================================= */}
        <Section
          title="Aethria Academic Insights & Faculty Recommendations"
          end={<Badge tone="brand">Automated suggestions</Badge>}
        >
          <Panel className="overflow-hidden">
            <div
              className="flex items-center gap-3.5 border-b border-line px-5 py-3.5"
              style={{
                backgroundImage:
                  "linear-gradient(95deg, rgba(79,70,229,0.06) 0%, rgba(20,184,166,0.05) 100%)",
              }}
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-brand-pale bg-surface p-1">
                <AethriaBody mood="star" />
              </span>
              <p className="text-xs leading-relaxed text-muted">
                Every suggestion below is traced directly to this exam&rsquo;s recorded numbers and labeled as an{" "}
                <strong className="text-ink">automated teaching suggestion</strong> — never a definitive judgment of student effort or ability.
              </p>
            </div>

            {insights.length === 0 ? (
              <p className="p-5 text-sm text-muted">
                Insights will appear once graded submissions are available.
              </p>
            ) : (
              <div className="grid divide-y divide-line md:grid-cols-2 md:divide-x md:divide-y-0">
                {insights.map((ins, i) => (
                  <div
                    key={ins.id}
                    className={cx("flex flex-col justify-between p-5", i >= 2 && "md:border-t md:border-line")}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge
                          tone={ins.severity === "high" ? "danger" : ins.severity === "positive" ? "brand" : "warn"}
                        >
                          {ins.category}
                        </Badge>
                        <span className="num text-xs font-medium text-muted">{ins.supportingMetric}</span>
                      </div>
                      <h3 className="mt-2.5 text-sm font-semibold text-ink">{ins.observation}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{ins.explanation}</p>
                    </div>
                    <p className="mt-3 rounded-xl bg-sunken/70 px-3 py-2 text-xs text-ink">
                      <strong className="text-brand-strong">Suggested action:</strong> {ins.suggestedAction}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </Section>

        {/* Student Support & Intervention Analysis */}
        <Section
          title={`Student Support & Intervention Analysis (${supportCases.length})`}
          end={<span className="text-xs text-muted">Transparent academic criteria</span>}
        >
          {supportCases.length === 0 ? (
            <Panel className="p-5 text-sm text-muted">
              {summary.gradedCount === 0
                ? "Support recommendations will populate once papers are graded."
                : "No graded students currently meet intervention thresholds (below passing mark, 15+ pts under batch average, or 25%+ unanswered)."}
            </Panel>
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {supportCases.map((c) => {
                const stu = studentById.get(c.studentId);
                const href = stu ? studentHref(stu) : isTeacher ? null : `/management/students/${c.studentId}`;
                return (
                <div
                  key={c.studentId}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {href ? (
                        <Link
                          href={href}
                          className="text-sm font-semibold text-ink hover:text-brand-strong hover:underline"
                        >
                          {c.name}
                        </Link>
                      ) : (
                        <span className="text-sm font-semibold text-ink">{c.name}</span>
                      )}
                      {c.rollNumber && <span className="num text-xs text-muted">{c.rollNumber}</span>}
                      <span className="num text-xs font-semibold text-danger">
                        {c.percentage !== null ? `${c.percentage}%` : "—"}
                        {c.score !== null ? ` (${c.score}/${c.totalMarks})` : ""}
                      </span>
                    </div>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {c.criteria.map((reason) => (
                        <li
                          key={reason}
                          className="rounded-md bg-sunken px-2 py-0.5 text-xs text-muted"
                        >
                          {reason}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <Badge tone={c.priority === "high" ? "danger" : "warn"}>{c.recommendedAction}</Badge>
                    {href && (
                      <Link
                        href={href}
                        className="text-xs font-medium text-brand-strong hover:underline"
                      >
                        {isTeacher && stu?.attemptId ? "Open paper →" : "Profile →"}
                      </Link>
                    )}
                  </div>
                </div>
                );
              })}
            </Panel>
          )}
        </Section>

        {/* Examination Integrity & Attempt Analytics (Strictly Separate from Scores) */}
        <Section
          title="Examination Integrity & Attempt Analytics"
          end={
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                <ShieldCheck className="size-3.5 text-brand-strong" />
                Monitoring: <strong className="text-ink capitalize">{integrity.monitoringLevel}</strong>
              </span>
              {isTeacher && (
                <Link
                  href={`/exams/${exam.id}/monitor`}
                  className="text-xs font-medium text-brand-strong hover:underline"
                >
                  Open full monitor &rarr;
                </Link>
              )}
            </div>
          }
        >
          <Panel className="space-y-5 p-5">
            <p className="rounded-xl bg-sunken/70 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
              <strong className="text-ink">Important distinction:</strong> Integrity telemetry is tracked separately from academic scores. Browser events (tab switches, focus loss, clipboard actions) are automated review signals — never proof of malpractice — and should always be verified with student context.
            </p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-line bg-surface p-3.5">
                <p className="text-[11px] font-medium tracking-wide text-muted uppercase">No Flags</p>
                <p className="num mt-1 text-xl font-semibold text-teal-700 dark:text-teal-300">
                  {integrity.noFlagsCount}
                </p>
                <p className="text-[11px] text-muted">Attempts without events</p>
              </div>
              <div className="rounded-xl border border-line bg-surface p-3.5">
                <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Monitor Notice</p>
                <p className="num mt-1 text-xl font-semibold text-warn">{integrity.monitorNoticeCount}</p>
                <p className="text-[11px] text-muted">Minor or isolated events</p>
              </div>
              <div className="rounded-xl border border-line bg-surface p-3.5">
                <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Review Required</p>
                <p className="num mt-1 text-xl font-semibold text-danger">{integrity.reviewRequiredCount}</p>
                <p className="text-[11px] text-muted">Elevated events / 3+ leaves</p>
              </div>
              <div className="rounded-xl border border-line bg-surface p-3.5">
                <p className="text-[11px] font-medium tracking-wide text-muted uppercase">Total Events</p>
                <p className="num mt-1 text-xl font-semibold text-ink">{integrity.totalEvents}</p>
                <p className="text-[11px] text-muted">Across {integrity.attemptsEvaluated} attempts</p>
              </div>
            </div>

            {integrity.eventBreakdown.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
                  Recorded Event Types
                </h3>
                <div className="flex flex-wrap gap-2">
                  {integrity.eventBreakdown.map((ev) => (
                    <span
                      key={ev.type}
                      className="num inline-flex items-center gap-1.5 rounded-full border border-line bg-sunken/70 px-3 py-1 text-xs text-ink"
                    >
                      <span>{ev.label}</span>
                      <strong className="text-brand-strong">{ev.count}</strong>
                      <span className="text-muted">({ev.studentsAffected} stu)</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {integrity.records.length > 0 && (
              <div className="divide-y divide-line overflow-hidden rounded-xl border border-line">
                {integrity.records.map((rec) => {
                  const integ = INTEGRITY_LABEL[rec.reviewStatus];
                  return (
                    <div
                      key={rec.attemptId}
                      className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={isTeacher ? `/attempts/${rec.attemptId}` : `/management/students/${rec.studentId}`}
                            className="text-sm font-semibold text-ink hover:underline"
                          >
                            {rec.name}
                          </Link>
                          <Badge tone={integ.tone}>{integ.label}</Badge>
                          <span className="text-xs text-muted capitalize">
                            Attempt: {rec.attemptStatus.replace("_", " ")} · Grading: {rec.gradingStatus.replace("_", " ")}
                          </span>
                        </div>
                        <p className="num mt-1 text-xs text-muted">
                          {rec.eventTypeCounts.map((e) => `${e.label} (${e.count})`).join(" · ")}
                          {rec.latestEventAt && ` · Latest: ${fmtDateTime(new Date(rec.latestEventAt))}`}
                        </p>
                      </div>
                      <Link
                        href={`/attempts/${rec.attemptId}`}
                        className="shrink-0 text-xs font-medium text-brand-strong hover:underline"
                      >
                        Inspect log &rarr;
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </Section>
      </div>
    </>
  );
}
