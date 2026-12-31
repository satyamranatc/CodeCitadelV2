"use client";

import { useMemo, useState } from "react";
import { Modal, useAction } from "@/components/client";
import { ArrowDown, ArrowRight, Check, Copy, Copied, MessageCircle, Printer, ShieldCheck } from "@/components/icons";
import Link from "@/components/link";
import { ExamPdfReport } from "@/components/management/exam-pdf-report";
import {
  CompletionTimeChart,
  HistoricalTrendChart,
  PassParticipationDonut,
  ScoreDistributionChart,
  ScoreVsTimeScatter,
} from "@/components/teacher-exam-charts";
import { Avatar, Badge, Button, Check as Checkbox, cx, Empty, Field, Panel, TableWrap, td, th, type Tone } from "@/components/ui";
import {
  classifyObservedDifficulty,
  type DifficultyThresholds,
  type EnhancedStudentReportRow,
  type IntegrityReviewStatus,
  type ObservedDifficulty,
} from "@/lib/exam-report-analytics";
import { fmtDate, fmtDateTime, fmtDuration, plural } from "@/lib/format";
import { buildCsv } from "@/lib/management-analytics";
import { sendTeacherExamFeedback } from "@/server/actions/exam-intelligence";
import type { TeacherExamAnalyticsDetail } from "@/server/results";

type StudentFilter = "all" | "passed" | "failed" | "pending_review" | "not_taken" | "needs_attention" | "review_required";
type StudentSort = "highest" | "lowest" | "name" | "time" | "status";
type QuestionFilter = "all" | "difficult" | "moderate" | "easy" | "low_accuracy" | "mcq" | "coding" | "wording";
type Audience = "all" | "submitted" | "passed" | "failed" | "not_taken";

const THRESHOLD_OPTIONS: { id: string; label: string; value: DifficultyThresholds }[] = [
  { id: "standard", label: "Difficult < 45%", value: { easyMinAccuracy: 75, moderateMinAccuracy: 45 } },
  { id: "strict", label: "Difficult < 50%", value: { easyMinAccuracy: 80, moderateMinAccuracy: 50 } },
  { id: "flexible", label: "Difficult < 40%", value: { easyMinAccuracy: 70, moderateMinAccuracy: 40 } },
];

const STATUS_META: Record<EnhancedStudentReportRow["status"], { label: string; tone: Tone; order: number }> = {
  passed: { label: "Passed", tone: "brand", order: 1 },
  failed: { label: "Did not pass", tone: "danger", order: 2 },
  pending_review: { label: "Pending evaluation", tone: "warn", order: 3 },
  in_progress: { label: "Writing now", tone: "gold", order: 4 },
  not_taken: { label: "Did not participate", tone: "neutral", order: 5 },
};

const INTEGRITY_META: Record<IntegrityReviewStatus, { label: string; tone: Tone }> = {
  no_flags: { label: "No flags", tone: "neutral" },
  monitor_notice: { label: "Minor notice", tone: "warn" },
  review_required: { label: "Review suggested", tone: "danger" },
};

const QTYPE_LABEL: Record<string, string> = {
  text: "MCQ",
  code: "Code MCQ",
  image: "Image MCQ",
  practical: "Coding",
};

