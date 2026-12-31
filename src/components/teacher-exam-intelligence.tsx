"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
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
  { id: "standard", label: "fewer than 45% get it right", value: { easyMinAccuracy: 75, moderateMinAccuracy: 45 } },
  { id: "strict", label: "fewer than 50% get it right", value: { easyMinAccuracy: 80, moderateMinAccuracy: 50 } },
  { id: "flexible", label: "fewer than 40% get it right", value: { easyMinAccuracy: 70, moderateMinAccuracy: 40 } },
];

const STATUS_META: Record<EnhancedStudentReportRow["status"], { label: string; tone: Tone; order: number }> = {
  passed: { label: "Passed", tone: "brand", order: 1 },
  failed: { label: "Did not pass", tone: "danger", order: 2 },
  pending_review: { label: "To mark", tone: "warn", order: 3 },
  in_progress: { label: "Writing now", tone: "gold", order: 4 },
  not_taken: { label: "Didn’t take it", tone: "neutral", order: 5 },
};

const INTEGRITY_META: Record<IntegrityReviewStatus, { label: string; tone: Tone }> = {
  no_flags: { label: "No alerts", tone: "neutral" },
  monitor_notice: { label: "A few alerts", tone: "warn" },
  review_required: { label: "Please check", tone: "danger" },
};

const QTYPE_LABEL: Record<string, string> = {
  text: "MCQ",
  code: "Code MCQ",
  image: "Picture",
  practical: "Coding",
};

const DIFF_BADGE: Record<ObservedDifficulty, { label: string; cls: string }> = {
  easy: { label: "Easy", cls: "bg-brand-soft text-brand-strong border-brand-pale" },
  moderate: { label: "Medium", cls: "bg-sunken text-muted border-line" },
  difficult: { label: "Hard", cls: "bg-danger-soft text-danger border-danger/30" },
  unrated: { label: "Not marked yet", cls: "bg-warn-soft text-warn border-warn/30" },
};

const TEMPLATE_MESSAGES: Record<Audience, string> = {
  all: "Thank you for taking this exam. Look at the questions you missed, and bring your doubts to our next class.",
  submitted: "Your result is ready. Take a few minutes to read why the answers you missed were wrong.",
  passed: "Well done, you passed! Practise the tricky ones once more and aim even higher next time.",
  failed: "This exam was not easy, so please don't lose heart. Look at the questions you missed, practise a few like them, and we'll go over your doubts together in class.",
  not_taken: "You missed this exam. If something went wrong or the time didn’t suit you, tell me, and we’ll find a way.",
};

/** How somebody did beside their own earlier exams in this subject, in words. */
const against = (d: number) => (d === 0 ? "same as before" : `${plural(Math.abs(d), "point")} ${d > 0 ? "more" : "less"} than before`);

