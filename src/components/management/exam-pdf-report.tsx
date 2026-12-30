"use client";

import { Citadel } from "@/components/citadel";
import { Wordmark, cx } from "@/components/ui";
import { fmtDate, fmtDateTime, fmtDuration } from "@/lib/format";
import type { ExamStudentReportRow, getManagementExamDetail } from "@/server/management-ops";

type Detail = NonNullable<Awaited<ReturnType<typeof getManagementExamDetail>>>;

const STATUS_META: Record<
  ExamStudentReportRow["status"],
  { label: string; bg: string; fg: string; border: string }
> = {
  passed: {
    label: "Passed",
    bg: "bg-[#ecfdf5]",
    fg: "text-[#0f766e]",
    border: "border-[#99f6e4]",
  },
  failed: {
    label: "Below pass",
    bg: "bg-[#fff1f2]",
    fg: "text-[#be123c]",
    border: "border-[#fecdd3]",
  },
  pending_review: {
    label: "To mark",
    bg: "bg-[#fffbeb]",
    fg: "text-[#92500a]",
    border: "border-[#fde68a]",
  },
  in_progress: {
    label: "Writing now",
    bg: "bg-[#fefce8]",
    fg: "text-[#854d0e]",
    border: "border-[#fef08a]",
  },
  not_taken: {
    label: "Not taken",
    bg: "bg-[#f1f5f9]",
    fg: "text-[#475569]",
    border: "border-[#cbd5e1]",
  },
};

function barColor(pct: number | null) {
  if (pct === null) return { bar: "bg-[#cbd5e1]", text: "text-[#64748b]" };
  if (pct < 50) return { bar: "bg-[#be123c]", text: "text-[#be123c]" };
  if (pct < 65) return { bar: "bg-[#d97706]", text: "text-[#92500a]" };
  return { bar: "bg-[#0d9488]", text: "text-[#0f766e]" };
}

/**
 * Print-only Executive PDF Report Card for Management Exams.
 * Page 1: Dedicated cover page — top half shows the CodeCitadel landing page snapshot (Sakura canopy,
 * wordmark, "Learn to code at The Prime Step", and crisp vector voxel Citadel); bottom half presents
 * class, exam, teacher, date, participants, and headline metrics.
 * Page 2+: Paginated student-by-student report card table, score distribution, and hardest questions.
 */