const DIFF_BADGE: Record<ObservedDifficulty, { label: string; cls: string }> = {
  easy: { label: "Easy", cls: "bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60" },
  moderate: { label: "Moderate", cls: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700" },
  difficult: { label: "Difficult", cls: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60" },
  unrated: { label: "Pending", cls: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60" },
};

const TEMPLATE_MESSAGES: Record<Audience, string> = {
  all: "Thank you for completing this exam. Please review the questions you missed and bring any doubts to our next class.",
  submitted: "Your results are ready. Take a few minutes to review the explanations for the questions you missed.",
  passed: "Well done on passing this exam! Keep sharpening the tricky questions and aim even higher next time.",
  failed: "This exam covered challenging concepts, so please don't lose heart. Review your missed questions, practise similar exercises, and let's go over your doubts together in class.",
  not_taken: "You missed this exam window. Please reach out if you ran into a clash or technical issue so we can help you stay on track.",
};

/**
 * World-class Teaching Intelligence Dashboard for `/exams/[id]/results`.
 * Structured around three clear questions: WHAT HAPPENED -> WHY IT HAPPENED -> WHAT SHOULD I DO NEXT.
 */
export function TeacherExamIntelligenceDashboard({
  detail,
  viewerName,
  viewerRoleLabel,
}: {
  detail: TeacherExamAnalyticsDetail;
  viewerName: string;
  viewerRoleLabel: string;
}) {
  const {
    exam,
    summary: s,
    distribution,
    timeDistribution,
    questionsSortedByNeed: questions,
    questionStudentLists,
    topicIntelligence: topics,
    integrity,
    students,
    intelligence,
  } = detail;

  // Interactive UI state
  const [studentQuery, setStudentQuery] = useState("");
  const [studentFilter, setStudentFilter] = useState<StudentFilter>("all");
  const [studentSort, setStudentSort] = useState<StudentSort>("highest");
  const [visibleStudents, setVisibleStudents] = useState(25);

  const [questionFilter, setQuestionFilter] = useState<QuestionFilter>("all");
  const [thresholdId, setThresholdId] = useState("standard");
  const [expandedQuestionIds, setExpandedQuestionIds] = useState<Record<string, boolean>>({});
  const [visibleQuestions, setVisibleQuestions] = useState(12);

  const [doneActions, setDoneActions] = useState<Record<string, boolean>>({});
  const [copiedAgenda, setCopiedAgenda] = useState(false);
  const [preparingPdf, setPreparingPdf] = useState(false);

  // Teacher Exam Message modal state
  const [msgOpen, setMsgOpen] = useState(false);
  const [msgAudience, setMsgAudience] = useState<Audience>("all");
  const [msgText, setMsgText] = useState(TEMPLATE_MESSAGES.all);
  const [msgIncludeScore, setMsgIncludeScore] = useState(true);
  const [msgAlsoEmail, setMsgAlsoEmail] = useState(false);
  const { pending: sendingMsg, run: runMsg } = useAction();

  const activeThresholds = THRESHOLD_OPTIONS.find((t) => t.id === thresholdId)?.value ?? detail.thresholds;
  const passingPercent = exam.totalMarks > 0 ? Math.round((exam.passingMarks / exam.totalMarks) * 100) : null;
  const attentionIdSet = useMemo(() => new Set(intelligence.attentionStudents.map((a) => a.studentId)), [intelligence.attentionStudents]);

  // Filtered & sorted students
  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    const list = students.filter((row) => {
      const matchFilter =
        studentFilter === "all"
          ? true
          : studentFilter === "needs_attention"
            ? attentionIdSet.has(row.studentId)
            : studentFilter === "review_required"
              ? row.integrityStatus === "review_required"
              : row.status === studentFilter;
      if (!matchFilter) return false;
      if (!q) return true;
      return `${row.name} ${row.rollNumber} ${row.email} ${row.batchNames.join(" ")}`.toLowerCase().includes(q);
    });

    return [...list].sort((a, b) => {
      switch (studentSort) {
        case "highest":
          return (a.rank ?? 99999) - (b.rank ?? 99999) || (b.percentage ?? -1) - (a.percentage ?? -1) || a.name.localeCompare(b.name);
        case "lowest":
          return (a.percentage ?? 101) - (b.percentage ?? 101) || a.name.localeCompare(b.name);
        case "name":
          return a.name.localeCompare(b.name);
        case "time":
          return b.timeTaken - a.timeTaken || a.name.localeCompare(b.name);
        case "status":
          return STATUS_META[a.status].order - STATUS_META[b.status].order || a.name.localeCompare(b.name);
      }
    });
  }, [students, studentQuery, studentFilter, studentSort, attentionIdSet]);

  // Filtered questions
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const obs = classifyObservedDifficulty(q.accuracyPercent, activeThresholds);
      switch (questionFilter) {
        case "all":
          return true;
        case "difficult":
          return obs === "difficult";
        case "moderate":
          return obs === "moderate";
        case "easy":
          return obs === "easy";
        case "low_accuracy":
          return q.accuracyPercent !== null && q.accuracyPercent < 50;
        case "mcq":
          return !q.practical;
        case "coding":
          return q.practical;
        case "wording":
          return Boolean(intelligence.wordingSignals[q.id]?.flagged);
      }
    });
  }, [questions, questionFilter, activeThresholds, intelligence.wordingSignals]);

  const wordingFlagCount = useMemo(
    () => Object.values(intelligence.wordingSignals).filter((w) => w.flagged).length,
    [intelligence.wordingSignals],
  );

  // CSV Export (respects current filter)
  const downloadCsv = () => {
    const headers = [
      "Rank",
      "Student Name",
      "Roll Number",
      "Batch",
      "Result Status",
      "Evaluation Status",
      "Score",
      "Max Marks",
      "Percentage %",
      "Correct",
      "Partial",
      "Incorrect",
      "Unanswered",
      "Time Taken",
      "Monitoring Status",
      "Events",
      "Submitted At",
    ];
    const rows = filteredStudents.map((r) => [
      r.rank ?? "—",
      r.name,
      r.rollNumber || "—",
      r.batchNames.join("; ") || "—",
      STATUS_META[r.status].label,
      r.gradingStatus,
      r.score ?? "—",
      r.totalMarks,
      r.percentage ?? "—",
      r.correctCount,
      r.partialCount,
      r.wrongCount,
      r.skippedCount,
      r.timeTaken > 0 ? fmtDuration(r.timeTaken) : "—",
      INTEGRITY_META[r.integrityStatus].label,
      r.eventCount,
      r.submittedAt ? fmtDateTime(new Date(r.submittedAt)) : "—",
    ]);
    const csv = buildCsv(headers, rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${exam.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 50)}-analytics.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // PDF Print Export (reuses enterprise ExamPdfReport)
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
    document.title = `${exam.title} - Teaching Report - CodeCitadel`;
    const restore = () => {
      document.title = prevTitle;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
    setTimeout(restore, 1500);
  };

  const openMessageModal = (audience: Audience) => {
    setMsgAudience(audience);
    setMsgText(TEMPLATE_MESSAGES[audience]);
    setMsgOpen(true);
  };

  const copyClassAgenda = () => {
    const hardQs = questions.filter((q) => classifyObservedDifficulty(q.accuracyPercent, activeThresholds) === "difficult").slice(0, 5);
    const lines = [
      `Next Class Revision Plan — ${exam.title} (${exam.subject})`,
      `Batch avg: ${s.avgScore ?? "—"}% | Pass rate: ${s.passRate ?? "—"}% (${s.passCount}/${s.gradedCount} graded)`,
      "",
      ...(hardQs.length
        ? [
            "Priority Questions to Review:",
            ...hardQs.map(
              (q) =>
                `- Q${q.n} (${q.accuracyPercent}% right): ${q.text.slice(0, 90)}${q.text.length > 90 ? "…" : ""}${q.mostWrongOption ? ` [Common wrong: ${q.mostWrongOption.id}]` : ""}`,
            ),
            "",
          ]
        : []),
      ...(intelligence.insights.length
        ? ["Key Teaching Notes:", ...intelligence.insights.slice(0, 3).map((i) => `- ${i.title}: ${i.suggestedAction}`)]
        : []),
    ];
    void navigator.clipboard.writeText(lines.join("\n")).then(() => {
      setCopiedAgenda(true);
      setTimeout(() => setCopiedAgenda(false), 2200);
    });
  };

  const audienceCounts: Record<Audience, number> = {
    all: students.length,
    submitted: s.submittedCount,
    passed: s.passCount,
    failed: s.failCount,
    not_taken: s.notTakenCount,
  };

  const toggleQuestion = (qid: string) =>
    setExpandedQuestionIds((prev) => ({ ...prev, [qid]: !prev[qid] }));

  return (
    <>
      {/* Print-ready PDF document */}
      <ExamPdfReport
        detail={detail}
        students={filteredStudents}
        isFiltered={Boolean(studentQuery || studentFilter !== "all")}
        thresholds={activeThresholds}
        viewerName={viewerName}
        viewerRoleLabel={viewerRoleLabel}
      />

      {/* Main screen experience */}
      <div className="space-y-8 pb-8 print:hidden">
        {/* ==================== A. EXAM OVERVIEW & ACTIONS ==================== */}
        <section aria-label="Exam overview" className="space-y-4">
          {/* Compact executive metadata & action strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5 sm:px-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted">
              {exam.batches.length > 0 ? (
                <span className="flex flex-wrap items-center gap-1.5">
                  {exam.batches.map((b) => (
                    <Link
                      key={b.id}
                      href={`/classes/${b.id}`}
                      className="inline-flex items-center rounded-md border border-line bg-sunken px-2 py-0.5 text-xs font-medium text-ink transition-colors hover:border-teal-600/40 hover:text-teal-700 dark:hover:text-teal-300"
                    >
                      {b.name}
                    </Link>
                  ))}
                </span>
              ) : (
                <span className="rounded-md border border-line bg-sunken px-2 py-0.5 text-xs font-medium text-ink">
                  Open exam
                </span>
              )}
              <span aria-hidden className="text-line-strong">·</span>
              <span>{fmtDateTime(exam.startDate)}</span>
              <span aria-hidden className="text-line-strong">·</span>
              <span className="num">{exam.duration} min</span>
              <span aria-hidden className="text-line-strong">·</span>
              <span className="num">
                Pass {exam.passingMarks}/{exam.totalMarks}
                {passingPercent !== null ? ` (${passingPercent}%)` : ""}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
              <Button size="sm" variant="secondary" onClick={() => openMessageModal("all")} disabled={students.length === 0}>
                <MessageCircle className="size-4" />
                Message class
              </Button>
              <Button size="sm" variant="secondary" disabled={preparingPdf} onClick={handlePrintPdf}>
                <Printer className="size-4" />
                {preparingPdf ? "Preparing…" : "Save PDF"}
              </Button>
              <Button size="sm" variant="secondary" onClick={downloadCsv}>
                <ArrowDown className="size-4" />
                Export CSV
              </Button>
            </div>
          </div>

          {/* Pending Evaluation clarity banner (never mix graded & pending silently) */}
          {s.pendingReviewCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/70 bg-amber-50/80 px-4 py-3 text-sm dark:border-amber-500/35 dark:bg-amber-950/30">
              <p className="text-amber-950 dark:text-amber-200">
                <strong className="font-semibold">
                  {s.gradedCount} evaluated out of {s.submittedCount} submitted papers.
                </strong>{" "}
                {plural(s.pendingReviewCount, "paper")} still awaiting manual grading {s.pendingReviewCount === 1 ? "is" : "are"} excluded from averages, pass rates, and rankings.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStudentFilter("pending_review");
                  document.getElementById("student-intelligence")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="cursor-pointer text-xs font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-700 dark:text-amber-200"
              >
                Show pending papers →
              </button>
            </div>
          )}

          {/* Primary 4-KPI Strip (clean hierarchy, restrained teal accent, explicit denominators) */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
            <Panel className="p-5">
              <p className="text-xs font-medium tracking-wide text-muted uppercase">Batch average</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="num text-3xl font-semibold tracking-tight text-ink">
                  {s.avgScore !== null ? `${s.avgScore}%` : "—"}
                </span>
                {s.medianScore !== null && (
                  <span className="num text-xs font-medium text-muted">Median {s.medianScore}%</span>
                )}
              </div>
              <p className="mt-2 text-xs text-muted">
                {s.gradedCount > 0
                  ? `Across ${s.gradedCount} evaluated of ${s.submittedCount} submitted`
                  : "Awaiting evaluated submissions"}
              </p>
            </Panel>

            <Panel className="p-5">
              <p className="text-xs font-medium tracking-wide text-muted uppercase">Pass outcome</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className={cx(
                    "num text-3xl font-semibold tracking-tight",
                    s.passRate !== null && s.passRate >= 60
                      ? "text-teal-700 dark:text-teal-400"
                      : s.passRate !== null && s.passRate < 45
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-ink",
                  )}
                >
                  {s.passRate !== null ? `${s.passRate}%` : "—"}
                </span>
                {s.gradedCount > 0 && (
                  <span className="num text-xs text-muted">
                    {s.passCount} passed · {s.failCount} did not pass
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-muted">
                Pass threshold: {exam.passingMarks} of {exam.totalMarks} marks
              </p>
            </Panel>

            <Panel className="p-5">
              <p className="text-xs font-medium tracking-wide text-muted uppercase">Participation</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="num text-3xl font-semibold tracking-tight text-ink">
                  {s.submittedCount}
                  {s.registeredCount !== null && (
                    <span className="text-lg font-normal text-muted">/{s.registeredCount}</span>
                  )}
                </span>
                <span className="text-xs text-muted">submitted</span>
              </div>
              <p className="mt-2 text-xs text-muted">
                {[
                  s.pendingReviewCount > 0 && `${s.pendingReviewCount} pending`,
                  s.inProgressCount > 0 && `${s.inProgressCount} writing`,
                  s.notTakenCount > 0 && `${s.notTakenCount} did not participate`,
                ]
                  .filter(Boolean)
                  .join(" · ") || "All submitted papers evaluated"}
              </p>
            </Panel>

            <Panel className="p-5">
              <p className="text-xs font-medium tracking-wide text-muted uppercase">Range & pacing</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="num text-3xl font-semibold tracking-tight text-ink">
                  {s.avgTimeSeconds !== null ? `${Math.round(s.avgTimeSeconds / 60)}m` : "—"}
                </span>
                <span className="text-xs text-muted">avg of {exam.duration}m</span>
              </div>
              <p className="num mt-2 text-xs text-muted">
                {s.highestScore !== null && s.lowestScore !== null
                  ? `Highest ${s.highestScore}% · Lowest ${s.lowestScore}% · ${plural(exam.questionCount, "Q")}`
                  : `${plural(exam.questionCount, "question")} · ${exam.totalMarks} marks`}
              </p>
            </Panel>
          </div>
        </section>

        {/* ==================== B. PERFORMANCE OVERVIEW (CHARTS) ==================== */}
        <section aria-label="Performance overview" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-ink">Performance Overview</h2>
              <p className="text-sm text-muted">Marks spread, participation funnel, completion pacing, and score-vs-time patterns.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="p-5 sm:p-6 lg:col-span-7">
              <h3 className="mb-3 text-sm font-semibold text-ink">Score Distribution</h3>
              <ScoreDistributionChart
                distribution={distribution}
                students={students}
                summary={s}
                passingPercent={passingPercent}
              />
            </Panel>

            <Panel className="p-5 sm:p-6 lg:col-span-5">
              <h3 className="mb-4 text-sm font-semibold text-ink">Pass & Participation Breakdown</h3>
              <PassParticipationDonut summary={s} />
            </Panel>

            <Panel className="p-5 sm:p-6 lg:col-span-7">
              <h3 className="mb-2 text-sm font-semibold text-ink">Score vs. Completion Time</h3>
              <ScoreVsTimeScatter
                students={students}
                durationMin={exam.duration}
                passingPercent={passingPercent}
                avgTimeSeconds={s.avgTimeSeconds}
              />
            </Panel>

            <Panel className="p-5 sm:p-6 lg:col-span-5">
              <h3 className="mb-4 text-sm font-semibold text-ink">Completion Time Distribution</h3>
              <CompletionTimeChart buckets={timeDistribution} durationMin={exam.duration} avgSeconds={s.avgTimeSeconds} />
            </Panel>
          </div>
        </section>

        {/* ==================== C. TEACHING INTELLIGENCE (MOST IMPORTANT) ==================== */}
        <section aria-label="Teaching insights" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-ink">Teaching Insights</h2>
              <p className="text-sm text-muted">
                Why students performed this way — every finding cites its exact exam metrics and source type.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-0.5">
                <span className="size-1.5 rounded-full bg-slate-500" /> Data-derived observation
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50/70 px-2.5 py-0.5 text-teal-800 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300">
                <span className="size-1.5 rounded-full bg-teal-600" /> Rule-based recommendation
              </span>
            </div>
          </div>

          {intelligence.insights.length > 0 ? (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {intelligence.insights.map((ins) => (
                <Panel
                  key={ins.id}
                  className={cx(
                    "flex flex-col justify-between p-5",
                    ins.severity === "high" && "border-l-2 border-l-rose-500",
                    ins.severity === "positive" && "border-l-2 border-l-teal-600",
                  )}
                >
                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={cx(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
                          ins.source === "rule"
                            ? "bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-300"
                            : "bg-sunken text-muted",
                        )}
                      >
                        {ins.source === "rule" ? "Rule-based recommendation" : "Data-derived observation"}
                      </span>
                      {ins.severity === "high" && (
                        <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">High priority</span>
                      )}
                    </div>
                    <h3 className="text-[0.98rem] leading-snug font-semibold text-ink">{ins.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{ins.observation}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {ins.evidence.map((ev) => (
                        <span
                          key={ev}
                          className="num inline-flex items-center rounded-md border border-line bg-sunken px-2 py-0.5 text-xs font-medium text-ink"
                        >
                          {ev}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 border-t border-line pt-3 text-sm">
                    <span className="font-semibold text-teal-700 dark:text-teal-400">Suggested action: </span>
                    <span className="text-ink">{ins.suggestedAction}</span>
                  </div>
                </Panel>
              ))}
            </div>
          ) : (
            <Panel className="p-5 text-sm text-muted">
              Insights will populate once graded student responses are available.
            </Panel>
          )}

          {/* Topic / Question-Type / Authored-Difficulty Breakdown */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {topics.metadataAvailable ? (
              <Panel className="p-5 sm:p-6">
                <div className="mb-4 flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">Topic-Wise Mastery</h3>
                  <span className="text-xs text-muted">
                    {topics.taggedQuestionCount} of {topics.totalQuestionCount} questions tagged
                  </span>
                </div>
                <ul className="space-y-3.5">
                  {topics.topics.map((t) => (
                    <li key={t.key}>
                      <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                        <span className="font-medium text-ink">
                          {t.label} <span className="font-normal text-muted">({plural(t.questionCount, "Q")})</span>
                        </span>
                        <span className="num font-semibold text-ink">
                          {t.avgAccuracy !== null ? `${t.avgAccuracy}%` : "Pending"}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-sunken">
                        <div
                          className={cx(
                            "grow-x h-full rounded-full",
                            (t.avgAccuracy ?? 0) < activeThresholds.moderateMinAccuracy ? "bg-rose-500" : "bg-teal-600",
                          )}
                          style={{ width: `${t.avgAccuracy ?? 0}%` }}
                        />
                      </div>
                      {t.strugglingCount > 0 && (
                        <p className="mt-1 text-[11px] text-muted">
                          {plural(t.strugglingCount, "student")} below 50% accuracy
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : (
              <Panel className="p-5 sm:p-6">
                <div className="mb-4 flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">Performance by Intended Difficulty</h3>
                  <span className="text-xs text-muted">No topic tags on questions yet</span>
                </div>
                <ul className="space-y-3.5">
                  {topics.byDifficulty.map((g) => (
                    <li key={g.key}>
                      <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                        <span className="font-medium text-ink">
                          {g.label} <span className="font-normal text-muted">({plural(g.questionCount, "Q")})</span>
                        </span>
                        <span className="num font-semibold text-ink">
                          {g.avgAccuracy !== null ? `${g.avgAccuracy}%` : "Pending"}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-sunken">
                        <div
                          className={cx(
                            "grow-x h-full rounded-full",
                            (g.avgAccuracy ?? 0) < activeThresholds.moderateMinAccuracy ? "bg-rose-500" : "bg-teal-600",
                          )}
                          style={{ width: `${g.avgAccuracy ?? 0}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}

            <Panel className="p-5 sm:p-6">
              <div className="mb-4 flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink">Performance by Question Format</h3>
                <span className="text-xs text-muted">MCQ vs. Code Reading vs. Practical</span>
              </div>
              <ul className="space-y-3.5">
                {topics.byQuestionType.map((g) => (
                  <li key={g.key}>
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                      <span className="font-medium text-ink">
                        {g.label} <span className="font-normal text-muted">({plural(g.questionCount, "Q")}, {g.totalMarks}m)</span>
                      </span>
                      <span className="num font-semibold text-ink">
                        {g.avgAccuracy !== null ? `${g.avgAccuracy}%` : "Pending"}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-sunken">
                      <div
                        className={cx(
                          "grow-x h-full rounded-full",
                          (g.avgAccuracy ?? 0) < activeThresholds.moderateMinAccuracy ? "bg-rose-500" : "bg-teal-600",
                        )}
                        style={{ width: `${g.avgAccuracy ?? 0}%` }}
                      />
                    </div>
                    {g.highestStudent && g.lowestStudent && g.highestStudent.studentId !== g.lowestStudent.studentId && (
                      <p className="num mt-1 text-[11px] text-muted">
                        Top: {g.highestStudent.name} ({g.highestStudent.accuracy}%) · Lowest: {g.lowestStudent.name} ({g.lowestStudent.accuracy}%)
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </section>

        {/* ==================== D. CLASSROOM ACTION CENTER ==================== */}
        <section aria-label="Classroom action center" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-ink">What Should I Do Next?</h2>
              <p className="text-sm text-muted">Prioritized next-class steps generated from this exam&rsquo;s actual results.</p>
            </div>
            <Button size="sm" variant="secondary" onClick={copyClassAgenda}>
              {copiedAgenda ? <Copied className="size-4 text-teal-600" /> : <Copy className="size-4" />}
              {copiedAgenda ? "Agenda copied" : "Copy class review plan"}
            </Button>
          </div>

          <Panel className="divide-y divide-line overflow-hidden">
            {intelligence.actions.map((act) => {
              const checked = Boolean(doneActions[act.id]);
              return (
                <div
                  key={act.id}
                  className={cx(
                    "flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between",
                    checked && "bg-sunken/50 opacity-70",
                  )}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => setDoneActions((prev) => ({ ...prev, [act.id]: !prev[act.id] }))}
                      aria-label={checked ? `Mark "${act.title}" incomplete` : `Mark "${act.title}" done`}
                      className={cx(
                        "mt-0.5 grid size-5 shrink-0 cursor-pointer place-items-center rounded-md border transition-colors",
                        checked
                          ? "border-teal-600 bg-teal-600 text-white"
                          : "border-line-strong bg-surface hover:border-teal-600",
                      )}
                    >
                      {checked && <Check className="size-3.5" />}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={cx("text-sm font-semibold text-ink", checked && "line-through")}>{act.title}</p>
                        {act.priority === "high" && !checked && (
                          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                            Priority
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted">{act.detail}</p>
                      <p className="num mt-1 text-[11px] font-medium text-muted">{act.evidence}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 pl-8 sm:pl-0">
                    {act.kind === "review_questions" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setQuestionFilter("difficult");
                          document.getElementById("question-intelligence")?.scrollIntoView({ behavior: "smooth" });
                        }}
                      >
                        Inspect questions
                        <ArrowRight className="size-3.5" />
                      </Button>
                    )}
                    {act.kind === "contact_students" && act.targetAudience && (
                      <Button size="sm" variant="secondary" onClick={() => openMessageModal(act.targetAudience!)}>
                        <MessageCircle className="size-3.5" />
                        Message students
                      </Button>
                    )}
                    {act.href && (
                      <Link
                        href={act.href}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-sunken"
                      >
                        {act.kind === "grade_pending"
                          ? "Open first paper"
                          : act.kind === "assign_practice"
                            ? "Open Classwork"
                            : "Create exam"}
                        <ArrowRight className="size-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </Panel>
        </section>

        {/* ==================== E. QUESTION INTELLIGENCE ==================== */}
        <section id="question-intelligence" aria-label="Question intelligence" className="scroll-mt-20 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-ink">Question Intelligence</h2>
              <p className="text-sm text-muted">
                Sorted by lowest accuracy first. Expand any question to inspect response patterns and individual student misses.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs text-muted">
              <span>Threshold:</span>
              <select
                value={thresholdId}
                onChange={(e) => setThresholdId(e.target.value)}
                className="rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink"
              >
                {THRESHOLD_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Question filters */}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter questions">
            {(
              [
                ["all", "All questions", questions.length],
                ["difficult", "Difficult", questions.filter((q) => classifyObservedDifficulty(q.accuracyPercent, activeThresholds) === "difficult").length],
                ["moderate", "Medium", questions.filter((q) => classifyObservedDifficulty(q.accuracyPercent, activeThresholds) === "moderate").length],
                ["easy", "Easy", questions.filter((q) => classifyObservedDifficulty(q.accuracyPercent, activeThresholds) === "easy").length],
                ["low_accuracy", "Low accuracy (<50%)", questions.filter((q) => q.accuracyPercent !== null && q.accuracyPercent < 50).length],
                ["mcq", "MCQs", questions.filter((q) => !q.practical).length],
                ["coding", "Coding", questions.filter((q) => q.practical).length],
                ...(wordingFlagCount > 0 ? ([["wording", "Check wording", wordingFlagCount]] as const) : []),
              ] as [QuestionFilter, string, number][]
            ).map(([id, label, count]) => (
              <button
                key={id}
                type="button"
                aria-pressed={questionFilter === id}
                onClick={() => {
                  setQuestionFilter(id);
                  setVisibleQuestions(12);
                }}
                className={cx(
                  "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                  questionFilter === id
                    ? "border-teal-600 bg-teal-600 text-white"
                    : "border-line bg-surface text-ink hover:bg-sunken",
                )}
              >
                <span>{label}</span>
                <span className={cx("num text-[11px]", questionFilter === id ? "text-white/85" : "text-muted")}>
                  {count}
                </span>
              </button>
            ))}
          </div>

          {filteredQuestions.length === 0 ? (
            <Empty title="No questions match this filter">
              <Button size="sm" variant="secondary" onClick={() => setQuestionFilter("all")}>
                Show all questions
              </Button>
            </Empty>
          ) : (
            <Panel className="divide-y divide-line overflow-hidden">
              {filteredQuestions.slice(0, visibleQuestions).map((q) => {
                const obs = classifyObservedDifficulty(q.accuracyPercent, activeThresholds);
                const diffMeta = DIFF_BADGE[obs];
                const wording = intelligence.wordingSignals[q.id];
                const expanded = Boolean(expandedQuestionIds[q.id]);
                const stuList = questionStudentLists[q.id];

                return (
                  <div key={q.id} className="px-5 py-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                      <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
                          <span className="num font-semibold text-ink">Q{q.n}</span>
                          <span className="rounded border border-line bg-sunken px-1.5 py-0.5 font-medium text-muted">
                            {QTYPE_LABEL[q.questionType] ?? q.questionType}
                          </span>
                          <span className="text-muted">Intended: {q.authoredDifficulty}</span>
                          <span className={cx("rounded-full border px-2 py-0.5 text-[11px] font-medium", diffMeta.cls)}>
                            {diffMeta.label}
                          </span>
                          <span className="num text-muted">{plural(q.marks, "mark")}</span>
                          {q.topic && <span className="text-teal-700 dark:text-teal-400">· {q.topic}</span>}
                          {wording?.flagged && (
                            <span
                              title={wording.reason}
                              className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-600/40 dark:bg-amber-950/40 dark:text-amber-200"
                            >
                              Check wording
                            </span>
                          )}
                        </div>

                        <p className="text-sm leading-relaxed font-medium break-words text-ink">{q.text}</p>

                        {/* Compact metrics strip */}
                        <div className="num mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                          <span className="text-teal-700 dark:text-teal-400">✓ {q.correctCount} correct</span>
                          {q.partialCount > 0 && <span className="text-amber-700 dark:text-amber-300">◐ {q.partialCount} partial</span>}
                          <span className="text-rose-600 dark:text-rose-400">✕ {q.incorrectCount} incorrect</span>
                          <span>– {q.unansweredCount} unanswered</span>
                          {q.pendingCount > 0 && <span className="font-medium text-amber-700 dark:text-amber-300">{q.pendingCount} pending</span>}
                          {q.mostWrongOption && (
                            <span>
                              Most common wrong: <strong className="text-ink">Option {q.mostWrongOption.id}</strong> ({q.mostWrongOption.count})
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right accuracy meter + expand button */}
                      <div className="flex shrink-0 items-center justify-between gap-4 sm:w-44 sm:flex-col sm:items-end sm:gap-2">
                        <div className="w-32 sm:w-full">
                          <div className="mb-1 flex items-baseline justify-between text-xs">
                            <span className="text-muted">Success rate</span>
                            <span className="num font-semibold text-ink">
                              {q.accuracyPercent !== null ? `${q.accuracyPercent}%` : "Pending"}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-sunken">
                            <div
                              className={cx(
                                "h-full rounded-full transition-all",
                                obs === "difficult" ? "bg-rose-500" : obs === "easy" ? "bg-teal-600" : "bg-slate-600 dark:bg-slate-400",
                              )}
                              style={{ width: `${q.accuracyPercent ?? 0}%` }}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleQuestion(q.id)}
                          aria-expanded={expanded}
                          className="cursor-pointer text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                        >
                          {expanded ? "Hide breakdown" : "Inspect responses"}
                        </button>
                      </div>
                    </div>

                    {/* Inline expandable response pattern detail */}
                    {expanded && (
                      <div className="mt-4 space-y-4 rounded-xl border border-line bg-sunken/50 p-4">
                        {wording?.flagged && (
                          <p className="rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900 dark:border-amber-600/30 dark:bg-amber-950/30 dark:text-amber-200">
                            <strong className="font-semibold">Clarity check note:</strong> {wording.reason} (A difficult question is not automatically flawed — check if this reflects a concept gap first.)
                          </p>
                        )}

                        {q.optionDistribution.length > 0 && q.evaluatedCount > 0 && (
                          <div className="space-y-2.5">
                            <p className="text-xs font-semibold tracking-wide text-muted uppercase">Option selection breakdown</p>
                            <ul className="space-y-2">
                              {q.optionDistribution.map((opt) => (
                                <li key={opt.id}>
                                  <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                                    <span className="min-w-0 break-words text-ink">
                                      <strong className="num mr-1.5">{opt.id}.</strong>
                                      {opt.text}
                                      {opt.isCorrect && (
                                        <span className="ml-2 inline-flex rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800 dark:bg-teal-900/50 dark:text-teal-200">
                                          Correct
                                        </span>
                                      )}
                                      {!opt.isCorrect && q.mostWrongOption?.id === opt.id && (
                                        <span className="ml-2 inline-flex rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-900/40 dark:text-rose-200">
                                          Top distractor
                                        </span>
                                      )}
                                    </span>
                                    <span className="num shrink-0 font-semibold text-ink">
                                      {opt.count} <span className="font-normal text-muted">({opt.percent}%)</span>
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                                    <div
                                      className={cx(
                                        "h-full rounded-full",
                                        opt.isCorrect
                                          ? "bg-teal-600"
                                          : q.mostWrongOption?.id === opt.id
                                            ? "bg-rose-500"
                                            : "bg-slate-400/70",
                                      )}
                                      style={{ width: `${opt.percent}%` }}
                                    />
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {stuList && (stuList.missed.length > 0 || stuList.skipped.length > 0 || stuList.pending.length > 0) && (
                          <div className="grid grid-cols-1 gap-3 border-t border-line pt-3 sm:grid-cols-3">
                            {stuList.missed.length > 0 && (
                              <div>
                                <p className="mb-1.5 text-[11px] font-semibold text-rose-700 uppercase dark:text-rose-300">
                                  Incorrect / partial ({stuList.missed.length})
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {stuList.missed.slice(0, 8).map((st) => (
                                    <Link
                                      key={st.attemptId}
                                      href={`/attempts/${st.attemptId}#q${q.n}`}
                                      className="rounded-md border border-line bg-surface px-2 py-0.5 text-xs text-ink hover:border-teal-600 hover:text-teal-700"
                                    >
                                      {st.name}
                                      {st.picked ? ` (${st.picked})` : ""}
                                    </Link>
                                  ))}
                                  {stuList.missed.length > 8 && (
                                    <span className="text-xs text-muted">+{stuList.missed.length - 8} more</span>
                                  )}
                                </div>
                              </div>
                            )}

                            {stuList.skipped.length > 0 && (
                              <div>
                                <p className="mb-1.5 text-[11px] font-semibold text-muted uppercase">
                                  Unanswered ({stuList.skipped.length})
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {stuList.skipped.slice(0, 8).map((st) => (
                                    <Link
                                      key={st.attemptId}
                                      href={`/attempts/${st.attemptId}#q${q.n}`}
                                      className="rounded-md border border-line bg-surface px-2 py-0.5 text-xs text-muted hover:text-ink"
                                    >
                                      {st.name}
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            )}

                            {stuList.pending.length > 0 && (
                              <div>
                                <p className="mb-1.5 text-[11px] font-semibold text-amber-700 uppercase dark:text-amber-300">
                                  Pending grading ({stuList.pending.length})
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {stuList.pending.slice(0, 8).map((st) => (
                                    <Link
                                      key={st.attemptId}
                                      href={`/attempts/${st.attemptId}#q${q.n}`}
                                      className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900 hover:bg-amber-100 dark:border-amber-600/40 dark:bg-amber-950/40 dark:text-amber-200"
                                    >
                                      Grade {st.name}
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredQuestions.length > visibleQuestions && (
                <div className="flex justify-center p-3">
                  <Button size="sm" variant="quiet" onClick={() => setVisibleQuestions((v) => v + 15)}>
                    Show {Math.min(15, filteredQuestions.length - visibleQuestions)} more questions ({filteredQuestions.length - visibleQuestions} remaining)
                  </Button>
                </div>
              )}
            </Panel>
          )}
        </section>

        {/* ==================== F. STUDENT PERFORMANCE INTELLIGENCE ==================== */}
        <section id="student-intelligence" aria-label="Student performance intelligence" className="scroll-mt-20 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-ink">Student Performance Intelligence</h2>
              <p className="text-sm text-muted">
                Competition-ranked evaluated results with answer breakdown, historical delta, and direct paper access.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
              <span><strong className="text-teal-700 dark:text-teal-400">✓</strong> Correct</span>
              <span><strong className="text-amber-600">◐</strong> Partial</span>
              <span><strong className="text-rose-600">✕</strong> Incorrect</span>
              <span><strong>–</strong> Unanswered</span>
            </div>
          </div>

          {/* Filter pills */}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter students">
            {(
              [
                ["all", "All students", students.length],
                ["passed", "Passed", s.passCount],
                ["failed", "Did not pass", s.failCount],
                ["pending_review", "Pending evaluation", s.pendingReviewCount],
                ["not_taken", "Did not participate", s.notTakenCount],
                ["needs_attention", "Needs attention", intelligence.attentionStudents.length],
                ["review_required", "Flagged for review", s.flaggedIntegrityCount],
              ] as [StudentFilter, string, number][]
            )
              .filter(([id, , count]) => count > 0 || id === "all" || id === "passed" || id === "failed")
              .map(([id, label, count]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={studentFilter === id}
                  onClick={() => {
                    setStudentFilter(id);
                    setVisibleStudents(25);
                  }}
                  className={cx(
                    "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors",
                    studentFilter === id
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-line bg-surface text-ink hover:bg-sunken",
                  )}
                >
                  <span>{label}</span>
                  <span className={cx("num text-[11px]", studentFilter === id ? "text-white/85" : "text-muted")}>
                    {count}
                  </span>
                </button>
              ))}
          </div>

          {/* Search & Sort bar */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_14rem]">
            <input
              type="search"
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              placeholder="Search by student name, roll number, email, or batch…"
              aria-label="Search students"
              className="field"
            />
            <select
              value={studentSort}
              onChange={(e) => setStudentSort(e.target.value as StudentSort)}
              aria-label="Sort students"
              className="field"
            >
              <option value="highest">Highest marks first</option>
              <option value="lowest">Lowest marks first</option>
              <option value="name">Name (A–Z)</option>
              <option value="time">Longest time taken</option>
              <option value="status">Submission status</option>
            </select>
          </div>

          <p className="text-xs text-muted">
            Showing <strong className="num font-semibold text-ink">{filteredStudents.length}</strong> of{" "}
            <span className="num">{students.length}</span> students
            {(studentQuery || studentFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setStudentQuery("");
                  setStudentFilter("all");
                }}
                className="ml-2 cursor-pointer font-medium text-teal-700 hover:underline dark:text-teal-400"
              >
                Reset filters
              </button>
            )}
          </p>

          {filteredStudents.length === 0 ? (
            <Empty title="No matching students">Try clearing your search or choosing another filter.</Empty>
          ) : (
            <>
              {/* Mobile cards */}
              <div className="space-y-2.5 md:hidden">
                {filteredStudents.slice(0, visibleStudents).map((row) => {
                  const trend = intelligence.studentTrends[row.studentId];
                  const href = row.attemptId
                    ? `/attempts/${row.attemptId}`
                    : row.primaryBatchId
                      ? `/classes/${row.primaryBatchId}/people/${row.studentId}`
                      : undefined;
                  return (
                    <Panel key={row.studentId} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar name={row.name} photo={row.photo} className="size-10 shrink-0 text-xs" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">
                              {row.rank !== null && <span className="num mr-1.5 text-muted">#{row.rank}</span>}
                              {row.name}
                            </p>
                            <p className="truncate text-xs text-muted">
                              {[row.rollNumber, row.batchNames[0]].filter(Boolean).join(" · ") || row.email}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          {row.percentage !== null && row.status !== "pending_review" ? (
                            <>
                              <p className={cx("num text-base font-semibold", row.status === "passed" ? "text-teal-700 dark:text-teal-400" : "text-rose-600 dark:text-rose-400")}>
                                {row.percentage}%
                              </p>
                              <p className="num text-[11px] text-muted">{row.score}/{row.totalMarks}</p>
                            </>
                          ) : (
                            <Badge tone={STATUS_META[row.status].tone}>{STATUS_META[row.status].label}</Badge>
                          )}
                        </div>
                      </div>

                      {row.status !== "not_taken" && row.status !== "in_progress" && (
                        <div className="num mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-2.5 text-xs text-muted">
                          <span className="text-teal-700 dark:text-teal-400">✓ {row.correctCount}</span>
                          {row.partialCount > 0 && <span className="text-amber-600">◐ {row.partialCount}</span>}
                          <span className="text-rose-600">✕ {row.wrongCount}</span>
                          <span>– {row.skippedCount}</span>
                          {row.timeTaken > 0 && <span>· {fmtDuration(row.timeTaken)}</span>}
                          {trend && (
                            <span className={trend.deltaFromPriorAvg >= 0 ? "text-teal-700 dark:text-teal-400" : "text-rose-600"}>
                              {trend.deltaFromPriorAvg >= 0 ? `+${trend.deltaFromPriorAvg}%` : `${trend.deltaFromPriorAvg}%`} vs avg
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-xs text-muted">
                          {row.integrityStatus !== "no_flags" ? INTEGRITY_META[row.integrityStatus].label : "No monitoring flags"}
                        </span>
                        {href && (
                          <Link href={href} className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400">
                            {row.needsReviewCount > 0 ? `Mark ${row.needsReviewCount}` : row.attemptId ? "View paper →" : "Profile →"}
                          </Link>
                        )}
                      </div>
                    </Panel>
                  );
                })}
              </div>

              {/* Desktop table */}
              <div className="max-md:hidden">
                <TableWrap>
                  <thead>
                    <tr>
                      <th className={th}>Rank</th>
                      <th className={th}>Student</th>
                      <th className={th}>Score</th>
                      <th className={th}>Answers</th>
                      <th className={th}>Time</th>
                      <th className={th}>Status</th>
                      <th className={th}>Monitoring</th>
                      <th className={cx(th, "text-right")}>Paper</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.slice(0, visibleStudents).map((row) => {
                      const trend = intelligence.studentTrends[row.studentId];
                      const written = row.status !== "not_taken" && row.status !== "in_progress";
                      const profileHref = row.primaryBatchId
                        ? `/classes/${row.primaryBatchId}/people/${row.studentId}`
                        : `/community/people/${row.studentId}`;

                      return (
                        <tr key={row.studentId} className="transition-colors hover:bg-sunken/50">
                          <td className={cx(td, "num w-14 font-semibold text-ink")}>
                            {row.rank ?? <span className="font-normal text-muted">—</span>}
                          </td>
                          <td className={td}>
                            <div className="flex items-center gap-2.5">
                              <Avatar name={row.name} photo={row.photo} className="size-8 shrink-0 text-xs" />
                              <div className="min-w-0">
                                <Link
                                  href={row.attemptId ? `/attempts/${row.attemptId}` : profileHref}
                                  className="block truncate font-medium text-ink hover:text-teal-700 hover:underline dark:hover:text-teal-400"
                                >
                                  {row.name}
                                </Link>
                                <span className="block truncate text-xs text-muted">
                                  {[row.rollNumber, row.batchNames[0]].filter(Boolean).join(" · ") || row.email}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className={td}>
                            {row.percentage !== null && row.status !== "pending_review" ? (
                              <div className="w-32">
                                <div className="flex items-baseline justify-between gap-2">
                                  <span
                                    className={cx(
                                      "num font-semibold",
                                      row.status === "passed" ? "text-teal-700 dark:text-teal-400" : "text-rose-600 dark:text-rose-400",
                                    )}
                                  >
                                    {row.percentage}%
                                  </span>
                                  <span className="num text-xs text-muted">
                                    {row.score}/{row.totalMarks}
                                  </span>
                                </div>
                                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-sunken">
                                  <div
                                    className={cx("h-full rounded-full", row.status === "passed" ? "bg-teal-600" : "bg-rose-500")}
                                    style={{ width: `${Math.min(100, row.percentage)}%` }}
                                  />
                                </div>
                                {trend && (
                                  <span
                                    className={cx(
                                      "num mt-0.5 block text-[11px]",
                                      trend.deltaFromPriorAvg >= 0 ? "text-teal-700 dark:text-teal-400" : "text-rose-600 dark:text-rose-400",
                                    )}
                                  >
                                    {trend.deltaFromPriorAvg >= 0 ? `+${trend.deltaFromPriorAvg}%` : `${trend.deltaFromPriorAvg}%`} vs prior avg
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-muted">—</span>
                            )}
                          </td>
                          <td className={cx(td, "num text-xs whitespace-nowrap")}>
                            {written ? (
                              <span className="inline-flex items-center gap-2">
                                <span className="font-medium text-teal-700 dark:text-teal-400">✓ {row.correctCount}</span>
                                {row.partialCount > 0 && <span className="text-amber-600">◐ {row.partialCount}</span>}
                                <span className="text-rose-600 dark:text-rose-400">✕ {row.wrongCount}</span>
                                <span className="text-muted">– {row.skippedCount}</span>
                              </span>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </td>
                          <td className={cx(td, "num text-xs whitespace-nowrap text-muted")}>
                            {row.timeTaken > 0 ? fmtDuration(row.timeTaken) : "—"}
                          </td>
                          <td className={td}>
                            <Badge tone={STATUS_META[row.status].tone}>{STATUS_META[row.status].label}</Badge>
                          </td>
                          <td className={td}>
                            {row.status === "not_taken" ? (
                              <span className="text-xs text-muted">—</span>
                            ) : (
                              <span
                                title={`${row.eventCount} recorded monitoring events`}
                                className={cx(
                                  "text-xs",
                                  row.integrityStatus === "review_required"
                                    ? "font-semibold text-rose-600 dark:text-rose-400"
                                    : row.integrityStatus === "monitor_notice"
                                      ? "font-medium text-amber-700 dark:text-amber-300"
                                      : "text-muted",
                                )}
                              >
                                {INTEGRITY_META[row.integrityStatus].label}
                                {row.eventCount > 0 && <span className="num ml-1 opacity-80">({row.eventCount})</span>}
                              </span>
                            )}
                          </td>
                          <td className={cx(td, "text-right whitespace-nowrap")}>
                            {row.attemptId ? (
                              <Link
                                href={`/attempts/${row.attemptId}`}
                                className={cx(
                                  "inline-flex min-h-8 items-center rounded-lg px-2.5 text-xs font-semibold transition-colors",
                                  row.needsReviewCount > 0
                                    ? "bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-200"
                                    : "text-teal-700 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/40",
                                )}
                              >
                                {row.needsReviewCount > 0 ? `Mark ${row.needsReviewCount}` : "View paper"}
                              </Link>
                            ) : (
                              <Link href={profileHref} className="text-xs font-medium text-muted hover:text-ink hover:underline">
                                Profile
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </TableWrap>
              </div>

              {filteredStudents.length > visibleStudents && (
                <div className="flex justify-center">
                  <Button size="sm" variant="secondary" onClick={() => setVisibleStudents((v) => v + 30)}>
                    Load {Math.min(30, filteredStudents.length - visibleStudents)} more students
                  </Button>
                </div>
              )}
            </>
          )}
        </section>

        {/* ==================== G. STUDENTS REQUIRING ATTENTION ==================== */}
        <section aria-label="Students requiring attention" className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink">Students Requiring Attention</h2>
            <p className="text-sm text-muted">
              Supportive outreach list based on pass threshold, batch average, unanswered rate, pending grading, or multi-exam score dips.
            </p>
          </div>

          {intelligence.attentionStudents.length === 0 ? (
            <Panel className="p-5 text-sm text-muted">
              No students are currently flagged for academic follow-up on this exam.
            </Panel>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {intelligence.attentionStudents.slice(0, 12).map((stu) => (
                <Panel key={stu.studentId} className="flex flex-col justify-between p-4 sm:p-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={stu.name} photo={stu.photo} className="size-10 shrink-0 text-xs" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{stu.name}</p>
                          <p className="num text-xs text-muted">
                            {stu.percentage !== null ? `${stu.percentage}% (${stu.score}/${stu.totalMarks})` : "Pending evaluation"}
                            {stu.priorDelta !== null && (
                              <span className={cx("ml-2", stu.priorDelta < 0 ? "text-rose-600" : "text-teal-700")}>
                                {stu.priorDelta >= 0 ? `+${stu.priorDelta}%` : `${stu.priorDelta}%`} vs prior
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <Badge tone={stu.priority === "high" ? "danger" : "warn"}>{stu.recommendedAction}</Badge>
                    </div>

                    <ul className="mt-3 space-y-1 text-xs text-muted">
                      {stu.reasons.map((r) => (
                        <li key={r} className="flex items-start gap-1.5">
                          <span aria-hidden className="mt-1 size-1.5 shrink-0 rounded-full bg-slate-400" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs">
                    {stu.attemptId && (
                      <Link
                        href={`/attempts/${stu.attemptId}`}
                        className="rounded-lg border border-line bg-sunken px-2.5 py-1.5 font-medium text-ink hover:border-teal-600/40 hover:text-teal-700"
                      >
                        {stu.status === "pending_review" ? "Evaluate paper" : "View result"}
                      </Link>
                    )}
                    <Link
                      href={`/messages/${stu.studentId}`}
                      className="rounded-lg border border-line bg-surface px-2.5 py-1.5 font-medium text-ink hover:bg-sunken"
                    >
                      Message
                    </Link>
                    {stu.primaryBatchId && (
                      <>
                        <Link
                          href={`/classes/${stu.primaryBatchId}/classwork`}
                          className="rounded-lg border border-line bg-surface px-2.5 py-1.5 font-medium text-muted hover:text-ink"
                        >
                          Assign practice
                        </Link>
                        <Link
                          href={`/classes/${stu.primaryBatchId}/people/${stu.studentId}`}
                          className="rounded-lg px-2 py-1.5 font-medium text-muted hover:text-ink hover:underline"
                        >
                          Profile
                        </Link>
                      </>
                    )}
                  </div>
                </Panel>
              ))}
            </div>
          )}
        </section>

        {/* ==================== H. EXAM MONITORING & INTEGRITY ==================== */}
        <section aria-label="Exam monitoring and integrity" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-ink">Monitoring & Integrity Observations</h2>
              <p className="text-sm text-muted">
                {integrity.monitoringLevel === "off"
                  ? "Automated browser monitoring was disabled for this exam."
                  : `Monitoring mode: ${integrity.monitoringLevel}. Observations are kept separate from academic scores.`}
              </p>
            </div>
            <Link href={`/exams/${exam.id}/monitor`} className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400">
              Open live monitor →
            </Link>
          </div>

          {/* Mandatory non-accusatory explanation */}
          <div className="flex items-start gap-3 rounded-xl border border-line bg-sunken/70 px-4 py-3 text-xs leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal-700 dark:text-teal-400" />
            <p>
              <strong className="font-semibold text-ink">Important context:</strong> Leaving an exam tab, losing internet connection, or copying text is{" "}
              <strong className="text-ink">not proof of cheating</strong>. Monitoring events never automatically penalize students or alter their marks. Always speak with the student before drawing conclusions.
            </p>
          </div>

          {integrity.monitoringLevel !== "off" && (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  ["Tab exits", intelligence.monitoringCategories.tabExits],
                  ["Fullscreen exits", intelligence.monitoringCategories.fullscreenExits],
                  ["Outside clicks", intelligence.monitoringCategories.outsideClicks],
                  ["Copy / paste", intelligence.monitoringCategories.copyPasteEvents],
                  ["Connection drops", intelligence.monitoringCategories.connectionInterruptions],
                  ["Repeated notices", intelligence.monitoringCategories.repeatedStudentsCount],
                ].map(([label, val]) => (
                  <Panel key={label as string} className="p-3.5">
                    <p className="text-[11px] font-medium text-muted">{label}</p>
                    <p className="num mt-1 text-xl font-semibold text-ink">{val}</p>
                  </Panel>
                ))}
              </div>

              {integrity.records.length > 0 ? (
                <Panel className="divide-y divide-line overflow-hidden">
                  {integrity.records.slice(0, 12).map((rec) => (
                    <div key={rec.attemptId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/attempts/${rec.attemptId}`} className="font-medium text-ink hover:text-teal-700 hover:underline">
                            {rec.name}
                          </Link>
                          <Badge tone={INTEGRITY_META[rec.reviewStatus].tone}>
                            {INTEGRITY_META[rec.reviewStatus].label}
                          </Badge>
                        </div>
                        <p className="num mt-1 text-xs text-muted">
                          {rec.eventTypeCounts.map((e) => `${e.label} (${e.count})`).join(" · ")}
                          {rec.latestEventAt && ` · Last at ${fmtDateTime(rec.latestEventAt)}`}
                        </p>
                      </div>
                      <Link
                        href={`/attempts/${rec.attemptId}`}
                        className="shrink-0 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
                      >
                        Inspect timeline →
                      </Link>
                    </div>
                  ))}
                </Panel>
              ) : (
                <Panel className="p-4 text-xs text-muted">
                  No monitoring events were recorded across {plural(integrity.attemptsEvaluated, "evaluated attempt")}.
                </Panel>
              )}
            </>
          )}
        </section>

        {/* ==================== I. HISTORICAL BATCH PERFORMANCE ==================== */}
        <section aria-label="Historical batch performance" className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-ink">Historical Batch Performance</h2>
            <p className="text-sm text-muted">
              Tracks average marks, pass rates, and MCQ vs. coding accuracy across your previous {exam.subject} and batch assessments.
            </p>
          </div>

          <Panel className="p-5 sm:p-6">
            <HistoricalTrendChart history={intelligence.history} />

            {intelligence.history.filter((h) => h.avgScore !== null).length >= 2 && (
              <div className="mt-5 overflow-x-auto border-t border-line pt-4">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-line text-muted">
                      <th className="py-2 pr-4 font-medium">Exam</th>
                      <th className="py-2 pr-4 font-medium">Date</th>
                      <th className="py-2 pr-4 font-medium">Graded</th>
                      <th className="py-2 pr-4 font-medium">Average</th>
                      <th className="py-2 pr-4 font-medium">Pass rate</th>
                      <th className="py-2 pr-4 font-medium">MCQ / Coding</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {intelligence.history
                      .filter((h) => h.avgScore !== null)
                      .map((h) => (
                        <tr key={h.examId} className={h.isCurrent ? "bg-teal-50/40 dark:bg-teal-950/20" : undefined}>
                          <td className="py-2.5 pr-4 font-medium text-ink">
                            {h.isCurrent ? (
                              <span>{h.title} (Current)</span>
                            ) : (
                              <Link href={`/exams/${h.examId}/results`} className="hover:text-teal-700 hover:underline">
                                {h.title}
                              </Link>
                            )}
                          </td>
                          <td className="num py-2.5 pr-4 text-muted">{fmtDate(h.date)}</td>
                          <td className="num py-2.5 pr-4 text-ink">{h.gradedCount}</td>
                          <td className="num py-2.5 pr-4 font-semibold text-ink">{h.avgScore}%</td>
                          <td className="num py-2.5 pr-4 text-ink">{h.passRate !== null ? `${h.passRate}%` : "—"}</td>
                          <td className="num py-2.5 pr-4 text-muted">
                            {h.mcqAccuracy !== null ? `${h.mcqAccuracy}%` : "—"} /{" "}
                            {h.practicalAccuracy !== null ? `${h.practicalAccuracy}%` : "—"}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </section>
      </div>

      {/* Teacher Message Students Modal (real ExamNote + Chat + Push + optional Email) */}
      <Modal open={msgOpen} onOpenChange={setMsgOpen} title="Message exam students">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            runMsg(
              () =>
                sendTeacherExamFeedback({
                  examId: exam.id,
                  audience: msgAudience,
                  message: msgText,
                  includeScore: msgIncludeScore,
                  alsoEmail: msgAlsoEmail,
                }),
              () => setMsgOpen(false),
            );
          }}
        >
          <p className="-mt-2 text-xs text-muted">
            Saved on each student&rsquo;s exam page permanently and delivered in Messages & notifications.
          </p>

          <fieldset>
            <legend className="mb-1.5 text-xs font-medium text-ink">Audience</legend>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", "Everyone"],
                  ["submitted", "Submitted"],
                  ["passed", "Passed"],
                  ["failed", "Did not pass"],
                  ["not_taken", "Did not participate"],
                ] as [Audience, string][]
              )
                .filter(([id]) => audienceCounts[id] > 0 || id === "all")
                .map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={msgAudience === id}
                    onClick={() => {
                      setMsgAudience(id);
                      setMsgText(TEMPLATE_MESSAGES[id]);
                    }}
                    className={cx(
                      "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors",
                      msgAudience === id
                        ? "border-teal-600 bg-teal-600 text-white"
                        : "border-line bg-surface text-ink hover:bg-sunken",
                    )}
                  >
                    <span>{label}</span>
                    <span className="num opacity-80">{audienceCounts[id]}</span>
                  </button>
                ))}
            </div>
          </fieldset>

          <Field label="Message" hint={`${msgText.length}/850 characters`}>
            <textarea
              rows={4}
              required
              minLength={5}
              maxLength={850}
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              className="field"
            />
          </Field>

          <div className="space-y-2.5">
            <Checkbox
              label="Include each student's individual score"
              hint="Each student sees only their own marks."
              checked={msgIncludeScore}
              onChange={(e) => setMsgIncludeScore(e.target.checked)}
            />
            <Checkbox
              label="Also send by email"
              hint="Helpful if some students don't check app notifications."
              checked={msgAlsoEmail}
              onChange={(e) => setMsgAlsoEmail(e.target.checked)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" disabled={sendingMsg} onClick={() => setMsgOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={sendingMsg || audienceCounts[msgAudience] === 0 || msgText.trim().length < 5}>
              {sendingMsg ? "Sending…" : `Send to ${plural(audienceCounts[msgAudience], "student")}`}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
