"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, Printer, Search, X } from "@/components/icons";
import Link from "@/components/link";
import { KpiCard, MetricPct } from "@/components/management/charts";
import { ExamFeedbackButton } from "@/components/management/exam-feedback-modal";
import { ManagerWelcomeOverlay, ShareReportButton } from "@/components/management/exam-share-welcome";
import { Avatar, Badge, Button, Empty, Meter, Panel, Section, TableWrap, cx, td, th } from "@/components/ui";
import { fmtDateTime, fmtDuration } from "@/lib/format";
import { buildCsv } from "@/lib/management-analytics";
import type { ExamStudentReportRow, getManagementExamDetail } from "@/server/management-ops";

type Detail = NonNullable<Awaited<ReturnType<typeof getManagementExamDetail>>>;
type FilterStatus = "all" | "passed" | "failed" | "pending_review" | "not_taken";
type SortKey = "rank" | "lowest" | "name" | "time" | "risk";

const STATUS_BADGE: Record<ExamStudentReportRow["status"], { label: string; tone: "brand" | "danger" | "warn" | "gold" | "neutral" }> = {
  passed: { label: "Passed", tone: "brand" },
  failed: { label: "Below pass", tone: "danger" },
  pending_review: { label: "To mark", tone: "warn" },
  in_progress: { label: "Writing now", tone: "gold" },
  not_taken: { label: "Not taken", tone: "neutral" },
};

