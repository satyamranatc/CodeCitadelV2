"use client";

import { AethriaBody } from "@/components/aethria-mascot";
import { Citadel } from "@/components/citadel";
import { Wordmark, cx } from "@/components/ui";
import {
  classifyObservedDifficulty,
  type DifficultyThresholds,
  type IntegrityReviewStatus,
  type ObservedDifficulty,
} from "@/lib/exam-report-analytics";
import { fmtDate, fmtDateTime, fmtDuration, plural } from "@/lib/format";
import type { ExamStudentReportRow, getManagementExamDetail } from "@/server/management-ops";

type Detail = NonNullable<Awaited<ReturnType<typeof getManagementExamDetail>>>;

const STATUS_META: Record<
  ExamStudentReportRow["status"],
  { label: string; bg: string; fg: string; border: string }
> = {
  passed: { label: "Passed", bg: "bg-[#ecfdf5]", fg: "text-[#0f766e]", border: "border-[#99f6e4]" },
  failed: { label: "Did not pass", bg: "bg-[#fff1f2]", fg: "text-[#be123c]", border: "border-[#fecdd3]" },
  pending_review: { label: "To be marked", bg: "bg-[#fffbeb]", fg: "text-[#92500a]", border: "border-[#fde68a]" },
  in_progress: { label: "In progress", bg: "bg-[#fefce8]", fg: "text-[#854d0e]", border: "border-[#fef08a]" },
  not_taken: { label: "Did not take it", bg: "bg-[#f1f5f9]", fg: "text-[#475569]", border: "border-[#cbd5e1]" },
};

const INTEGRITY_TEXT: Record<IntegrityReviewStatus, { label: string; cls: string }> = {
  no_flags: { label: "Nothing noticed", cls: "text-[#64748b]" },
  monitor_notice: { label: "Small notice", cls: "text-[#92500a]" },
  review_required: { label: "Please check", cls: "text-[#be123c]" },
};

const DIFF_META: Record<ObservedDifficulty, { label: string; cls: string }> = {
  easy: { label: "Easy", cls: "border-[#99f6e4] bg-[#f0fdfa] text-[#0f766e]" },
  moderate: { label: "Medium", cls: "border-[#fde68a] bg-[#fffbeb] text-[#92500a]" },
  difficult: { label: "Hard", cls: "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]" },
  unrated: { label: "Not known yet", cls: "border-[#cbd5e1] bg-[#f8fafc] text-[#64748b]" },
};

function barColor(pct: number | null) {
  if (pct === null) return { bar: "bg-[#cbd5e1]", text: "text-[#64748b]" };
  if (pct < 50) return { bar: "bg-[#be123c]", text: "text-[#be123c]" };
  if (pct < 65) return { bar: "bg-[#d97706]", text: "text-[#92500a]" };
  return { bar: "bg-[#0d9488]", text: "text-[#0f766e]" };
}

/**
 * Enterprise Print-Only A4 PDF Report Card for CodeCitadel Management.
 * Uses natural flow pagination (zero rigid full-page heights that spill blank pages) and
 * prioritizes Executive Exam Intelligence immediately on Page 1 with CodeCitadel's warm visual identity.
 */