export function ExamPdfReport({
  detail,
  students,
  isFiltered,
  viewerName,
  viewerRoleLabel,
}: {
  detail: Detail;
  students: ExamStudentReportRow[];
  isFiltered: boolean;
  viewerName: string;
  viewerRoleLabel: string;
}) {
  const { exam, summary, distribution, questions, generatedAt } = detail;

  const batchLabel =
    exam.examType === "open"
      ? "Open to CodeCitadel"
      : exam.batches.length > 0
        ? exam.batches.map((b) => b.name).join(", ")
        : "Classroom exam";

  const participantValue =
    summary.rosterCount !== null
      ? `${summary.submittedCount} of ${summary.rosterCount} students`
      : `${summary.submittedCount} ${summary.submittedCount === 1 ? "student" : "students"}`;

  const participantSub =
    summary.notTakenCount > 0
      ? `${summary.notTakenCount} not taken`
      : summary.inProgressCount > 0
        ? `${summary.inProgressCount} writing now`
        : `${detail.students.length} in report`;

  const phaseLabel =
    exam.phase === "open" ? "Open Now" : exam.phase === "upcoming" ? "Upcoming" : "Closed";

  const hardestQuestions = [...questions]
    .filter((q) => q.marked > 0)
    .sort((a, b) => (b.wrongPercent ?? -1) - (a.wrongPercent ?? -1) || b.wrong - a.wrong || a.n - b.n)
    .slice(0, 10);

  return (
    <div
      data-pdf-report
      className="hidden bg-white text-[#0f172a] print:block"
      style={{ page: "exam-report" }}
    >
      {/* ================================================================= */}
      {/* PAGE 1: COVER PAGE (TOP HALF LANDING SNAPSHOT · BOTTOM HALF META) */}
      {/* ================================================================= */}
      <div className="flex h-[274mm] flex-col justify-between break-after-page">
        {/* TOP HALF (~48%): CodeCitadel Landing Page Visual Snapshot */}
        <div
          className="relative flex h-[126mm] flex-col justify-between overflow-hidden rounded-[20px] border border-[#dce3f0] bg-white"
          style={{
            backgroundImage:
              "radial-gradient(ellipse 68% 62% at 78% 58%, rgba(79, 70, 229, 0.11), transparent 72%), radial-gradient(ellipse 52% 45% at 14% 18%, rgba(129, 140, 248, 0.10), transparent 70%)",
          }}
        >
          {/* Real Sakura canopy from the CodeCitadel landing page */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sakura/branch-main.webp"
            alt=""
            loading="eager"
            decoding="sync"
            className="pointer-events-none absolute -top-2 -left-3 w-[58%] max-w-none object-contain opacity-90 mix-blend-multiply"
          />

          {/* Soft decorative floating petals */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <span className="absolute top-[16%] left-[54%] size-2.5 rotate-45 rounded-full bg-[#818cf8]/45" />
            <span className="absolute top-[28%] left-[47%] h-2 w-3.5 -rotate-12 rounded-full bg-[#a5b4fc]/55" />
            <span className="absolute right-[14%] bottom-[16%] h-2 w-3 rotate-25 rounded-full bg-[#6366f1]/35" />
          </div>

          {/* Landing Snapshot Header Bar */}
          <div className="relative z-10 flex items-center justify-between px-7 pt-6">
            <div className="rounded-lg bg-white/85 px-2.5 py-1.5 backdrop-blur-xs">
              <Wordmark className="h-[18px] text-[#0f172a]" />
            </div>
            <div className="flex items-center gap-2 text-[8.5pt] font-medium">
              <span className="rounded-full border border-[#e2e8f0] bg-white/90 px-3 py-1 text-[#475569]">
                codecitadel.in
              </span>
              <span className="rounded-full bg-[#4f46e5] px-3 py-1 font-semibold text-white">
                The Prime Step
              </span>
            </div>
          </div>

          {/* Landing Snapshot Hero Body: Left Typography + Right Vector Voxel Citadel */}
          <div className="relative z-10 grid flex-1 grid-cols-[1.12fr_1fr] items-center gap-4 px-7 pb-5">
            <div className="pt-4">
              <h1 className="text-[26pt] leading-[1.06] font-bold tracking-[-0.03em] text-[#0f172a]">
                Learn to code at
                <span className="block text-[#007a7a]">The Prime Step</span>
              </h1>
              <p className="mt-3 max-w-[36ch] text-[9.5pt] leading-[1.55] text-[#475569]">
                CodeCitadel is the institute&rsquo;s classroom online: live classes, courses you can play with,
                practice in the browser, and feedback that shows you what to learn next.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-lg bg-[#4f46e5] px-3 py-1.5 text-[8.5pt] font-semibold text-white">
                  Live Classroom
                </span>
                <span className="rounded-lg border border-[#cbd5e1] bg-white px-3 py-1.5 text-[8.5pt] font-medium text-[#0f172a]">
                  Verified Exams &amp; Analytics
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end">
              <Citadel className="h-[88mm] w-auto max-w-full" />
            </div>
          </div>

          {/* Signature CodeCitadel Accent Stripe */}
          <div
            aria-hidden
            className="relative z-10 h-[3.5px] w-full bg-gradient-to-r from-[#4f46e5] via-[#818cf8] to-[#0d9488]"
          />
        </div>

        {/* BOTTOM HALF (~52%): Official Exam, Class, Participants & Date Details */}
        <div className="flex flex-1 flex-col justify-between pt-[8mm]">
          <div>
            {/* Eyebrow & Status */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-block size-2 rounded-full bg-[#4f46e5]" aria-hidden />
                <span className="text-[8.5pt] font-bold tracking-[0.14em] text-[#4338ca] uppercase">
                  Official Exam Result Report · {exam.kind === "quiz" ? "Quiz" : "Exam"}
                </span>
              </div>
              <span className="rounded-full border border-[#cbd5e1] bg-[#f8fafc] px-3 py-0.5 text-[8.5pt] font-semibold text-[#334155]">
                {phaseLabel}
              </span>
            </div>

            {/* Exam Title */}
            <h2 className="mt-2.5 text-[22pt] leading-[1.14] font-bold tracking-[-0.02em] text-[#0f172a]">
              {exam.title}
            </h2>
            {exam.description && (
              <p className="mt-1.5 line-clamp-2 text-[9.5pt] leading-relaxed text-[#475569]">
                {exam.description}
              </p>
            )}

            {/* Class, Exam, Faculty, Date & Participants Metadata Grid */}
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5">
                <p className="text-[7.5pt] font-semibold tracking-wider text-[#64748b] uppercase">Subject</p>
                <p className="mt-1 text-[10.5pt] font-semibold text-[#0f172a]">{exam.subject}</p>
                <p className="mt-0.5 text-[8pt] text-[#64748b]">
                  {exam.examType === "open" ? "Open Assessment" : "Classroom Assessment"}
                </p>
              </div>

              <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5">
                <p className="text-[7.5pt] font-semibold tracking-wider text-[#64748b] uppercase">
                  Classroom / Batch
                </p>
                <p className="mt-1 truncate text-[10.5pt] font-semibold text-[#0f172a]">{batchLabel}</p>
                <p className="mt-0.5 text-[8pt] text-[#64748b]">Faculty: {exam.teacherName}</p>
              </div>

              <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5">
                <p className="text-[7.5pt] font-semibold tracking-wider text-[#64748b] uppercase">
                  Exam Date &amp; Time
                </p>
                <p className="num mt-1 text-[10.5pt] font-semibold text-[#0f172a]">
                  {fmtDateTime(new Date(exam.startDate))}
                </p>
                <p className="num mt-0.5 text-[8pt] text-[#64748b]">
                  Duration: {exam.duration} min
                </p>
              </div>

              <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5">
                <p className="text-[7.5pt] font-semibold tracking-wider text-[#64748b] uppercase">Participants</p>
                <p className="num mt-1 text-[10.5pt] font-semibold text-[#0f172a]">{participantValue}</p>
                <p className="num mt-0.5 text-[8pt] text-[#64748b]">{participantSub}</p>
              </div>

              <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5">
                <p className="text-[7.5pt] font-semibold tracking-wider text-[#64748b] uppercase">
                  Paper Structure
                </p>
                <p className="num mt-1 text-[10.5pt] font-semibold text-[#0f172a]">
                  {exam.questionCount} Questions · {exam.totalMarks} Marks
                </p>
                <p className="num mt-0.5 text-[8pt] text-[#64748b]">
                  Passing marks: {exam.passingMarks} / {exam.totalMarks}
                </p>
              </div>

              <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5">
                <p className="text-[7.5pt] font-semibold tracking-wider text-[#64748b] uppercase">
                  Grading &amp; Integrity
                </p>
                <p className="num mt-1 text-[10.5pt] font-semibold text-[#0f172a]">
                  {summary.gradedCount} Graded
                </p>
                <p className="num mt-0.5 text-[8pt] text-[#64748b]">
                  {summary.pendingReviewCount > 0 ? `${summary.pendingReviewCount} to mark · ` : ""}
                  {summary.flaggedIntegrityCount > 0
                    ? `${summary.flaggedIntegrityCount} flagged`
                    : "No integrity flags"}
                </p>
              </div>
            </div>

            {/* 4-Box Performance Summary Strip */}
            <div className="mt-4 grid grid-cols-4 gap-3">
              <div className="rounded-xl border border-[#c7d2fe] bg-[#eef2ff]/70 px-3.5 py-3">
                <p className="text-[7.5pt] font-semibold tracking-wider text-[#4338ca] uppercase">
                  Average Score
                </p>
                <p className="num mt-1 text-[18pt] leading-none font-bold text-[#3730a3]">
                  {summary.avgScore !== null ? `${summary.avgScore}%` : "—"}
                </p>
                <p className="num mt-1.5 text-[8pt] text-[#475569]">
                  {summary.medianScore !== null ? `Median ${summary.medianScore}%` : "No graded papers"}
                </p>
              </div>

              <div className="rounded-xl border border-[#99f6e4] bg-[#f0fdfa] px-3.5 py-3">
                <p className="text-[7.5pt] font-semibold tracking-wider text-[#0f766e] uppercase">Pass Rate</p>
                <p
                  className={cx(
                    "num mt-1 text-[18pt] leading-none font-bold",
                    summary.passRate !== null && summary.passRate < 60 ? "text-[#be123c]" : "text-[#0f766e]",
                  )}
                >
                  {summary.passRate !== null ? `${summary.passRate}%` : "—"}
                </p>
                <p className="num mt-1.5 text-[8pt] text-[#475569]">
                  {summary.gradedCount > 0
                    ? `${summary.passCount} passed · ${summary.failCount} below`
                    : "Awaiting results"}
                </p>
              </div>

              <div className="rounded-xl border border-[#e2e8f0] bg-white px-3.5 py-3">
                <p className="text-[7.5pt] font-semibold tracking-wider text-[#64748b] uppercase">Score Range</p>
                <p className="num mt-1 text-[16pt] leading-none font-bold text-[#0f172a]">
                  {summary.highestScore !== null && summary.lowestScore !== null
                    ? `${summary.highestScore}% – ${summary.lowestScore}%`
                    : "—"}
                </p>
                <p className="mt-1.5 text-[8pt] text-[#64748b]">Highest – Lowest</p>
              </div>

              <div className="rounded-xl border border-[#e2e8f0] bg-white px-3.5 py-3">
                <p className="text-[7.5pt] font-semibold tracking-wider text-[#64748b] uppercase">
                  Avg Time Taken
                </p>
                <p className="num mt-1 text-[16pt] leading-none font-bold text-[#0f172a]">
                  {summary.avgTimeSeconds !== null ? fmtDuration(summary.avgTimeSeconds) : "—"}
                </p>
                <p className="num mt-1.5 text-[8pt] text-[#64748b]">of {exam.duration}m allowed</p>
              </div>
            </div>
          </div>

          {/* Cover Page Footer */}
          <div className="flex items-center justify-between border-t border-[#e2e8f0] pt-3 text-[8pt] text-[#64748b]">
            <span>
              Prepared by <strong className="font-semibold text-[#334155]">{viewerName}</strong> (
              {viewerRoleLabel}) · Exported {fmtDateTime(new Date(generatedAt))}
            </span>
            <span className="font-medium text-[#475569]">
              CodeCitadel by The Prime Step · Academic Report
            </span>
          </div>
        </div>
      </div>

      {/* ================================================================= */}
      {/* PAGE 2+: COMPLETE STUDENT EXAM REPORT CARD & ANALYTICS            */}
      {/* ================================================================= */}
      <div>
        {/* Clean Running Document Header */}
        <div className="mb-5 flex items-center justify-between border-b-2 border-[#4f46e5] pb-2.5">
          <div className="flex items-center gap-3">
            <Wordmark className="h-[14px] text-[#0f172a]" />
            <span className="text-[9pt] font-semibold text-[#4338ca]">Exam Report Card</span>
          </div>
          <p className="num text-[8.5pt] text-[#475569]">
            <strong className="font-semibold text-[#0f172a]">{exam.title}</strong> · {exam.subject} ·{" "}
            {fmtDate(new Date(exam.startDate))}
          </p>
        </div>

        {/* Section 1: Student-by-Student Results Table */}
        <div className="mb-3 flex items-baseline justify-between">
          <div>
            <h3 className="text-[13pt] font-bold tracking-tight text-[#0f172a]">
              Student Results ({students.length})
            </h3>
            <p className="text-[8.5pt] text-[#64748b]">
              {isFiltered
                ? `Filtered export showing ${students.length} of ${detail.students.length} students.`
                : `Complete student-by-student breakdown for ${batchLabel}.`}
            </p>
          </div>
          <span className="num text-[8.5pt] font-medium text-[#475569]">
            Pass mark: {exam.passingMarks} / {exam.totalMarks}
          </span>
        </div>

        {students.length === 0 ? (
          <div className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-6 text-center text-[9.5pt] text-[#64748b]">
            No student records in this report view.
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#d5dce6]">
            <table className="w-full border-collapse text-[9pt]">
              <thead className="table-header-group bg-[#f1f5f9]">
                <tr className="border-b border-[#cbd5e1]">
                  <th className="w-[48px] py-2.5 pr-2 pl-3.5 text-left text-[7.5pt] font-bold tracking-wider text-[#475569] uppercase">
                    Rank
                  </th>
                  <th className="px-3 py-2.5 text-left text-[7.5pt] font-bold tracking-wider text-[#475569] uppercase">
                    Student
                  </th>
                  <th className="w-[126px] px-3 py-2.5 text-left text-[7.5pt] font-bold tracking-wider text-[#475569] uppercase">
                    Score
                  </th>
                  <th className="w-[124px] px-3 py-2.5 text-left text-[7.5pt] font-bold tracking-wider text-[#475569] uppercase">
                    Answers &amp; Time
                  </th>
                  <th className="w-[108px] py-2.5 pr-3.5 pl-3 text-right text-[7.5pt] font-bold tracking-wider text-[#475569] uppercase">
                    Result
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0]">
                {students.map((s) => {
                  const st = STATUS_META[s.status];
                  const tone = barColor(s.percentage);
                  const subtitle = [s.rollNumber, s.batchNames[0]].filter(Boolean).join(" · ") || s.email;
                  const showFlag = s.status !== "not_taken" && (s.band !== "low" || s.leaves > 0);

                  return (
                    <tr
                      key={s.studentId}
                      className="break-inside-avoid even:bg-[#f8fafc]"
                    >
                      <td className="py-2.5 pr-2 pl-3.5 align-middle">
                        <span
                          className={cx(
                            "num inline-block min-w-[26px] rounded-md px-1.5 py-0.5 text-center text-[8.5pt] font-semibold",
                            s.rank !== null && s.rank <= 3
                              ? "bg-[#eef2ff] text-[#4338ca]"
                              : "bg-[#f1f5f9] text-[#475569]",
                          )}
                        >
                          {s.rank !== null ? `#${s.rank}` : "—"}
                        </span>
                      </td>

                      <td className="px-3 py-2.5 align-middle">
                        <p className="text-[9.5pt] leading-snug font-semibold text-[#0f172a]">{s.name}</p>
                        <p className="mt-0.5 text-[7.8pt] text-[#64748b]">{subtitle}</p>
                      </td>

                      <td className="px-3 py-2.5 align-middle">
                        {s.percentage !== null ? (
                          <div>
                            <div className="flex items-center gap-2">
                              <span className={cx("num text-[9.5pt] font-bold", tone.text)}>
                                {s.percentage}%
                              </span>
                              <span className="inline-block h-[5px] w-14 overflow-hidden rounded-full bg-[#e2e8f0]">
                                <span
                                  className={cx("block h-full rounded-full", tone.bar)}
                                  style={{ width: `${Math.min(100, Math.max(4, s.percentage))}%` }}
                                />
                              </span>
                            </div>
                            <p className="num mt-0.5 text-[7.8pt] text-[#64748b]">
                              {s.score !== null ? `${s.score} / ${s.totalMarks} marks` : "—"}
                              {s.attemptNo > 1 ? ` · #${s.attemptNo}` : ""}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[#94a3b8]">—</span>
                        )}
                      </td>

                      <td className="px-3 py-2.5 align-middle">
                        {s.status === "not_taken" || s.status === "in_progress" ? (
                          <span className="text-[#94a3b8]">—</span>
                        ) : (
                          <div>
                            <p className="num text-[8.5pt] font-medium">
                              <span className="text-[#0f766e]">{s.correctCount}✓</span>
                              <span className="mx-1 text-[#cbd5e1]">·</span>
                              <span className="text-[#be123c]">{s.wrongCount}✕</span>
                              {s.skippedCount > 0 && (
                                <>
                                  <span className="mx-1 text-[#cbd5e1]">·</span>
                                  <span className="text-[#64748b]">{s.skippedCount}–</span>
                                </>
                              )}
                            </p>
                            <p className="num mt-0.5 text-[7.8pt] text-[#64748b]">
                              {s.timeTaken > 0 ? fmtDuration(s.timeTaken) : "—"}
                            </p>
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 pr-3.5 pl-3 text-right align-middle">
                        <span
                          className={cx(
                            "inline-block rounded-full border px-2 py-0.5 text-[7.8pt] font-semibold whitespace-nowrap",
                            st.bg,
                            st.fg,
                            st.border,
                          )}
                        >
                          {st.label}
                        </span>
                        {s.needsReviewCount > 0 && (
                          <p className="num mt-0.5 text-[7.5pt] font-medium text-[#92500a]">
                            {s.needsReviewCount} Qs to mark
                          </p>
                        )}
                        {showFlag && (
                          <p
                            className={cx(
                              "num mt-0.5 text-[7.5pt] font-medium",
                              s.band === "high" ? "text-[#be123c]" : "text-[#92500a]",
                            )}
                          >
                            {s.band === "high" ? "Flagged" : "Check"}
                            {s.leaves > 0 ? ` · ${s.leaves} leaves` : ""}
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

        {/* Section 2: Score Distribution */}
        {summary.gradedCount > 0 && (
          <div className="mt-6 break-inside-avoid rounded-xl border border-[#d5dce6] bg-white p-4">
            <h3 className="text-[11pt] font-bold text-[#0f172a]">Score Distribution</h3>
            <p className="mb-3 text-[8pt] text-[#64748b]">
              Breakdown of {summary.gradedCount} graded {summary.gradedCount === 1 ? "student" : "students"} across score bands.
            </p>
            <div className="space-y-2">
              {distribution.map((b) => {
                const fill =
                  b.label.startsWith("0") || b.label.startsWith("20")
                    ? "bg-[#be123c]"
                    : b.label.startsWith("40")
                      ? "bg-[#d97706]"
                      : "bg-[#4f46e5]";
                return (
                  <div key={b.label} className="grid grid-cols-[62px_1fr_104px] items-center gap-3 text-[8.5pt]">
                    <span className="num font-semibold text-[#334155]">{b.label}%</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#f1f5f9]">
                      <div
                        className={cx("h-full rounded-full", fill)}
                        style={{ width: `${b.percent}%` }}
                      />
                    </div>
                    <span className="num text-right text-[#475569]">
                      <strong className="font-semibold text-[#0f172a]">{b.count}</strong> ({b.percent}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 3: Hardest Questions Summary */}
        {hardestQuestions.length > 0 && (
          <div className="mt-6">
            <h3 className="mb-2 text-[11pt] font-bold text-[#0f172a]">
              Questions Most Missed ({hardestQuestions.length} of {questions.length})
            </h3>
            <div className="divide-y divide-[#e2e8f0] overflow-hidden rounded-xl border border-[#d5dce6]">
              {hardestQuestions.map((q) => (
                <div
                  key={q.id}
                  className="flex break-inside-avoid items-start justify-between gap-4 px-3.5 py-2.5 text-[8.5pt]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug font-medium text-[#0f172a]">
                      <span className="num mr-2 inline-block rounded bg-[#f1f5f9] px-1.5 py-0.5 text-[7.5pt] font-bold text-[#475569]">
                        Q{q.n}
                      </span>
                      {q.text}
                    </p>
                    {q.trap && (
                      <p className="mt-1 text-[7.8pt] text-[#64748b]">
                        Most picked wrong answer:{" "}
                        <strong className="font-semibold text-[#334155]">{q.trap.id}</strong> ({q.trap.count}×) —{" "}
                        {q.trap.text}
                      </p>
                    )}
                  </div>
                  <div className="num shrink-0 text-right">
                    <span
                      className={cx(
                        "block font-bold",
                        (q.wrongPercent ?? 0) >= 50 ? "text-[#be123c]" : "text-[#0f172a]",
                      )}
                    >
                      {q.wrongPercent}% missed
                    </span>
                    <span className="text-[7.5pt] text-[#64748b]">
                      {q.wrong}/{q.marked}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Closing Sign-off Footer */}
        <div className="mt-7 flex break-inside-avoid items-center justify-between border-t border-[#cbd5e1] pt-3 text-[8pt] text-[#64748b]">
          <span>
            End of Official Report · {exam.title} · CodeCitadel (codecitadel.in)
          </span>
          <span className="font-medium text-[#334155]">Verified Institute Record · The Prime Step</span>
        </div>
      </div>
    </div>
  );
}