const RISK_BADGE = {
  low: { label: "Clean", tone: "neutral" as const },
  medium: { label: "Medium", tone: "warn" as const },
  high: { label: "Flagged", tone: "danger" as const },
};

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

  return (
    <div className="space-y-6 sm:space-y-8">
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

      {/* Top Breadcrumb & Actions — responsive 44px touch bar on phones */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <Link href="/management/exams" className="hidden items-center gap-1.5 text-sm font-medium text-muted hover:text-ink lg:inline-flex">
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
          <ShareReportButton examId={exam.id} examTitle={exam.title} senderName={viewerName} className="w-full sm:w-auto" />
          <Button variant="secondary" size="sm" onClick={downloadCsv} className="min-h-11 w-full sm:min-h-9 sm:w-auto">
            <ArrowDown className="size-4" /> CSV
          </Button>
          <Button variant="primary" size="sm" onClick={() => window.print()} className="min-h-11 w-full sm:min-h-9 sm:w-auto">
            <Printer className="size-4" /> PDF
          </Button>
        </div>
      </div>

      {/* Exam Header + Top KPIs */}
      <Panel className="p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium tracking-wider text-teal-700 uppercase dark:text-teal-400">
                {exam.subject} · {exam.kind === "quiz" ? "Quiz" : "Exam"}
              </span>
              <Badge tone={exam.phase === "open" ? "brand" : exam.phase === "upcoming" ? "gold" : "neutral"}>
                {exam.phase === "open" ? "Open now" : exam.phase === "upcoming" ? "Upcoming" : "Closed"}
              </Badge>
            </div>
            <h1 className="mt-1.5 text-xl font-semibold tracking-tight break-words sm:text-2xl">{exam.title}</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Teacher:{" "}
              <Link href={`/management/teachers/${exam.teacherId}`} className="font-medium text-ink hover:underline">
                {exam.teacherName}
              </Link>{" "}
              ·{" "}
              {exam.examType === "open"
                ? "Open to everyone on CodeCitadel"
                : exam.batches.length > 0
                  ? exam.batches.map((b, idx) => (
                      <span key={b.id}>
                        {idx > 0 && ", "}
                        <Link href={`/management/classrooms/${b.id}`} className="font-medium text-ink hover:underline">
                          {b.name}
                        </Link>
                      </span>
                    ))
                  : "Classroom exam"}{" "}
              · {fmtDateTime(new Date(exam.startDate))} · {exam.duration} min · {exam.questionCount} Qs · Pass {exam.passingMarks}/{exam.totalMarks}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
          <KpiCard
            label="Average Score"
            value={summary.avgScore !== null ? `${summary.avgScore}%` : "—"}
            sub={summary.medianScore !== null ? `Median ${summary.medianScore}%` : "No graded papers"}
            accent={summary.avgScore !== null && summary.avgScore >= 70 ? "teal" : undefined}
          />
          <KpiCard
            label="Pass Rate"
            value={summary.passRate !== null ? `${summary.passRate}%` : "—"}
            sub={summary.gradedCount > 0 ? `${summary.passCount} passed · ${summary.failCount} below` : "—"}
            accent={summary.passRate !== null && summary.passRate < 60 ? "danger" : "teal"}
          />
          <KpiCard
            label="Score Range"
            value={
              summary.highestScore !== null && summary.lowestScore !== null
                ? `${summary.highestScore}% – ${summary.lowestScore}%`
                : "—"
            }
            sub="Highest – Lowest"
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
            sub={`of ${exam.duration}m allowed`}
          />
          <KpiCard
            label="Review & Integrity"
            value={summary.pendingReviewCount + summary.flaggedIntegrityCount}
            sub={`${summary.pendingReviewCount} to mark · ${summary.flaggedIntegrityCount} flagged`}
            accent={summary.flaggedIntegrityCount > 0 ? "danger" : undefined}
          />
        </div>
      </Panel>

      {/* Score Distribution + Question Analytics */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Section title="Score Distribution">
          <Panel className="space-y-3.5 p-4 sm:p-5">
            {summary.gradedCount === 0 ? (
              <p className="text-sm text-muted">Distribution bars will appear once students submit graded attempts.</p>
            ) : (
              distribution.map((b) => (
                <div key={b.label}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-ink">{b.label}%</span>
                    <span className="num text-muted">
                      {b.count} {b.count === 1 ? "student" : "students"} ({b.percent}%)
                    </span>
                  </div>
                  <Meter
                    value={b.percent}
                    tone={b.label.startsWith("0") || b.label.startsWith("20") ? "danger" : b.label.startsWith("40") ? "gold" : "brand"}
                    label={`${b.label}%: ${b.count}`}
                  />
                </div>
              ))
            )}
          </Panel>
        </Section>

        <Section
          title={`Question Accuracy (${questions.length})`}
          end={
            questions.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllQuestions((v) => !v)}
                className="min-h-9 rounded-lg px-2 text-xs font-medium text-teal-700 hover:bg-sunken dark:text-teal-400 print:hidden"
              >
                {showAllQuestions ? "Show hardest 6" : `Show all ${questions.length}`}
              </button>
            )
          }
        >
          {questions.length === 0 ? (
            <Empty title="No questions found for this exam" />
          ) : (
            <>
              {/* Mobile iPhone question cards */}
              <div className="space-y-2.5 md:hidden">
                {visibleQuestions.map((q) => (
                  <Panel key={q.id} className="p-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="num rounded-md bg-sunken px-2 py-0.5 text-xs font-semibold text-muted">
                        Q{q.n}
                        {q.practical ? " · Code" : ""}
                      </span>
                      {q.wrongPercent !== null ? (
                        <span className={cx("num text-xs font-semibold", q.wrongPercent >= 50 ? "text-danger" : "text-ink")}>
                          {q.wrongPercent}% missed ({q.wrong}/{q.marked})
                        </span>
                      ) : (
                        <span className="text-xs text-muted">No attempts</span>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-3 text-sm text-ink">{q.text}</p>
                    {q.trap && (
                      <p className="mt-2 rounded-lg bg-sunken/80 px-2.5 py-1.5 text-xs text-muted">
                        Common trap: <strong className="text-ink">{q.trap.id}</strong> ({q.trap.count}×) — {q.trap.text}
                      </p>
                    )}
                  </Panel>
                ))}
              </div>

              {/* Desktop / Tablet question table */}
              <div className="hidden md:block">
                <TableWrap>
                  <thead>
                    <tr className="border-b border-line bg-sunken/60">
                      <th className={th}>Q#</th>
                      <th className={th}>Question</th>
                      <th className={th}>Missed</th>
                      <th className={th}>Common Wrong Answer</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleQuestions.map((q) => (
                      <tr key={q.id}>
                        <td className={cx(td, "num text-xs font-semibold text-muted")}>
                          Q{q.n}
                          {q.practical && <span className="block text-[10px] font-normal">Code</span>}
                        </td>
                        <td className={td}>
                          <span className="line-clamp-2 max-w-[20rem] text-sm">{q.text}</span>
                        </td>
                        <td className={td}>
                          {q.wrongPercent !== null ? (
                            <span className={cx("num text-sm font-medium", q.wrongPercent >= 50 ? "text-danger" : "text-ink")}>
                              {q.wrongPercent}%
                              <span className="block text-[11px] font-normal text-muted">
                                {q.wrong}/{q.marked}
                                {q.skipped > 0 ? ` (${q.skipped} skip)` : ""}
                              </span>
                            </span>
                          ) : (
                            <span className="text-xs text-muted">—</span>
                          )}
                        </td>
                        <td className={cx(td, "text-xs text-muted")}>
                          {q.trap ? (
                            <span>
                              <strong className="text-ink">{q.trap.id}</strong> ({q.trap.count}×):{" "}
                              <span className="line-clamp-1">{q.trap.text}</span>
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </TableWrap>
              </div>
            </>
          )}
        </Section>
      </div>

      {/* All Students Exam Report Card */}
      <Section title={`Student Exam Report Card (${students.length})`}>
        <div className="space-y-4">
          {/* Swipeable status pills on iPhone + 16px no-zoom search/sort controls */}
          <div className="space-y-3 print:hidden">
            <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {(
                [
                  ["all", `All (${students.length})`],
                  ["passed", `Passed (${summary.passCount})`],
                  ["failed", `Below pass (${summary.failCount})`],
                  ...(summary.pendingReviewCount > 0 ? [["pending_review", `To mark (${summary.pendingReviewCount})`] as const] : []),
                  ...(summary.notTakenCount > 0 ? [["not_taken", `Not taken (${summary.notTakenCount})`] as const] : []),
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

            <div className="grid gap-2 sm:flex sm:flex-wrap sm:items-center">
              <label className="relative block sm:flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search student or roll no..."
                  aria-label="Search students in exam report card"
                  className="field min-h-11! py-2! pl-9! text-base sm:min-h-9! sm:py-1! sm:text-xs"
                />
              </label>

              <select
                aria-label="Sort student report card"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="field min-h-11! py-2! text-base sm:min-h-9! sm:w-auto! sm:py-1! sm:text-xs"
              >
                <option value="rank">Sort: Rank (Highest first)</option>
                <option value="lowest">Sort: Lowest score first</option>
                <option value="risk">Sort: Highest integrity risk</option>
                <option value="time">Sort: Time taken</option>
                <option value="name">Sort: Name A–Z</option>
              </select>

              {(query || status !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setStatus("all");
                  }}
                  className="inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium text-teal-700 hover:bg-sunken dark:text-teal-400"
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
              {/* Mobile / iPhone Native Card View */}
              <div className="space-y-2.5 md:hidden print:hidden">
                {filteredStudents.map((s) => {
                  const st = STATUS_BADGE[s.status];
                  const rk = RISK_BADGE[s.band];
                  return (
                    <Link
                      key={s.studentId}
                      href={`/management/students/${s.studentId}`}
                      className="block rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-sunken"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="num grid size-8 shrink-0 place-items-center rounded-lg bg-sunken text-xs font-semibold text-muted">
                            {s.rank !== null ? `#${s.rank}` : "—"}
                          </span>
                          <Avatar name={s.name} photo={s.photo} className="size-9 shrink-0 text-xs" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{s.name}</p>
                            <p className="truncate text-xs text-muted">
                              {[s.rollNumber, s.batchNames[0]].filter(Boolean).join(" · ") || s.email}
                            </p>
                          </div>
                        </div>
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </div>

                      <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl bg-sunken/70 p-2.5 text-center">
                        <div>
                          <p className="num text-base font-semibold text-ink">
                            {s.percentage !== null ? `${s.percentage}%` : "—"}
                          </p>
                          <p className="num text-[11px] text-muted">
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
                          <p className="text-[11px] text-muted">Answers</p>
                        </div>
                        <div>
                          <p className="num text-sm font-semibold text-ink">
                            {s.timeTaken > 0 ? fmtDuration(s.timeTaken) : "—"}
                          </p>
                          <p className="text-[11px] text-muted">
                            {s.status === "not_taken" ? "Status" : s.leaves > 0 ? `${s.leaves} leaves` : rk.label}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Desktop / Print Full Table View */}
              <div className="hidden md:block print:block">
                <TableWrap pin>
                  <thead>
                    <tr className="border-b border-line bg-sunken/60">
                      <th className={th}>Rank</th>
                      <th className={th}>Student</th>
                      <th className={th}>Marks</th>
                      <th className={th}>Score %</th>
                      <th className={th}>Result</th>
                      <th className={th}>Right / Wrong / Skip</th>
                      <th className={th}>Time</th>
                      <th className={th}>Integrity</th>
                      <th className={cx(th, "print:hidden")} aria-label="Profile" />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((s) => {
                      const st = STATUS_BADGE[s.status];
                      const rk = RISK_BADGE[s.band];
                      return (
                        <tr key={s.studentId}>
                          <td className={cx(td, "num text-sm font-semibold text-muted")}>
                            {s.rank !== null ? `#${s.rank}` : "—"}
                          </td>
                          <td className={td}>
                            <Link
                              href={`/management/students/${s.studentId}`}
                              className="flex items-center gap-2.5 hover:text-teal-700 dark:hover:text-teal-300"
                            >
                              <Avatar name={s.name} photo={s.photo} className="size-8 text-xs" />
                              <span className="min-w-0">
                                <span className="block truncate font-medium">{s.name}</span>
                                <span className="block truncate text-xs text-muted">
                                  {[s.rollNumber, s.batchNames[0]].filter(Boolean).join(" · ") || s.email}
                                </span>
                              </span>
                            </Link>
                          </td>
                          <td className={cx(td, "num text-sm font-medium")}>
                            {s.score !== null ? `${s.score} / ${s.totalMarks}` : <span className="font-normal text-muted">—</span>}
                            {s.attemptNo > 1 && <span className="block text-[11px] font-normal text-muted">Attempt #{s.attemptNo}</span>}
                          </td>
                          <td className={td}>
                            <MetricPct value={s.percentage} warnAt={65} dangerAt={50} />
                          </td>
                          <td className={td}>
                            <Badge tone={st.tone}>{st.label}</Badge>
                            {s.needsReviewCount > 0 && (
                              <span className="num block text-[11px] text-warn">{s.needsReviewCount} Qs to mark</span>
                            )}
                          </td>
                          <td className={cx(td, "num text-xs")}>
                            {s.status === "not_taken" || s.status === "in_progress" ? (
                              <span className="text-muted">—</span>
                            ) : (
                              <span>
                                <strong className="text-teal-700 dark:text-teal-400">{s.correctCount}✓</strong>{" "}
                                <span className="text-danger">{s.wrongCount}✕</span>{" "}
                                <span className="text-muted">{s.skippedCount}–</span>
                              </span>
                            )}
                          </td>
                          <td className={cx(td, "num text-xs text-muted")}>
                            {s.timeTaken > 0 ? fmtDuration(s.timeTaken) : "—"}
                            {s.submittedAt && <span className="block text-[11px]">{fmtDateTime(new Date(s.submittedAt))}</span>}
                          </td>
                          <td className={td}>
                            {s.status === "not_taken" ? (
                              <span className="text-xs text-muted">—</span>
                            ) : (
                              <div>
                                <Badge tone={rk.tone}>{rk.label}</Badge>
                                {s.leaves > 0 && <span className="num block text-[11px] text-muted">{s.leaves} tab leaves</span>}
                              </div>
                            )}
                          </td>
                          <td className={cx(td, "text-right print:hidden")}>
                            <Link
                              href={`/management/students/${s.studentId}`}
                              className="text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                            >
                              Profile →
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </TableWrap>
              </div>
            </>
          )}
        </div>
      </Section>
    </div>
  );
}