export function ExamPdfReport({
  detail,
  students,
  isFiltered,
  thresholds,
  viewerName,
  viewerRoleLabel,
}: {
  detail: Detail;
  students: ExamStudentReportRow[];
  isFiltered: boolean;
  thresholds: DifficultyThresholds;
  viewerName: string;
  viewerRoleLabel: string;
}) {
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
    generatedAt,
  } = detail;

  const batchLabel =
    exam.examType === "open"
      ? "Open to everyone on CodeCitadel"
      : exam.batches.length > 0
        ? exam.batches.map((b) => b.name).join(", ")
        : "No class";

  const phaseLabel =
    exam.phase === "open" ? "Open" : exam.phase === "upcoming" ? "Coming up" : "Finished";

  const passPctBar =
    summary.gradedCount > 0 ? Math.round((summary.passCount / summary.gradedCount) * 100) : 0;

  // Data-driven Aethria Teacher & Student Guide items
  const topMissed = questionsSortedByNeed
    .filter((q) => q.evaluatedCount > 0 && classifyObservedDifficulty(q.accuracyPercent, thresholds) === "difficult")
    .slice(0, 3);
  const topMissedLabels = topMissed.map((q) => `Q${q.n} (${q.accuracyPercent}% right)`).join(", ");
  const topScorers = detail.students
    .filter((s) => s.rank !== null && s.rank <= 3 && s.percentage !== null)
    .slice(0, 3);
  const avgMins = summary.avgTimeSeconds !== null ? Math.round(summary.avgTimeSeconds / 60) : null;
  const paceRatio = avgMins !== null && exam.duration > 0 ? avgMins / exam.duration : null;
  const minsPerQ =
    exam.questionCount > 0 ? Math.max(1, Math.round((exam.duration / exam.questionCount) * 10) / 10) : null;

  const teacherGuide: { title: string; body: string }[] = [
    topMissed.length > 0
      ? { title: "Teach the hardest questions again", body: `Begin the next ${exam.subject} class with ${topMissedLabels}, and show why the other answers are wrong.` }
      : { title: "The class is ready for more", body: `At least ${thresholds.moderateMinAccuracy}% got every question right. Give them a harder problem in the next class.` },
    supportCases.length > 0
      ? { title: `Help ${plural(supportCases.length, "student")}`, body: `Go through what they missed with ${supportCases.slice(0, 3).map((c) => c.name).join(", ")}${supportCases.length > 3 ? ` and ${supportCases.length - 3} more` : ""}, then give them a little practice on it.` }
      : { title: "Tell the class they did well", body: "Nobody needs extra help after this exam. A kind word in the classroom goes a long way." },
    summary.pendingReviewCount > 0 || summary.notTakenCount > 0
      ? { title: "Finish what is still open", body: [summary.pendingReviewCount > 0 && `Mark ${plural(summary.pendingReviewCount, "paper")}, so the average is final.`, summary.notTakenCount > 0 && `Ask ${plural(summary.notTakenCount, "student")} why they did not take the exam.`].filter(Boolean).join(" ") }
      : { title: "Send your feedback", body: "Every paper is marked. Send the students a message from this report." },
    ...(avgMins !== null && paceRatio !== null
      ? [paceRatio > 0.85
        ? { title: "Give a little more time", body: `Students needed ${avgMins} of ${exam.duration} minutes. Next time ask fewer questions or allow more time.` }
        : { title: "The time was enough", body: `Students needed ${avgMins} of ${exam.duration} minutes, so this length works for a paper like this.` }]
      : []),
    ...(topScorers.length > 0
      ? [{ title: "Praise the best papers", body: `${topScorers.map((s) => `${s.name} (${s.percentage}%)`).join(", ")}. Ask them to explain one answer to the class.` }]
      : []),
  ];

  const studentGuide: { title: string; body: string }[] = [
    { title: "Begin with what you missed", body: topMissed.length > 0 ? `Open your report card and look at ${topMissed.map((q) => `question ${q.n}`).join(", ")} again. Find out why the other answer is right.` : "Open your report card and look at the questions you got wrong or left empty, while the exam is fresh." },
    { title: `Practise ${exam.subject}`, body: "Read the chapter again in Notes, then solve two or three problems before the next test." },
    { title: "Go through the paper twice", body: minsPerQ !== null ? `You have about ${minsPerQ} minutes for each question. Answer the ones you know first, then come back to the hard ones.` : "Answer the ones you know first, then come back to the hard ones." },
    { title: "Ask early", body: `Message ${exam.teacherName}, or ask Aethria for an example, as soon as something is not clear.` },
    { title: "Set your next goal", body: `${exam.passingMarks} of ${exam.totalMarks} marks was enough to pass. Try to get a little more than this time in the next ${exam.subject} exam.` },
  ];

  return (
    <div
      data-pdf-report
      className="hidden bg-white text-[#0f172a] print:block"
      style={{ page: "exam-report" }}
    >
      {/* ================================================================= */}
      {/* PAGE 1: COMPACT CODECITADEL MASTHEAD + EXECUTIVE OVERVIEW         */}
      {/* ================================================================= */}
      <div>
        {/* Refined Compact Brand Masthead (~36mm, cute CodeCitadel identity without pushing analytics off Page 1) */}
        <div
          className="relative overflow-hidden rounded-2xl border border-[#dce3f0] bg-white px-5 py-4"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 60% 80% at 90% 50%, rgba(79,70,229,0.10), transparent 72%), radial-gradient(ellipse 45% 70% at 8% 15%, rgba(129,140,248,0.09), transparent 70%)",
          }}
        >
          {/* Subtle Sakura upper-left accent */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sakura/branch-main.webp"
            alt=""
            loading="eager"
            decoding="sync"
            className="pointer-events-none absolute -top-2 -left-2 w-[32%] max-w-none object-contain opacity-65 mix-blend-multiply"
          />

          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5">
                <span className="rounded-md bg-white/90 px-2 py-1">
                  <Wordmark className="h-[15px] text-[#0f172a]" />
                </span>
                <span className="rounded-full bg-[#4f46e5] px-2.5 py-0.5 text-[7pt] font-bold tracking-wider text-white uppercase">
                  Exam report card
                </span>
                <span className="rounded-full border border-[#cbd5e1] bg-white px-2.5 py-0.5 text-[7pt] font-semibold text-[#334155]">
                  {phaseLabel}
                </span>
              </div>

              <h1 className="mt-2.5 text-[18pt] leading-[1.15] font-bold tracking-[-0.02em] text-[#0f172a]">
                {exam.title}
              </h1>
              <p className="mt-1 text-[8.5pt] text-[#475569]">
                <strong className="font-semibold text-[#007a7a]">{exam.subject}</strong> · {batchLabel} · by{" "}
                <strong className="font-semibold text-[#0f172a]">{exam.teacherName}</strong> ·{" "}
                <span className="num">{fmtDateTime(new Date(exam.startDate))}</span>
              </p>
            </div>

            {/* Compact crisp vector Citadel emblem */}
            <div className="flex shrink-0 items-center gap-2">
              <Citadel className="h-[26mm] w-auto" />
            </div>
          </div>

          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#4f46e5] via-[#818cf8] to-[#0d9488]"
          />
        </div>

        {/* Population Clarity & Exam Metadata Strip */}
        <div className="mt-3.5 grid grid-cols-6 gap-2 text-[8pt]">
          <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-2">
            <p className="text-[6.8pt] font-semibold tracking-wider text-[#64748b] uppercase">Students</p>
            <p className="num mt-0.5 text-[10.5pt] font-bold text-[#0f172a]">
              {summary.registeredCount !== null ? summary.registeredCount : "Open"}
            </p>
          </div>
          <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-2">
            <p className="text-[6.8pt] font-semibold tracking-wider text-[#64748b] uppercase">Started</p>
            <p className="num mt-0.5 text-[10.5pt] font-bold text-[#0f172a]">{summary.participantCount}</p>
          </div>
          <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-2">
            <p className="text-[6.8pt] font-semibold tracking-wider text-[#64748b] uppercase">Handed in</p>
            <p className="num mt-0.5 text-[10.5pt] font-bold text-[#0f172a]">{summary.submittedCount}</p>
          </div>
          <div className="rounded-lg border border-[#99f6e4] bg-[#f0fdfa] px-2.5 py-2">
            <p className="text-[6.8pt] font-semibold tracking-wider text-[#0f766e] uppercase">Marked</p>
            <p className="num mt-0.5 text-[10.5pt] font-bold text-[#0f766e]">{summary.gradedCount}</p>
          </div>
          <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-2">
            <p className="text-[6.8pt] font-semibold tracking-wider text-[#64748b] uppercase">To be marked</p>
            <p className="num mt-0.5 text-[10.5pt] font-bold text-[#92500a]">{summary.pendingReviewCount}</p>
          </div>
          <div className="rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-2.5 py-2">
            <p className="text-[6.8pt] font-semibold tracking-wider text-[#64748b] uppercase">Marks / to pass</p>
            <p className="num mt-0.5 text-[9.5pt] font-bold text-[#0f172a]">
              {exam.totalMarks} / {exam.passingMarks}
            </p>
          </div>
        </div>

        {/* 6 Enterprise Executive KPI Cards (2x3) */}
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[#c7d2fe] bg-[#eef2ff]/65 px-3.5 py-2.5">
            <p className="text-[7pt] font-semibold tracking-wider text-[#4338ca] uppercase">Average</p>
            <p className="num mt-0.5 text-[16pt] leading-tight font-bold text-[#3730a3]">
              {summary.avgScore !== null ? `${summary.avgScore}%` : "—"}
            </p>
            <p className="num mt-0.5 text-[7.5pt] text-[#475569]">
              {summary.medianScore !== null
                ? `Half got ${summary.medianScore}% or more`
                : "No paper marked yet"}
            </p>
          </div>

          <div className="rounded-xl border border-[#99f6e4] bg-[#f0fdfa] px-3.5 py-2.5">
            <p className="text-[7pt] font-semibold tracking-wider text-[#0f766e] uppercase">Passed</p>
            <p
              className={cx(
                "num mt-0.5 text-[16pt] leading-tight font-bold",
                summary.passRate !== null && summary.passRate < 60 ? "text-[#be123c]" : "text-[#0f766e]",
              )}
            >
              {summary.passRate !== null ? `${summary.passRate}%` : "—"}
            </p>
            <p className="num mt-0.5 text-[7.5pt] text-[#475569]">
              {summary.gradedCount > 0 ? `${summary.passCount} passed, ${summary.failCount} did not` : "No paper marked yet"}
            </p>
          </div>

          <div className="rounded-xl border border-[#e2e8f0] bg-white px-3.5 py-2.5">
            <p className="text-[7pt] font-semibold tracking-wider text-[#64748b] uppercase">Best and lowest</p>
            <p className="num mt-0.5 text-[15pt] leading-tight font-bold text-[#0f172a]">
              {summary.highestScore !== null && summary.lowestScore !== null
                ? `${summary.highestScore}% and ${summary.lowestScore}%`
                : "—"}
            </p>
            <p className="mt-0.5 text-[7.5pt] text-[#64748b]">Of the marked papers</p>
          </div>

          <div className="rounded-xl border border-[#e2e8f0] bg-white px-3.5 py-2.5">
            <p className="text-[7pt] font-semibold tracking-wider text-[#64748b] uppercase">Time taken</p>
            <p className="num mt-0.5 text-[14pt] leading-tight font-bold text-[#0f172a]">
              {summary.avgTimeSeconds !== null ? fmtDuration(summary.avgTimeSeconds) : "—"}
            </p>
            <p className="num mt-0.5 text-[7.5pt] text-[#64748b]">
              On average, of {exam.duration} min
            </p>
          </div>

          <div className="rounded-xl border border-[#e2e8f0] bg-white px-3.5 py-2.5">
            <p className="text-[7pt] font-semibold tracking-wider text-[#64748b] uppercase">Need help</p>
            <p className="num mt-0.5 text-[14pt] leading-tight font-bold text-[#0f172a]">{supportCases.length}</p>
            <p className="mt-0.5 text-[7.5pt] text-[#64748b]">Listed on a later page</p>
          </div>

          <div className="rounded-xl border border-[#e2e8f0] bg-white px-3.5 py-2.5">
            <p className="text-[7pt] font-semibold tracking-wider text-[#64748b] uppercase">What the exam page noticed</p>
            <p
              className={cx(
                "num mt-0.5 text-[14pt] leading-tight font-bold",
                integrity.reviewRequiredCount > 0 ? "text-[#be123c]" : "text-[#0f766e]",
              )}
            >
              {integrity.reviewRequiredCount > 0 ? `${integrity.reviewRequiredCount} to check` : "Nothing"}
            </p>
            <p className="num mt-0.5 text-[7.5pt] text-[#64748b]">
              {integrity.totalEvents > 0 ? `${plural(integrity.totalEvents, "notice")} in all papers` : "In all papers"}
            </p>
          </div>
        </div>

        {/* Page 1 Analytics: Score Distribution + Completion Time Distribution Side-by-Side */}
        <div className="mt-3.5 grid grid-cols-2 gap-3">
          <div className="break-inside-avoid rounded-xl border border-[#d5dce6] bg-white p-3.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[10pt] font-bold text-[#0f172a]">How the marks are spread</h2>
              <span className="num text-[7.5pt] text-[#64748b]">{plural(summary.gradedCount, "paper")} marked</span>
            </div>
            {summary.gradedCount > 0 && (
              <div className="mt-2 mb-2.5">
                <div className="mb-1 flex justify-between text-[7.5pt]">
                  <span className="font-semibold text-[#0f766e]">Passed {summary.passCount} ({passPctBar}%)</span>
                  <span className="font-semibold text-[#be123c]">Below {summary.failCount} ({100 - passPctBar}%)</span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-[#fecdd3]">
                  <div className="h-full bg-[#0d9488]" style={{ width: `${passPctBar}%` }} />
                </div>
              </div>
            )}
            <div className="space-y-1.5">
              {distribution.map((b) => {
                const fill =
                  b.label.startsWith("0") || b.label.startsWith("20")
                    ? "bg-[#be123c]"
                    : b.label.startsWith("40")
                      ? "bg-[#d97706]"
                      : "bg-[#4f46e5]";
                return (
                  <div key={b.label} className="grid grid-cols-[54px_1fr_64px] items-center gap-2 text-[8pt]">
                    <span className="num font-semibold text-[#334155]">{b.label}%</span>
                    <div className="h-2 overflow-hidden rounded-full bg-[#f1f5f9]">
                      <div className={cx("h-full rounded-full", fill)} style={{ width: `${b.percent}%` }} />
                    </div>
                    <span className="num text-right text-[#475569]">
                      <strong className="text-[#0f172a]">{b.count}</strong> ({b.percent}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="break-inside-avoid rounded-xl border border-[#d5dce6] bg-white p-3.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[10pt] font-bold text-[#0f172a]">How long they took</h2>
              <span className="num text-[7.5pt] text-[#64748b]">{exam.duration} minutes allowed</span>
            </div>
            <p className="mt-1 mb-2.5 text-[7.5pt] text-[#64748b]">
              {plural(summary.submittedCount, "paper")} handed in.
            </p>
            <div className="space-y-2">
              {timeDistribution.map((b) => (
                <div key={b.label} className="space-y-0.5 text-[8pt]">
                  <div className="flex justify-between">
                    <span className="font-medium text-[#334155]">
                      {b.label} <span className="num text-[#64748b]">({b.rangeText})</span>
                    </span>
                    <span className="num text-[#475569]">
                      <strong className="text-[#0f172a]">{b.count}</strong> ({b.percent}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#f1f5f9]">
                    <div className="h-full rounded-full bg-[#6366f1]" style={{ width: `${b.percent}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Report Provenance Strip */}
        <p className="mt-3 text-right text-[7.5pt] text-[#64748b]">
          Prepared by <strong className="text-[#334155]">{viewerName}</strong> ({viewerRoleLabel}) ·{" "}
          {fmtDateTime(new Date(generatedAt))}
        </p>
      </div>

      {/* ================================================================= */}
      {/* PAGE 2+: STUDENT REPORT CARD TABLE                                */}
      {/* ================================================================= */}
      <div className="break-before-page">
        <div className="mb-3 flex items-center justify-between border-b-2 border-[#4f46e5] pb-2">
          <div className="flex items-center gap-2.5">
            <Wordmark className="h-[13px] text-[#0f172a]" />
            <span className="text-[8.5pt] font-semibold text-[#4338ca]">Marks of each student</span>
          </div>
          <span className="num text-[8pt] text-[#475569]">
            {exam.title} · {exam.subject} · {fmtDate(new Date(exam.startDate))}
          </span>
        </div>

        {/* Answer & Integrity Legend */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-[7.5pt] text-[#475569]">
          <div className="flex items-center gap-3">
            <strong className="text-[#0f172a]">Answers:</strong>
            <span><strong className="text-[#0f766e]">✓</strong> Right</span>
            <span><strong className="text-[#be123c]">✕</strong> Wrong</span>
            <span><strong className="text-[#0f172a]">–</strong> Left empty</span>
            {isFiltered && (
              <span className="font-semibold text-[#4338ca]">
                Only {students.length} of {detail.students.length} students
              </span>
            )}
          </div>
          <span>What the exam page noticed is a hint, not proof of cheating.</span>
        </div>

        {students.length === 0 ? (
          <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-5 text-center text-[9pt] text-[#64748b]">
            No students to show.
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#d5dce6]">
            <table className="w-full border-collapse text-[8.5pt]">
              <thead className="bg-[#f1f5f9]">
                <tr className="border-b border-[#cbd5e1]">
                  <th className="w-[42px] py-2 pr-1.5 pl-3 text-left text-[7pt] font-bold tracking-wider text-[#475569] uppercase">
                    Rank
                  </th>
                  <th className="px-2.5 py-2 text-left text-[7pt] font-bold tracking-wider text-[#475569] uppercase">
                    Student
                  </th>
                  <th className="w-[116px] px-2.5 py-2 text-left text-[7pt] font-bold tracking-wider text-[#475569] uppercase">
                    Score
                  </th>
                  <th className="w-[116px] px-2.5 py-2 text-left text-[7pt] font-bold tracking-wider text-[#475569] uppercase">
                    ✓ / ✕ / – &amp; Time
                  </th>
                  <th className="w-[112px] py-2 pr-3 pl-2.5 text-right text-[7pt] font-bold tracking-wider text-[#475569] uppercase">
                    Result
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0]">
                {students.map((s) => {
                  const st = STATUS_META[s.status];
                  const integ = INTEGRITY_TEXT[s.integrityStatus];
                  const tone = barColor(s.percentage);
                  const subtitle = [s.rollNumber, s.batchNames[0]].filter(Boolean).join(" · ") || s.email;

                  return (
                    <tr key={s.studentId} className="even:bg-[#f8fafc]">
                      <td className="py-2 pr-1.5 pl-3 align-middle">
                        <span
                          className={cx(
                            "num inline-block min-w-[24px] rounded px-1 py-0.5 text-center text-[8pt] font-semibold",
                            s.rank !== null && s.rank <= 3
                              ? "bg-[#eef2ff] text-[#4338ca]"
                              : "bg-[#f1f5f9] text-[#475569]",
                          )}
                        >
                          {s.rank !== null ? `#${s.rank}` : "—"}
                        </span>
                      </td>

                      <td className="px-2.5 py-2 align-middle">
                        <p className="text-[9pt] leading-snug font-semibold text-[#0f172a]">{s.name}</p>
                        <p className="text-[7.3pt] text-[#64748b]">{subtitle}</p>
                      </td>

                      <td className="px-2.5 py-2 align-middle">
                        {s.percentage !== null ? (
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className={cx("num text-[9pt] font-bold", tone.text)}>{s.percentage}%</span>
                              <span className="inline-block h-[4.5px] w-12 overflow-hidden rounded-full bg-[#e2e8f0]">
                                <span
                                  className={cx("block h-full rounded-full", tone.bar)}
                                  style={{ width: `${Math.min(100, Math.max(4, s.percentage))}%` }}
                                />
                              </span>
                            </div>
                            <p className="num text-[7.3pt] text-[#64748b]">
                              {s.score !== null ? `${s.score}/${s.totalMarks}` : "—"}
                              {s.attemptNo > 1 ? ` · #${s.attemptNo}` : ""}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[#94a3b8]">—</span>
                        )}
                      </td>

                      <td className="px-2.5 py-2 align-middle">
                        {s.status === "not_taken" || s.status === "in_progress" ? (
                          <span className="text-[#94a3b8]">—</span>
                        ) : (
                          <div>
                            <p className="num text-[8pt] font-medium">
                              <span className="text-[#0f766e]">{s.correctCount}✓</span>
                              <span className="mx-1 text-[#cbd5e1]">·</span>
                              <span className="text-[#be123c]">{s.wrongCount}✕</span>
                              <span className="mx-1 text-[#cbd5e1]">·</span>
                              <span className="text-[#64748b]">{s.skippedCount}–</span>
                            </p>
                            <p className="num text-[7.3pt] text-[#64748b]">
                              {s.timeTaken > 0 ? fmtDuration(s.timeTaken) : "—"}
                            </p>
                          </div>
                        )}
                      </td>

                      <td className="py-2 pr-3 pl-2.5 text-right align-middle">
                        <span
                          className={cx(
                            "inline-block rounded-full border px-2 py-0.5 text-[7.3pt] font-semibold whitespace-nowrap",
                            st.bg,
                            st.fg,
                            st.border,
                          )}
                        >
                          {st.label}
                        </span>
                        {s.status !== "not_taken" && (
                          <p className={cx("mt-0.5 text-[7pt] font-medium", integ.cls)}>
                            {integ.label}
                            {s.eventCount > 0 ? ` (${s.eventCount})` : ""}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ================================================================= */}
        {/* TOPIC-WISE & METADATA ACADEMIC INTELLIGENCE                       */}
        {/* ================================================================= */}
        <div className="mt-5">
          <h2 className="mb-2 text-[11pt] font-bold text-[#0f172a]">{topicIntelligence.metadataAvailable ? "By topic" : "By difficulty"}</h2>

          {topicIntelligence.metadataAvailable ? (
            <div className="grid grid-cols-3 gap-2.5">
              {topicIntelligence.topics.map((t) => {
                const obs = classifyObservedDifficulty(t.avgAccuracy, thresholds);
                const d = DIFF_META[obs];
                return (
                  <div key={t.key} className="break-inside-avoid rounded-xl border border-[#d5dce6] bg-white p-3">
                    <div className="flex items-start justify-between gap-1.5">
                      <p className="text-[8.5pt] font-bold text-[#0f172a]">{t.label}</p>
                      <span className={cx("rounded-full border px-1.5 py-0.5 text-[6.8pt] font-semibold", d.cls)}>
                        {d.label}
                      </span>
                    </div>
                    <p className="num mt-1 text-[7.5pt] text-[#64748b]">
                      {plural(t.questionCount, "question")}, {t.totalMarks} marks. {plural(t.strugglingCount, "student")} under half.
                    </p>
                    <p className="num mt-1.5 text-[11pt] font-bold text-[#0f172a]">
                      {t.avgAccuracy !== null ? `${t.avgAccuracy}% right` : "—"}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
              <div className="grid grid-cols-3 gap-2.5">
                {topicIntelligence.byDifficulty.map((grp) => {
                  const obs = classifyObservedDifficulty(grp.avgAccuracy, thresholds);
                  const d = DIFF_META[obs];
                  return (
                    <div key={grp.key} className="break-inside-avoid rounded-xl border border-[#d5dce6] bg-white p-3">
                      <div className="flex items-start justify-between gap-1.5">
                        <p className="text-[8.5pt] font-bold text-[#0f172a]">{grp.label}</p>
                        <span className={cx("rounded-full border px-1.5 py-0.5 text-[6.8pt] font-semibold", d.cls)}>
                          Was {d.label.toLowerCase()}
                        </span>
                      </div>
                      <p className="num mt-1 text-[7.5pt] text-[#64748b]">
                        {plural(grp.questionCount, "question")}, {grp.totalMarks} marks. {plural(grp.strugglingCount, "student")} under half.
                      </p>
                      <p className="num mt-1 text-[11pt] font-bold text-[#0f172a]">
                        {grp.avgAccuracy !== null ? `${grp.avgAccuracy}% right` : "—"}
                      </p>
                    </div>
                  );
                })}
              </div>
          )}
        </div>

        {/* ================================================================= */}
        {/* QUESTION-LEVEL ANALYSIS                                           */}
        {/* ================================================================= */}
        {questionsSortedByNeed.length > 0 && (
          <div className="mt-5">
            <div className="mb-1.5 flex items-baseline justify-between">
              <h2 className="text-[11pt] font-bold text-[#0f172a]">
                Every question, hardest first
              </h2>
            </div>

            <div className="divide-y divide-[#e2e8f0] overflow-hidden rounded-xl border border-[#d5dce6]">
              {questionsSortedByNeed.map((q) => {
                const obs = classifyObservedDifficulty(q.accuracyPercent, thresholds);
                const d = DIFF_META[obs];
                return (
                  <div key={q.id} className="break-inside-avoid px-3.5 py-2.5 text-[8.2pt]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="num rounded bg-[#f1f5f9] px-1.5 py-0.5 text-[7.2pt] font-bold text-[#334155]">
                            Q{q.n}
                          </span>
                          <span className={cx("rounded-full border px-1.5 py-0.5 text-[6.8pt] font-semibold", d.cls)}>
                            {d.label}
                          </span>
                          <span className="text-[7.2pt] text-[#64748b]">
                            {plural(q.marks, "mark")}{q.topic ? `, ${q.topic}` : ""}
                          </span>
                        </div>
                        <p className="mt-1 leading-snug font-medium text-[#0f172a]">{q.text}</p>
                        <p className="num mt-1 text-[7.4pt] text-[#475569]">
                          <strong className="text-[#0f766e]">{q.correctCount}✓</strong> ·{" "}
                          <strong className="text-[#be123c]">{q.incorrectCount}✕</strong> ·{" "}
                          <span>{q.unansweredCount}–</span>
                          {q.mostWrongOption && (
                            <>
                              {" "}· Most chosen wrong answer: <strong className="text-[#0f172a]">{q.mostWrongOption.id}</strong> ({plural(q.mostWrongOption.count, "student")}, {q.mostWrongOption.percent}%)
                            </>
                          )}
                        </p>
                      </div>
                      <div className="num shrink-0 text-right">
                        <span
                          className={cx(
                            "block text-[9pt] font-bold",
                            obs === "difficult" ? "text-[#be123c]" : obs === "easy" ? "text-[#0f766e]" : "text-[#0f172a]",
                          )}
                        >
                          {q.accuracyPercent !== null ? `${q.accuracyPercent}% right` : "—"}
                        </span>
                        <span className="text-[7pt] text-[#64748b]">of {plural(q.evaluatedCount, "paper")}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* FACULTY INSIGHTS, STUDENT SUPPORT & SEPARATE INTEGRITY ANALYTICS  */}
        {/* ================================================================= */}
        {insights.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-[11pt] font-bold text-[#0f172a]">What could help next</h2>
              <span className="text-[7.5pt] font-medium text-[#4338ca]">Worked out from the marks</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {insights.map((ins) => (
                <div key={ins.id} className="break-inside-avoid rounded-xl border border-[#d5dce6] bg-white p-3 text-[8pt]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#eef2ff] px-1.5 py-0.5 text-[6.8pt] font-bold text-[#4338ca] uppercase">
                      {ins.category}
                    </span>
                    <span className="num text-[7.2pt] text-[#64748b]">{ins.supportingMetric}</span>
                  </div>
                  <p className="mt-1.5 text-[8.8pt] font-bold text-[#0f172a]">{ins.observation}</p>
                  <p className="mt-0.5 text-[#475569]">{ins.explanation}</p>
                  <p className="mt-1.5 rounded-lg bg-[#f8fafc] px-2 py-1 text-[7.6pt] text-[#0f172a]">
                    <strong className="text-[#4338ca]">Try this:</strong> {ins.suggestedAction}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {supportCases.length > 0 && (
          <div className="mt-5">
            <h2 className="mb-2 text-[11pt] font-bold text-[#0f172a]">
              Students who need help ({supportCases.length})
            </h2>
            <div className="divide-y divide-[#e2e8f0] overflow-hidden rounded-xl border border-[#d5dce6]">
              {supportCases.map((c) => (
                <div key={c.studentId} className="flex break-inside-avoid items-start justify-between gap-3 px-3.5 py-2 text-[8pt]">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[#0f172a]">
                      {c.name}{" "}
                      <span className="num font-normal text-[#64748b]">
                        {c.rollNumber ? `(${c.rollNumber}) · ` : "· "}
                        {c.percentage !== null ? `${c.percentage}% (${c.score}/${c.totalMarks})` : "—"}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[7.5pt] text-[#475569]">{c.criteria.join(", ")}</p>
                  </div>
                  <span
                    className={cx(
                      "shrink-0 rounded-full border px-2 py-0.5 text-[7.2pt] font-semibold",
                      c.priority === "high"
                        ? "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]"
                        : "border-[#fde68a] bg-[#fffbeb] text-[#92500a]",
                    )}
                  >
                    {c.recommendedAction}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Separate Integrity & Attempt Telemetry */}
        <div className="mt-5 break-inside-avoid rounded-xl border border-[#d5dce6] bg-[#f8fafc] p-3.5 text-[8pt]">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[10pt] font-bold text-[#0f172a]">What the exam page noticed</h2>
            <span className="text-[7.5pt] font-medium text-[#475569]">
              {integrity.noFlagsCount} with nothing noticed, {integrity.monitorNoticeCount} with a small notice, {integrity.reviewRequiredCount} to check
            </span>
          </div>
          <p className="mt-1 text-[7.4pt] text-[#64748b]">
            This never changes the marks. A notice can have a harmless reason, so talk to the student before deciding anything.
          </p>
          {integrity.records.length > 0 && (
            <div className="mt-2 divide-y divide-[#e2e8f0] rounded-lg border border-[#e2e8f0] bg-white">
              {integrity.records.slice(0, 10).map((rec) => (
                <div key={rec.attemptId} className="flex items-center justify-between gap-3 px-2.5 py-1.5 text-[7.5pt]">
                  <span className="font-semibold text-[#0f172a]">
                    {rec.name}{" "}
                    <span className="font-normal text-[#64748b]">
                      {rec.eventTypeCounts.map((e) => `${e.label} (${e.count})`).join(", ")}
                    </span>
                  </span>
                  <span className={cx("shrink-0 font-semibold", INTEGRITY_TEXT[rec.reviewStatus].cls)}>
                    {INTEGRITY_TEXT[rec.reviewStatus].label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ================================================================= */}
        {/* CUTE AETHRIA AI GUIDE — VERTICALLY SPLIT TEACHER / STUDENT CARD   */}
        {/* Natural height (NO fixed h-[274mm]) so ZERO blank trailing page!  */}
        {/* ================================================================= */}
        <div className="mt-6 break-inside-avoid">
          {/* Aethria Mascot Cute Intro Strip */}
          <div
            className="flex items-center gap-3.5 rounded-t-2xl border border-b-0 border-[#c7d2fe] px-4 py-3"
            style={{
              backgroundImage: "linear-gradient(95deg, #eef2ff 0%, #f5f3ff 52%, #f0fdfa 100%)",
            }}
          >
            <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-[#c7d2fe] bg-white p-1">
              <AethriaBody mood="star" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="rounded-full bg-[#4f46e5] px-2 py-0.5 text-[6.8pt] font-bold tracking-wider text-white uppercase">
                Aethria
              </span>
              <h2 className="mt-0.5 text-[11pt] font-bold text-[#0f172a]">
                What to do next
              </h2>
            </div>
          </div>

          {/* Vertical 2-Half Split */}
          <div className="grid grid-cols-2 overflow-hidden rounded-b-2xl border border-[#c7d2fe] bg-white">
            {/* LEFT HALF: TEACHER GUIDE */}
            <div
              className="border-r border-dashed border-[#cbd5e1] p-4"
              style={{ backgroundImage: "linear-gradient(180deg, #f8faff 0%, #ffffff 42%)" }}
            >
              <div className="flex items-center gap-2.5 border-b border-[#e2e8f0] pb-2">
                <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-[#c7d2fe] bg-[#eef2ff] p-0.5">
                  <AethriaBody mood="think" />
                </div>
                <div className="min-w-0">
                  <span className="text-[6.8pt] font-bold tracking-wider text-[#4338ca] uppercase">
                    For the teacher
                  </span>
                  <p className="truncate text-[9.5pt] font-bold text-[#0f172a]">{exam.teacherName}</p>
                </div>
              </div>
              <ol className="mt-2.5 space-y-2">
                {teacherGuide.map((tip, i) => (
                  <li key={tip.title} className="flex items-start gap-2">
                    <span className="num mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[#4f46e5] text-[7pt] font-bold text-white">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[8.2pt] leading-snug font-semibold text-[#0f172a]">{tip.title}</p>
                      <p className="text-[7.4pt] leading-[1.38] text-[#475569]">{tip.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* RIGHT HALF: STUDENT GUIDE */}
            <div
              className="p-4"
              style={{ backgroundImage: "linear-gradient(180deg, #f2fdfa 0%, #ffffff 42%)" }}
            >
              <div className="flex items-center gap-2.5 border-b border-[#e2e8f0] pb-2">
                <div className="grid size-8 shrink-0 place-items-center rounded-lg border border-[#99f6e4] bg-[#f0fdfa] p-0.5">
                  <AethriaBody mood="wink" />
                </div>
                <div className="min-w-0">
                  <span className="text-[6.8pt] font-bold tracking-wider text-[#0f766e] uppercase">
                    For the students
                  </span>
                  <p className="truncate text-[9.5pt] font-bold text-[#0f172a]">{exam.subject}</p>
                </div>
              </div>
              <ol className="mt-2.5 space-y-2">
                {studentGuide.map((tip, i) => (
                  <li key={tip.title} className="flex items-start gap-2">
                    <span className="num mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-[#0d9488] text-[7pt] font-bold text-white">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[8.2pt] leading-snug font-semibold text-[#0f172a]">{tip.title}</p>
                      <p className="text-[7.4pt] leading-[1.38] text-[#475569]">{tip.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#e2e8f0] pt-2 text-[7.5pt] text-[#64748b]">
            <span>{exam.title} · codecitadel.in</span>
            <span className="font-medium text-[#334155]">The Prime Step</span>
          </div>
        </div>
      </div>
    </div>
  );
}