/** The results of an exam for its teacher: how it went, what stands out, what to do next, and then every question and every student. */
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
      `Plan for the next class: ${exam.title} (${exam.subject})`,
      s.avgScore === null ? "No paper is marked yet." : `Class average ${s.avgScore}%. ${s.passCount} of ${s.gradedCount} passed.`,
      "",
      ...(hardQs.length
        ? [
            "Go over these questions:",
            ...hardQs.map(
              (q) =>
                `- Q${q.n} (${q.accuracyPercent}% right): ${q.text.slice(0, 90)}${q.text.length > 90 ? "…" : ""}${q.mostWrongOption ? ` (many picked ${q.mostWrongOption.id})` : ""}`,
            ),
            "",
          ]
        : []),
      ...(intelligence.insights.length
        ? ["Keep in mind:", ...intelligence.insights.slice(0, 3).map((i) => `- ${i.title}: ${i.suggestedAction}`)]
        : []),
    ];
    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      setCopiedAgenda(true);
      setTimeout(() => setCopiedAgenda(false), 2200);
    }, () => toast.error("Your browser didn't allow copying."));
  };

  const audienceCounts: Record<Audience, number> = {
    // Whoever is writing right now gets no message, so they aren't counted either.
    all: students.length - s.inProgressCount,
    submitted: s.submittedCount,
    passed: s.passCount,
    failed: s.failCount,
    // Before it closes nobody has missed it yet.
    not_taken: exam.phase === "closed" ? s.notTakenCount : 0,
  };

  const showPart = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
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
                      className="inline-flex items-center rounded-md border border-line bg-sunken px-2 py-0.5 text-sm font-medium text-ink transition-colors hover:border-brand hover:text-brand-strong"
                    >
                      {b.name}
                    </Link>
                  ))}
                </span>
              ) : (
                <span className="rounded-md border border-line bg-sunken px-2 py-0.5 text-sm font-medium text-ink">
                  Open exam
                </span>
              )}
              <span>{fmtDateTime(exam.startDate)}</span>
              <span className="num">{exam.duration} min</span>
              <span className="num">
                {exam.passingMarks} of {exam.totalMarks} marks to pass
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
              <Button size="sm" variant="secondary" onClick={() => openMessageModal("all")} disabled={students.length === 0}>
                <MessageCircle className="size-4" />
                Message class
              </Button>
              <Button size="sm" variant="secondary" disabled={preparingPdf} onClick={handlePrintPdf}>
                <Printer className="size-4" />
                {preparingPdf ? "One moment" : "Save as PDF"}
              </Button>
              <Button size="sm" variant="secondary" onClick={downloadCsv}>
                <ArrowDown className="size-4" />
                CSV
              </Button>
            </div>
          </div>

          {/* Pending Evaluation clarity banner (never mix graded & pending silently) */}
          {s.pendingReviewCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warn/30 bg-warn-soft px-4 py-3 text-sm">
              <p className="text-warn">
                <strong className="font-semibold">{plural(s.pendingReviewCount, "paper")} left to mark.</strong> {s.pendingReviewCount === 1 ? "It counts" : "They count"} in the average and the ranks as soon as you are done.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStudentFilter("pending_review");
                  showPart("student-intelligence");
                }}
                className="text-sm font-semibold text-warn underline underline-offset-2 hover:text-warn"
              >
                Show them
              </button>
            </div>
          )}

          {/* Primary 4-KPI Strip (clean hierarchy, restrained teal accent, explicit denominators) */}
          <div className="grid grid-cols-2 gap-3.5 max-sm:gap-2.5 xl:grid-cols-4">
            <Panel className="p-4 sm:p-5">
              <p className="text-sm font-medium text-muted">Class average</p>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
                <span className="num text-3xl font-semibold tracking-tight text-ink">
                  {s.avgScore !== null ? `${s.avgScore}%` : "—"}
                </span>
                {s.medianScore !== null && (
                  <span className="num text-sm font-medium text-muted">middle mark {s.medianScore}%</span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted">
                {s.gradedCount > 0
                  ? `From ${plural(s.gradedCount, "marked paper")}`
                  : "No paper is marked yet"}
              </p>
            </Panel>

            <Panel className="p-4 sm:p-5">
              <p className="text-sm font-medium text-muted">Passed</p>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
                <span
                  className={cx(
                    "num text-3xl font-semibold tracking-tight",
                    s.passRate !== null && s.passRate >= 60
                      ? "text-brand-strong"
                      : s.passRate !== null && s.passRate < 45
                        ? "text-danger"
                        : "text-ink",
                  )}
                >
                  {s.passRate !== null ? `${s.passRate}%` : "—"}
                </span>
                {s.gradedCount > 0 && (
                  <span className="num text-sm text-muted">
                    {s.passCount} of {s.gradedCount}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted">
                {s.failCount ? `${plural(s.failCount, "student")} did not pass` : s.gradedCount ? "Everybody passed" : "No paper is marked yet"}
              </p>
            </Panel>

            <Panel className="p-4 sm:p-5">
              <p className="text-sm font-medium text-muted">Took part</p>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
                <span className="num text-3xl font-semibold tracking-tight text-ink">
                  {s.submittedCount}
                  {s.registeredCount !== null && (
                    <span className="text-lg font-normal text-muted"> of {s.registeredCount}</span>
                  )}
                </span>
                <span className="text-sm text-muted">handed in</span>
              </div>
              <p className="mt-2 text-sm text-muted">
                {[
                  s.pendingReviewCount > 0 && `${s.pendingReviewCount} to mark`,
                  s.inProgressCount > 0 && `${s.inProgressCount} writing now`,
                  s.notTakenCount > 0 && `${s.notTakenCount} ${exam.phase === "closed" ? "didn’t take it" : "yet to start"}`,
                ]
                  .filter(Boolean)
                  .join(", ") || "Every paper is marked"}
              </p>
            </Panel>

            <Panel className="p-4 sm:p-5">
              <p className="text-sm font-medium text-muted">Time taken</p>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
                <span className="num text-3xl font-semibold tracking-tight text-ink">
                  {s.avgTimeSeconds !== null ? `${Math.round(s.avgTimeSeconds / 60)} min` : "—"}
                </span>
                <span className="text-sm text-muted">of {exam.duration} on average</span>
              </div>
              <p className="num mt-2 text-sm text-muted">
                {s.highestScore !== null && s.lowestScore !== null
                  ? `Marks from ${s.lowestScore}% to ${s.highestScore}%`
                  : `${plural(exam.questionCount, "question")}, ${exam.totalMarks} marks`}
              </p>
            </Panel>
          </div>
        </section>
        <section aria-label="Performance overview" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2>How the class did</h2>
              <p className="text-sm text-muted">Their marks, who took part, and how long it took them.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Panel className="p-5 sm:p-6 lg:col-span-7">
              <h3 className="mb-3 text-base!">Marks</h3>
              <ScoreDistributionChart
                distribution={distribution}
                students={students}
                summary={s}
                passingPercent={passingPercent}
              />
            </Panel>

            <Panel className="flex flex-col p-5 sm:p-6 lg:col-span-5">
              <h3 className="mb-4 text-base!">Who passed</h3>
              <div className="my-auto"><PassParticipationDonut summary={s} closed={exam.phase === "closed"} /></div>
            </Panel>

            <Panel className="p-5 sm:p-6 lg:col-span-7">
              <h3 className="mb-2 text-base!">Marks and time</h3>
              <ScoreVsTimeScatter
                students={students}
                durationMin={exam.duration}
                passingPercent={passingPercent}
                avgTimeSeconds={s.avgTimeSeconds}
              />
            </Panel>

            <Panel className="p-5 sm:p-6 lg:col-span-5">
              <h3 className="mb-4 text-base!">How long they took</h3>
              <CompletionTimeChart buckets={timeDistribution} durationMin={exam.duration} avgSeconds={s.avgTimeSeconds} />
            </Panel>
          </div>
        </section>
        <section aria-label="Teaching insights" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2>What stands out</h2>
              <p className="text-sm text-muted">
                Each point comes with the numbers behind it.
              </p>
            </div>
          </div>

          {intelligence.insights.length > 0 ? (
            <div className={cx("grid grid-cols-1 gap-3.5", intelligence.insights.length > 1 && "md:grid-cols-2")}>
              {intelligence.insights.map((ins) => (
                <Panel key={ins.id} className="flex flex-col justify-between p-5">
                  <div>
                    {ins.severity !== "medium" && <div className="mb-2"><Badge tone={ins.severity === "high" ? "warn" : "brand"}>{ins.severity === "high" ? "Look at this first" : "Going well"}</Badge></div>}
                    <h3 className="text-base! leading-snug">{ins.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{ins.observation}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {ins.evidence.map((ev) => (
                        <span
                          key={ev}
                          className="num inline-flex items-center rounded-md border border-line bg-sunken px-2 py-0.5 text-sm font-medium text-ink"
                        >
                          {ev}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 border-t border-line pt-3 text-sm">
                    <span className="font-semibold text-brand-strong">Try this: </span>
                    <span className="text-ink">{ins.suggestedAction}</span>
                  </div>
                </Panel>
              ))}
            </div>
          ) : (
            <Panel className="p-5 text-sm text-muted">
              This fills up once the first papers are marked.
            </Panel>
          )}

          {/* Topic / Question-Type / Authored-Difficulty Breakdown */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {topics.metadataAvailable ? (
              <Panel className="p-5 sm:p-6">
                <div className="mb-4 flex items-baseline justify-between gap-2">
                  <h3 className="text-base!">By topic</h3>
                  <span className="text-sm text-muted">
                    {topics.taggedQuestionCount} of {topics.totalQuestionCount} questions have a topic
                  </span>
                </div>
                <ul className="space-y-3.5">
                  {topics.topics.map((t) => (
                    <li key={t.key}>
                      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium text-ink">
                          {t.label} <span className="font-normal text-muted">({plural(t.questionCount, "question")})</span>
                        </span>
                        <span className="num font-semibold text-ink">
                          {t.avgAccuracy !== null ? `${t.avgAccuracy}%` : "Pending"}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-sunken">
                        <div
                          className={cx(
                            "grow-x h-full rounded-full",
                            (t.avgAccuracy ?? 0) < activeThresholds.moderateMinAccuracy ? "bg-danger" : "bg-brand",
                          )}
                          style={{ width: `${t.avgAccuracy ?? 0}%` }}
                        />
                      </div>
                      {t.strugglingCount > 0 && (
                        <p className="mt-1 text-sm text-muted">
                          {plural(t.strugglingCount, "student")} got less than half right
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </Panel>
            ) : (
              <Panel className="p-5 sm:p-6">
                <div className="mb-4 flex items-baseline justify-between gap-2">
                  <h3 className="text-base!">Easy, medium and hard</h3>
                  <span className="text-sm text-muted">No topics added yet</span>
                </div>
                <ul className="space-y-3.5">
                  {topics.byDifficulty.map((g) => (
                    <li key={g.key}>
                      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-medium text-ink">
                          {g.label} <span className="font-normal text-muted">({plural(g.questionCount, "question")})</span>
                        </span>
                        <span className="num font-semibold text-ink">
                          {g.avgAccuracy !== null ? `${g.avgAccuracy}%` : "Pending"}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-sunken">
                        <div
                          className={cx(
                            "grow-x h-full rounded-full",
                            (g.avgAccuracy ?? 0) < activeThresholds.moderateMinAccuracy ? "bg-danger" : "bg-brand",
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
                <h3 className="text-base!">By kind of question</h3>
              </div>
              <ul className="space-y-3.5">
                {topics.byQuestionType.map((g) => (
                  <li key={g.key}>
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium text-ink">
                        {g.label} <span className="font-normal text-muted">({plural(g.questionCount, "question")}, {plural(g.totalMarks, "mark")})</span>
                      </span>
                      <span className="num font-semibold text-ink">
                        {g.avgAccuracy !== null ? `${g.avgAccuracy}%` : "Pending"}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-sunken">
                      <div
                        className={cx(
                          "grow-x h-full rounded-full",
                          (g.avgAccuracy ?? 0) < activeThresholds.moderateMinAccuracy ? "bg-danger" : "bg-brand",
                        )}
                        style={{ width: `${g.avgAccuracy ?? 0}%` }}
                      />
                    </div>
                    {g.highestStudent && g.lowestStudent && g.highestStudent.studentId !== g.lowestStudent.studentId && (
                      <p className="num mt-1 text-sm text-muted">
                        Best: {g.highestStudent.name}, {g.highestStudent.accuracy}%. Lowest: {g.lowestStudent.name}, {g.lowestStudent.accuracy}%.
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </section>
        <section aria-label="Classroom action center" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2>What to do next</h2>
              <p className="text-sm text-muted">The most useful step comes first.</p>
            </div>
            <Button size="sm" variant="secondary" onClick={copyClassAgenda}>
              {copiedAgenda ? <Copied className="size-4 text-brand-strong" /> : <Copy className="size-4" />}
              {copiedAgenda ? "Copied" : "Copy a plan for class"}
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
                      role="checkbox"
                      aria-checked={checked}
                      aria-label={`${act.title}: done`}
                      className={cx(
                        "tap relative mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
                        checked
                          ? "border-brand bg-brand text-on-brand"
                          : "border-line-strong bg-surface hover:border-brand",
                      )}
                    >
                      {checked && <Check className="size-3.5" />}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={cx("text-sm font-semibold text-ink", checked && "line-through")}>{act.title}</p>
                        {act.priority === "high" && !checked && (
                          <Badge tone="warn">First</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm text-muted">{act.detail}</p>
                      {act.evidence && <p className="num mt-1 text-sm font-medium text-muted">{act.evidence}</p>}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 pl-8 sm:pl-0">
                    {act.kind === "review_questions" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setQuestionFilter("difficult");
                          showPart("question-intelligence");
                        }}
                      >
                        See the questions
                        <ArrowRight className="size-3.5" />
                      </Button>
                    )}
                    {act.kind === "contact_students" && act.targetAudience && (
                      <Button size="sm" variant="secondary" onClick={() => openMessageModal(act.targetAudience!)}>
                        <MessageCircle className="size-3.5" />
                        Write to them
                      </Button>
                    )}
                    {act.href && (
                      <Link
                        href={act.href}
                        className="inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-sunken"
                      >
                        {act.kind === "grade_pending"
                          ? "Open first paper"
                          : act.kind === "assign_practice"
                            ? "Open homework"
                            : "New exam"}
                        <ArrowRight className="size-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </Panel>
        </section>
        <section id="question-intelligence" aria-label="Question intelligence" className="scroll-mt-20 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2>Questions</h2>
              <p className="text-sm text-muted">
                The hardest ones come first. Open one to see what they picked and who missed it.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm text-muted">
              <span>Hard means</span>
              <select
                value={thresholdId}
                onChange={(e) => setThresholdId(e.target.value)}
                className="min-h-11 sm:min-h-9 rounded-xl border border-line-strong bg-surface px-2.5 text-sm font-medium text-ink"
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
                ["difficult", "Hard", questions.filter((q) => classifyObservedDifficulty(q.accuracyPercent, activeThresholds) === "difficult").length],
                ["moderate", "Medium", questions.filter((q) => classifyObservedDifficulty(q.accuracyPercent, activeThresholds) === "moderate").length],
                ["easy", "Easy", questions.filter((q) => classifyObservedDifficulty(q.accuracyPercent, activeThresholds) === "easy").length],
                ["low_accuracy", "Missed by most", questions.filter((q) => q.accuracyPercent !== null && q.accuracyPercent < 50).length],
                ["mcq", "Multiple choice", questions.filter((q) => !q.practical).length],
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
                  "inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors",
                  questionFilter === id
                    ? "border-brand bg-brand text-on-brand"
                    : "border-line bg-surface text-ink hover:bg-sunken",
                )}
              >
                <span>{label}</span>
                <span className={cx("num text-sm", questionFilter === id ? "text-on-brand/85" : "text-muted")}>
                  {count}
                </span>
              </button>
            ))}
          </div>

          {filteredQuestions.length === 0 ? (
            <Empty title="No question is like that">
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
                        <div className="mb-1.5 flex flex-wrap items-center gap-2 text-sm">
                          <span className="num font-semibold text-ink">Q{q.n}</span>
                          <span className="rounded border border-line bg-sunken px-1.5 py-0.5 font-medium text-muted">
                            {QTYPE_LABEL[q.questionType] ?? q.questionType}
                          </span>
                          <span className="text-muted">Meant to be {q.authoredDifficulty}</span>
                          <span className={cx("rounded-full border px-2 py-0.5 text-sm font-medium", diffMeta.cls)}>
                            {diffMeta.label}
                          </span>
                          <span className="num text-muted">{plural(q.marks, "mark")}</span>
                          {q.topic && <span className="text-brand-strong">{q.topic}</span>}
                          {wording?.flagged && (
                            <span
                              title={wording.reason}
                              className="rounded-full border border-warn/30 bg-warn-soft px-2 py-0.5 text-sm font-medium text-warn"
                            >
                              Check wording
                            </span>
                          )}
                        </div>

                        <p className="text-sm leading-relaxed font-medium break-words text-ink">{q.text}</p>

                        {/* Compact metrics strip */}
                        <div className="num mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                          <span className="text-brand-strong">{q.correctCount} right</span>
                          {q.partialCount > 0 && <span className="text-warn">{q.partialCount} partly right</span>}
                          <span className="text-danger">{q.incorrectCount} wrong</span>
                          <span>{q.unansweredCount} skipped</span>
                          {q.pendingCount > 0 && <span className="font-medium text-warn">{q.pendingCount} to mark</span>}
                          {q.mostWrongOption && (
                            <span>
                              Most picked wrong answer: <strong className="text-ink">{q.mostWrongOption.id}</strong> ({q.mostWrongOption.count})
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right accuracy meter + expand button */}
                      <div className="flex shrink-0 items-center justify-between gap-4 sm:w-44 sm:flex-col sm:items-end sm:gap-2">
                        <div className="w-32 sm:w-full">
                          <div className="mb-1 flex items-baseline justify-between text-sm">
                            <span className="text-muted">Got it right</span>
                            <span className="num font-semibold text-ink">
                              {q.accuracyPercent !== null ? `${q.accuracyPercent}%` : "Not marked"}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-sunken">
                            <div
                              className={cx(
                                "h-full rounded-full transition-all",
                                obs === "difficult" ? "bg-danger" : obs === "easy" ? "bg-brand" : "bg-muted",
                              )}
                              style={{ width: `${q.accuracyPercent ?? 0}%` }}
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleQuestion(q.id)}
                          aria-expanded={expanded}
                          className="tap relative text-sm font-medium text-brand-strong hover:underline"
                        >
                          {expanded ? "Close" : "See the answers"}
                        </button>
                      </div>
                    </div>

                    {/* Inline expandable response pattern detail */}
                    {expanded && (
                      <div className="mt-4 space-y-4 rounded-xl border border-line bg-sunken/50 p-4">
                        {wording?.flagged && (
                          <p className="rounded-lg border border-warn/30 bg-warn-soft px-3 py-2 text-sm text-warn">
                            {wording.reason} A hard question isn’t always a bad one, so read it once more first.
                          </p>
                        )}

                        {q.optionDistribution.length > 0 && q.evaluatedCount > 0 && (
                          <div className="space-y-2.5">
                            <p className="text-sm font-semibold text-muted">What they picked</p>
                            <ul className="space-y-2">
                              {q.optionDistribution.map((opt) => (
                                <li key={opt.id}>
                                  <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                                    <span className="min-w-0 break-words text-ink">
                                      <strong className="num mr-1.5">{opt.id}.</strong>
                                      {opt.text}
                                      {opt.isCorrect && (
                                        <span className="ml-2 inline-flex rounded bg-brand-soft px-1.5 py-0.5 text-sm font-semibold text-brand-strong">
                                          Right answer
                                        </span>
                                      )}
                                      {!opt.isCorrect && q.mostWrongOption?.id === opt.id && (
                                        <span className="ml-2 inline-flex rounded bg-danger-soft px-1.5 py-0.5 text-sm font-semibold text-danger">
                                          Often picked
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
                                          ? "bg-brand"
                                          : q.mostWrongOption?.id === opt.id
                                            ? "bg-danger"
                                            : "bg-line-strong",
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
                                <p className="mb-1.5 text-sm font-semibold text-danger">
                                  Wrong or partly right ({stuList.missed.length})
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {stuList.missed.slice(0, 8).map((st) => (
                                    <Link
                                      key={st.attemptId}
                                      href={`/attempts/${st.attemptId}#q${q.n}`}
                                      className="rounded-md border border-line bg-surface px-2 py-0.5 text-sm text-ink hover:border-brand hover:text-brand-strong"
                                    >
                                      {st.name}
                                      {st.picked ? ` (${st.picked})` : ""}
                                    </Link>
                                  ))}
                                  {stuList.missed.length > 8 && (
                                    <span className="text-sm text-muted">+{stuList.missed.length - 8} more</span>
                                  )}
                                </div>
                              </div>
                            )}

                            {stuList.skipped.length > 0 && (
                              <div>
                                <p className="mb-1.5 text-sm font-semibold text-muted">
                                  Skipped ({stuList.skipped.length})
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {stuList.skipped.slice(0, 8).map((st) => (
                                    <Link
                                      key={st.attemptId}
                                      href={`/attempts/${st.attemptId}#q${q.n}`}
                                      className="rounded-md border border-line bg-surface px-2 py-0.5 text-sm text-muted hover:text-ink"
                                    >
                                      {st.name}
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            )}

                            {stuList.pending.length > 0 && (
                              <div>
                                <p className="mb-1.5 text-sm font-semibold text-warn">
                                  To mark ({stuList.pending.length})
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {stuList.pending.slice(0, 8).map((st) => (
                                    <Link
                                      key={st.attemptId}
                                      href={`/attempts/${st.attemptId}#q${q.n}`}
                                      className="rounded-md border border-warn/30 bg-warn-soft px-2 py-0.5 text-sm font-medium text-warn hover:bg-warn-soft"
                                    >
                                      Mark {st.name}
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
                    Show {Math.min(15, filteredQuestions.length - visibleQuestions)} more
                  </Button>
                </div>
              )}
            </Panel>
          )}
        </section>
        <section id="student-intelligence" aria-label="Student performance intelligence" className="scroll-mt-20 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2>Students</h2>
              <p className="text-sm text-muted">
                Their marks, how that compares with their earlier exams, and their papers.
              </p>
            </div>
          </div>

          {/* Filter pills */}
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter students">
            {(
              [
                ["all", "All students", students.length],
                ["passed", "Passed", s.passCount],
                ["failed", "Did not pass", s.failCount],
                ["pending_review", "To mark", s.pendingReviewCount],
                ["not_taken", exam.phase === "closed" ? "Didn’t take it" : "Yet to start", s.notTakenCount],
                ["needs_attention", "Need you", intelligence.attentionStudents.length],
                ["review_required", "Alerts to check", s.flaggedIntegrityCount],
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
                    "inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors",
                    studentFilter === id
                      ? "border-brand bg-brand text-on-brand"
                      : "border-line bg-surface text-ink hover:bg-sunken",
                  )}
                >
                  <span>{label}</span>
                  <span className={cx("num text-sm", studentFilter === id ? "text-on-brand/85" : "text-muted")}>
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
              placeholder="Search a name, roll number, email or class"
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
              <option value="name">By name</option>
              <option value="time">Longest time first</option>
              <option value="status">By result</option>
            </select>
          </div>

          <p className="text-sm text-muted">
            Showing <strong className="num font-semibold text-ink">{filteredStudents.length}</strong> of{" "}
            <span className="num">{students.length}</span> students
            {(studentQuery || studentFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setStudentQuery("");
                  setStudentFilter("all");
                }}
                className="ml-2 font-medium text-brand-strong hover:underline"
              >
                Show everyone
              </button>
            )}
          </p>

          {filteredStudents.length === 0 ? (
            <Empty title="Nobody found">Try another name, or show everyone.</Empty>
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
                          <Avatar name={row.name} photo={row.photo} className="size-10 shrink-0 text-sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">
                              {row.rank !== null && <span className="num mr-1.5 text-muted">#{row.rank}</span>}
                              {row.name}
                            </p>
                            <p className="truncate text-sm text-muted">
                              {[row.rollNumber, row.batchNames[0]].filter(Boolean).join(", ") || row.email}
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          {row.percentage !== null && row.status !== "pending_review" ? (
                            <>
                              <p className={cx("num text-base font-semibold", row.status === "passed" ? "text-brand-strong" : "text-danger")}>
                                {row.percentage}%
                              </p>
                              <p className="num text-sm text-muted">{row.score}/{row.totalMarks}</p>
                            </>
                          ) : (
                            <Badge tone={STATUS_META[row.status].tone}>{STATUS_META[row.status].label}</Badge>
                          )}
                        </div>
                      </div>

                      {row.status !== "not_taken" && row.status !== "in_progress" && (
                        <div className="num mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-2.5 text-sm text-muted">
                          <span className="text-brand-strong">{row.correctCount} right</span>
                          {row.partialCount > 0 && <span className="text-warn">{row.partialCount} partly</span>}
                          <span className="text-danger">{row.wrongCount} wrong</span>
                          <span>{row.skippedCount} skipped</span>
                          {row.timeTaken > 0 && <span>{fmtDuration(row.timeTaken)}</span>}
                          {trend && (
                            <span className={trend.deltaFromPriorAvg >= 0 ? "text-brand-strong" : "text-danger"}>
                              {against(trend.deltaFromPriorAvg)}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-sm text-muted">
                          {row.integrityStatus !== "no_flags" ? INTEGRITY_META[row.integrityStatus].label : "No alerts"}
                        </span>
                        {href && (
                          <Link href={href} className="text-sm font-semibold text-brand-strong hover:underline">
                            {row.needsReviewCount > 0 ? `Mark ${row.needsReviewCount}` : row.attemptId ? "Open paper" : "Profile"}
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
                      <th className={th}>Place</th>
                      <th className={th}>Student</th>
                      <th className={th}>Marks</th>
                      <th className={th}>Answers</th>
                      <th className={th}>Time</th>
                      <th className={th}>Result</th>
                      <th className={th}>Alerts</th>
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
                              <Avatar name={row.name} photo={row.photo} className="size-8 shrink-0 text-sm" />
                              <div className="min-w-0">
                                <Link
                                  href={row.attemptId ? `/attempts/${row.attemptId}` : profileHref}
                                  className="block truncate font-medium text-ink hover:text-brand-strong hover:underline"
                                >
                                  {row.name}
                                </Link>
                                <span className="block truncate text-sm text-muted">
                                  {[row.rollNumber, row.batchNames[0]].filter(Boolean).join(", ") || row.email}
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
                                      row.status === "passed" ? "text-brand-strong" : "text-danger",
                                    )}
                                  >
                                    {row.percentage}%
                                  </span>
                                  <span className="num text-sm text-muted">
                                    {row.score}/{row.totalMarks}
                                  </span>
                                </div>
                                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-sunken">
                                  <div
                                    className={cx("h-full rounded-full", row.status === "passed" ? "bg-brand" : "bg-danger")}
                                    style={{ width: `${Math.min(100, row.percentage)}%` }}
                                  />
                                </div>
                                {trend && (
                                  <span
                                    className={cx(
                                      "num mt-0.5 block text-sm",
                                      trend.deltaFromPriorAvg >= 0 ? "text-brand-strong" : "text-danger",
                                    )}
                                  >
                                    {against(trend.deltaFromPriorAvg)}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-sm text-muted">—</span>
                            )}
                          </td>
                          <td className={cx(td, "num text-sm whitespace-nowrap")}>
                            {written ? (
                              <span className="inline-flex items-center gap-2">
                                <span className="font-medium text-brand-strong">{row.correctCount} right</span>
                                {row.partialCount > 0 && <span className="text-warn">{row.partialCount} partly</span>}
                                <span className="text-danger">{row.wrongCount} wrong</span>
                                <span className="text-muted">{row.skippedCount} skipped</span>
                              </span>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </td>
                          <td className={cx(td, "num text-sm whitespace-nowrap text-muted")}>
                            {row.timeTaken > 0 ? fmtDuration(row.timeTaken) : "—"}
                          </td>
                          <td className={td}>
                            <Badge tone={STATUS_META[row.status].tone}>{STATUS_META[row.status].label}</Badge>
                          </td>
                          <td className={td}>
                            {row.status === "not_taken" ? (
                              <span className="text-sm text-muted">—</span>
                            ) : (
                              <span
                                title={plural(row.eventCount, "alert")}
                                className={cx(
                                  "text-sm",
                                  row.integrityStatus === "review_required"
                                    ? "font-semibold text-danger"
                                    : row.integrityStatus === "monitor_notice"
                                      ? "font-medium text-warn"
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
                                  "inline-flex min-h-11 sm:min-h-8 items-center rounded-lg px-2.5 text-sm font-semibold transition-colors",
                                  row.needsReviewCount > 0
                                    ? "bg-warn-soft text-warn hover:bg-warn-soft"
                                    : "text-brand-strong hover:bg-brand-soft",
                                )}
                              >
                                {row.needsReviewCount > 0 ? `Mark ${row.needsReviewCount}` : "Open paper"}
                              </Link>
                            ) : (
                              <Link href={profileHref} className="text-sm font-medium text-muted hover:text-ink hover:underline">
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
                    Show {Math.min(30, filteredStudents.length - visibleStudents)} more students
                  </Button>
                </div>
              )}
            </>
          )}
        </section>
        <section aria-label="Students requiring attention" className="space-y-4">
          <div>
            <h2>Students who need you</h2>
            <p className="text-sm text-muted">
              Low marks, many skipped questions, or less than in their earlier exams.
            </p>
          </div>

          {intelligence.attentionStudents.length === 0 ? (
            <Panel className="p-5 text-sm text-muted">
              Nobody needs extra help after this exam.
            </Panel>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {intelligence.attentionStudents.slice(0, 12).map((stu) => (
                <Panel key={stu.studentId} className="flex flex-col justify-between p-4 sm:p-5">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={stu.name} photo={stu.photo} className="size-10 shrink-0 text-sm" />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{stu.name}</p>
                          <p className="num text-sm text-muted">
                            {stu.percentage !== null ? `${stu.percentage}% (${stu.score} of ${stu.totalMarks})` : "Not marked yet"}
                            {stu.priorDelta !== null && (
                              <span className={cx("ml-2", stu.priorDelta < 0 ? "text-danger" : "text-brand-strong")}>
                                {against(stu.priorDelta)}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <Badge tone={stu.priority === "high" ? "danger" : "warn"}>{stu.recommendedAction}</Badge>
                    </div>

                    <ul className="mt-3 space-y-1 text-sm text-muted">
                      {stu.reasons.map((r) => (
                        <li key={r} className="flex items-start gap-1.5">
                          <span aria-hidden className="mt-1 size-1.5 shrink-0 rounded-full bg-line-strong" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm">
                    {stu.attemptId && (
                      <Link
                        href={`/attempts/${stu.attemptId}`}
                        className="rounded-lg border border-line bg-sunken px-2.5 py-1.5 font-medium text-ink hover:border-brand hover:text-brand-strong"
                      >
                        {stu.status === "pending_review" ? "Mark the paper" : "Open paper"}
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
                          Give practice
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
        <section aria-label="Exam monitoring and integrity" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2>Alerts during the exam</h2>
              <p className="text-sm text-muted">
                {integrity.monitoringLevel === "off"
                  ? "Alerts were turned off for this exam."
                  : "They never change anybody’s marks."}
              </p>
            </div>
            {integrity.monitoringLevel !== "off" && <Link href={`/exams/${exam.id}/monitor`} className="tap text-sm font-semibold text-brand-strong hover:underline">Open monitor</Link>}
          </div>

          {integrity.monitoringLevel !== "off" && (
            <>
              <div className="flex items-start gap-3 rounded-xl border border-line bg-sunken/70 px-4 py-3 text-sm leading-relaxed text-muted">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-strong" />
                <p>
                  An alert is <strong className="font-semibold text-ink">not proof of cheating</strong>. The internet can drop, and a message can open by itself. Talk to the student before you decide anything.
                </p>
              </div>

              {integrity.records.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  ["Left the page", intelligence.monitoringCategories.tabExits],
                  ["Left full screen", intelligence.monitoringCategories.fullscreenExits],
                  ["Clicked outside", intelligence.monitoringCategories.outsideClicks],
                  ["Copied or pasted", intelligence.monitoringCategories.copyPasteEvents],
                  ["Internet dropped", intelligence.monitoringCategories.connectionInterruptions],
                  ["Students with many", intelligence.monitoringCategories.repeatedStudentsCount],
                ].map(([label, val]) => (
                  <Panel key={label as string} className="p-3.5">
                    <p className="text-sm font-medium text-muted">{label}</p>
                    <p className="num mt-1 text-xl font-semibold text-ink">{val}</p>
                  </Panel>
                ))}
              </div>}

              {integrity.records.length > 0 ? (
                <Panel className="divide-y divide-line overflow-hidden">
                  {integrity.records.slice(0, 12).map((rec) => (
                    <div key={rec.attemptId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link href={`/attempts/${rec.attemptId}`} className="font-medium text-ink hover:text-brand-strong hover:underline">
                            {rec.name}
                          </Link>
                          <Badge tone={INTEGRITY_META[rec.reviewStatus].tone}>
                            {INTEGRITY_META[rec.reviewStatus].label}
                          </Badge>
                        </div>
                        <p className="num mt-1 text-sm text-muted">
                          {rec.eventTypeCounts.map((e) => `${e.label} (${e.count})`).join(", ")}
                          {rec.latestEventAt && `, last ${fmtDateTime(rec.latestEventAt)}`}
                        </p>
                      </div>
                      <Link
                        href={`/attempts/${rec.attemptId}`}
                        className="shrink-0 text-sm font-semibold text-brand-strong hover:underline"
                      >
                        See them all
                      </Link>
                    </div>
                  ))}
                </Panel>
              ) : (
                <Panel className="p-4 text-sm text-muted">
                  Not a single one. Nobody left the page or copied anything.
                </Panel>
              )}
            </>
          )}
        </section>
        <section aria-label="Historical batch performance" className="space-y-4">
          <div>
            <h2>Compared with earlier exams</h2>
            <p className="text-sm text-muted">
              Your earlier exams in {exam.subject} and with this class.
            </p>
          </div>

          <Panel className="p-5 sm:p-6">
            <HistoricalTrendChart history={intelligence.history} />

            {intelligence.history.filter((h) => h.avgScore !== null).length >= 2 && (
              <div className="mt-5 overflow-x-auto border-t border-line pt-4">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-muted">
                      <th className="py-2 pr-4 font-medium">Exam</th>
                      <th className="py-2 pr-4 font-medium">Date</th>
                      <th className="py-2 pr-4 font-medium">Papers</th>
                      <th className="py-2 pr-4 font-medium">Average</th>
                      <th className="py-2 pr-4 font-medium">Passed</th>
                      <th className="py-2 pr-4 font-medium">Choice and coding</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {intelligence.history
                      .filter((h) => h.avgScore !== null)
                      .map((h) => (
                        <tr key={h.examId} className={h.isCurrent ? "bg-brand-soft" : undefined}>
                          <td className="py-2.5 pr-4 font-medium text-ink">
                            {h.isCurrent ? (
                              <span>{h.title} (this one)</span>
                            ) : (
                              <Link href={`/exams/${h.examId}/results`} className="hover:text-brand-strong hover:underline">
                                {h.title}
                              </Link>
                            )}
                          </td>
                          <td className="num py-2.5 pr-4 text-muted">{fmtDate(h.date)}</td>
                          <td className="num py-2.5 pr-4 text-ink">{h.gradedCount}</td>
                          <td className="num py-2.5 pr-4 font-semibold text-ink">{h.avgScore}%</td>
                          <td className="num py-2.5 pr-4 text-ink">{h.passRate !== null ? `${h.passRate}%` : "—"}</td>
                          <td className="num py-2.5 pr-4 text-muted">
                            {[h.mcqAccuracy !== null && `${h.mcqAccuracy}% choice`, h.practicalAccuracy !== null && `${h.practicalAccuracy}% coding`].filter(Boolean).join(", ") || "Not marked"}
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
      <Modal open={msgOpen} onOpenChange={setMsgOpen} title="Write to the students">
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
          <p className="-mt-2 text-sm text-muted">
            It stays on their exam page, and they get it in Messages too.
          </p>

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink">Who gets it?</legend>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", "Everyone"],
                  ["submitted", "Handed in"],
                  ["passed", "Passed"],
                  ["failed", "Did not pass"],
                  ["not_taken", "Didn’t take it"],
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
                      "inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors",
                      msgAudience === id
                        ? "border-brand bg-brand text-on-brand"
                        : "border-line bg-surface text-ink hover:bg-sunken",
                    )}
                  >
                    <span>{label}</span>
                    <span className="num opacity-80">{audienceCounts[id]}</span>
                  </button>
                ))}
            </div>
          </fieldset>

          <Field label="Message" hint={msgText.length > 700 ? `${850 - msgText.length} letters left` : undefined}>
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
              label="Add their own marks"
              hint="Everybody sees only their own."
              checked={msgIncludeScore}
              onChange={(e) => setMsgIncludeScore(e.target.checked)}
            />
            <Checkbox
              label="Send an email too"
              hint="For students who don't open the app often."
              checked={msgAlsoEmail}
              onChange={(e) => setMsgAlsoEmail(e.target.checked)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" disabled={sendingMsg} onClick={() => setMsgOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={sendingMsg || audienceCounts[msgAudience] === 0 || msgText.trim().length < 5}>
              {sendingMsg ? "Sending" : `Send to ${plural(audienceCounts[msgAudience], "student")}`}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
