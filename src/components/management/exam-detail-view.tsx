"use client";
import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, Printer } from "@/components/icons";
import { Path } from "@/components/institute";
import Link from "@/components/link";
import { LOW_MARKS, More, nameLink, Percent, Stats } from "@/components/management/charts";
import { ExamFeedbackButton } from "@/components/management/exam-feedback-modal";
import { ExamPdfReport } from "@/components/management/exam-pdf-report";
import { ManagerWelcomeOverlay, ShareReportButton } from "@/components/management/exam-share-welcome";
import { Choose, Find, Found, Kinds, useFirst } from "@/components/management/filters";
import { Avatar, Badge, Button, cx, Empty, List, Meter, Panel, Row, Section, TableWrap, td, th, type Tone } from "@/components/ui";
import { classifyObservedDifficulty, type DifficultyThresholds, type ExamGroupAnalytics, type IntegrityReviewStatus, type ObservedDifficulty } from "@/lib/exam-report-analytics";
import { fmtDateTime, fmtDuration, plural } from "@/lib/format";
import { buildCsv } from "@/lib/management-analytics";
import type { ExamStudentReportRow, getManagementExamDetail } from "@/server/management-ops";

type Detail = NonNullable<Awaited<ReturnType<typeof getManagementExamDetail>>>;
type Question = Detail["questionsSortedByNeed"][number];
type FilterStatus = "all" | "passed" | "failed" | "pending_review" | "not_taken" | "review_required";
type Tint = "brand" | "danger";

const STATUS_BADGE: Record<ExamStudentReportRow["status"], { label: string; tone: Tone }> = { passed: { label: "Passed", tone: "brand" }, failed: { label: "Did not pass", tone: "danger" }, pending_review: { label: "To mark", tone: "warn" }, in_progress: { label: "Writing now", tone: "gold" }, not_taken: { label: "Did not take it", tone: "neutral" } };
const INTEGRITY_LABEL: Record<IntegrityReviewStatus, { label: string; tone: Tone }> = { no_flags: { label: "Nothing noticed", tone: "neutral" }, monitor_notice: { label: "Small things noticed", tone: "warn" }, review_required: { label: "Please check", tone: "danger" } };
const HARD: Record<ObservedDifficulty, { label: string; badge: Tone; meter: Tint }> = { easy: { label: "Easy for them", badge: "brand", meter: "brand" }, moderate: { label: "Medium", badge: "neutral", meter: "brand" }, difficult: { label: "Hard for them", badge: "danger", meter: "danger" }, unrated: { label: "Not marked yet", badge: "neutral", meter: "brand" } };
/** From how many right answers on a question counts as easy, medium or hard. */
const LINES: { id: string; name: string; value: DifficultyThresholds }[] = [{ id: "standard", name: "Hard: under 45% right", value: { easyMinAccuracy: 75, moderateMinAccuracy: 45 } }, { id: "strict", name: "Hard: under 50% right", value: { easyMinAccuracy: 80, moderateMinAccuracy: 50 } }, { id: "flexible", name: "Hard: under 40% right", value: { easyMinAccuracy: 70, moderateMinAccuracy: 40 } }];
const QTYPE_TEXT: Record<string, string> = { text: "Choose the answer", code: "Read the code", image: "Look at a picture", practical: "Write the code" };
const ORDERS = [{ id: "rank", name: "Best marks first" }, { id: "lowest", name: "Lowest marks first" }, { id: "name", name: "By name" }, { id: "time", name: "Longest time first" }, { id: "risk", name: "To check first" }] as const;
const byName = (a: ExamStudentReportRow, b: ExamStudentReportRow) => a.name.localeCompare(b.name);
const ORDER: Record<string, (a: ExamStudentReportRow, b: ExamStudentReportRow) => number> = {
  rank: (a, b) => (a.rank ?? 99999) - (b.rank ?? 99999) || byName(a, b),
  lowest: (a, b) => (a.percentage ?? 101) - (b.percentage ?? 101) || byName(a, b),
  name: byName,
  time: (a, b) => b.timeTaken - a.timeTaken || byName(a, b),
  risk: (a, b) => b.risk - a.risk || b.leaves - a.leaves || byName(a, b),
};
/** "7 right, 2 wrong, 1 empty". Only what there is. */
const answers = (right: number, part: number, wrong: number, empty: number) => [right && `${right} right`, part && `${part} partly right`, wrong && `${wrong} wrong`, empty && `${empty} empty`].filter(Boolean).join(", ") || "No answers";

/** How one exam went: the numbers, each student, each question, and what could help next. Management and the teacher see the same page. */
export function ManagementExamDetailView({ detail, viewerName, viewerRoleLabel, showWelcome = false, sharedBy, mode = "management" }: { detail: Detail; viewerName: string; viewerRoleLabel: string; showWelcome?: boolean; sharedBy?: string; mode?: "management" | "teacher" }) {
  const isTeacher = mode === "teacher", { exam, summary: s, distribution, timeDistribution, questionsSortedByNeed: questions, topicIntelligence: topics, insights, supportCases, integrity, students } = detail;
  const [query, setQuery] = useState(""), [status, setStatus] = useState<FilterStatus>("all"), [sort, setSort] = useState("rank"), [line, setLine] = useState("standard"), [preparingPdf, setPreparingPdf] = useState(false);
  const activeThresholds = LINES.find((l) => l.id === line)?.value ?? detail.thresholds, few = useFirst(8), rows = useFirst();
  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((x) => (status === "all" || (status === "review_required" ? x.integrityStatus === "review_required" : x.status === status)) && (!q || `${x.name} ${x.rollNumber} ${x.email} ${x.batchNames.join(" ")}`.toLowerCase().includes(q))).sort(ORDER[sort]);
  }, [students, query, status, sort]);
  const studentById = useMemo(() => new Map(students.map((x) => [x.studentId, x])), [students]);
  const studentHref = (x: ExamStudentReportRow) => (!isTeacher ? `/management/students/${x.studentId}` : x.attemptId ? `/attempts/${x.attemptId}` : x.primaryBatchId ? `/classes/${x.primaryBatchId}/people/${x.studentId}` : undefined);
  const written = (x: ExamStudentReportRow) => x.status !== "not_taken" && x.status !== "in_progress";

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

  const groups: [string, ExamGroupAnalytics[]][] = topics.metadataAvailable ? [["Topics", topics.topics]] : [["How hard it was meant to be", topics.byDifficulty], ...(topics.byQuestionType.length > 1 ? [["Kind of question", topics.byQuestionType] as [string, ExamGroupAnalytics[]]] : [])];
  const most = Math.max(1, ...distribution.map((b) => b.count)), kinds = ([["all", "Everyone", students.length], ["passed", "Passed", s.passCount], ["failed", "Did not pass", s.failCount], ["pending_review", "To mark", s.pendingReviewCount], ["not_taken", "Did not take it", s.notTakenCount], ["review_required", "Please check", s.flaggedIntegrityCount]] as const).filter(([id, , n]) => n > 0 || id === "all" || id === "passed" || id === "failed");
  const actions = (
    <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:*:flex-1">
      <Button variant={isTeacher ? "secondary" : "primary"} disabled={preparingPdf} onClick={handlePrintPdf}><Printer />{preparingPdf ? "One moment" : "Save as PDF"}</Button>
      {!isTeacher && <><ExamFeedbackButton examId={exam.id} examTitle={exam.title} isClosed={exam.phase === "closed"} counts={{ all: students.length, submitted: s.submittedCount, passed: s.passCount, failed: s.failCount, notTaken: s.notTakenCount }} /><ShareReportButton examId={exam.id} examTitle={exam.title} senderName={viewerName} /></>}
      <Button variant="secondary" onClick={downloadCsv}><ArrowDown />CSV</Button>
    </div>
  );

  return (
    <>
      <ExamPdfReport detail={detail} students={filteredStudents} isFiltered={Boolean(query || status !== "all")} thresholds={activeThresholds} viewerName={viewerName} viewerRoleLabel={viewerRoleLabel} />
      <div className="print:hidden">
        {showWelcome && <ManagerWelcomeOverlay recipientName={viewerName} sharedBy={sharedBy} examTitle={exam.title} subject={exam.subject} teacherName={exam.teacherName} avgScore={s.avgScore} passRate={s.passRate} studentCount={students.length} />}
        {isTeacher ? <div className="mb-5">{actions}</div> : <>
          <Path steps={[["Exams", "/management/exams"], [exam.title, `/management/exams/${exam.id}`]]} />
          <header className="mb-6">
            <h1 className="break-words">{exam.title}</h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-muted"><Badge tone={exam.phase === "open" ? "brand" : exam.phase === "upcoming" ? "gold" : "neutral"}>{exam.phase === "open" ? "Open" : exam.phase === "upcoming" ? "Coming up" : "Finished"}</Badge><span>{exam.kind === "quiz" ? `${exam.subject} quiz` : exam.subject}, by <Link href={`/management/teachers/${exam.teacherId}`} className="tap font-medium text-ink hover:underline">{exam.teacherName}</Link></span></p>
            <p className="mt-1 mb-4 text-muted">{exam.examType === "open" ? "Open to everyone on CodeCitadel" : exam.batches.length ? exam.batches.map((b, i) => <span key={b.id}>{i > 0 && ", "}<Link href={`/management/classrooms/${b.id}`} className="tap font-medium text-ink hover:underline">{b.name}</Link></span>) : "No class"}, {fmtDateTime(exam.startDate)}</p>
            {actions}
          </header>
        </>}

        <Stats items={[
          { label: "Average", value: s.avgScore === null ? "None yet" : `${s.avgScore}%`, sub: s.medianScore !== null && `Half got ${s.medianScore}% or more`, bad: s.avgScore !== null && s.avgScore < LOW_MARKS },
          { label: "Passed", value: s.gradedCount ? `${s.passCount} of ${s.gradedCount}` : "None yet", sub: `${exam.passingMarks} of ${exam.totalMarks} marks needed`, bad: s.passRate !== null && s.passRate < LOW_MARKS },
          { label: "Handed in", value: s.registeredCount !== null ? `${s.submittedCount} of ${s.registeredCount}` : s.submittedCount, sub: [s.inProgressCount && `${s.inProgressCount} writing now`, s.pendingReviewCount && `${s.pendingReviewCount} to mark`, s.notTakenCount && `${s.notTakenCount} did not take it`].filter(Boolean).join(", ") || undefined },
          { label: "Best and lowest", value: s.highestScore !== null && s.lowestScore !== null ? `${s.highestScore}% and ${s.lowestScore}%` : "None yet" },
          { label: "Time taken", value: s.avgTimeSeconds === null ? "None yet" : `${Math.round(s.avgTimeSeconds / 60)} min`, sub: `On average, of ${exam.duration} min` },
          { label: exam.questionCount === 1 ? "Question" : "Questions", value: exam.questionCount, sub: `${exam.totalMarks} marks${exam.negativeMarking ? `, ${exam.negativeMarking} off for a wrong answer` : ""}` },
        ]} />

        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
          <Panel className="flex flex-col p-5 sm:p-6">
            <h2 className="text-lg!">How the marks are spread</h2>
            {s.gradedCount ? <ol className="mt-auto grid grid-cols-5 gap-2 pt-6 sm:gap-3">{distribution.map((b) => <li key={b.label} aria-label={`${plural(b.count, "student")} got ${b.label.replace("\u2013", " to ")}%`} className="flex flex-col text-center"><span className="flex h-36 flex-col justify-end border-b border-line"><span className={cx("num mb-1 font-semibold", !b.count && "text-muted")}>{b.count}</span>{b.count > 0 && <span aria-hidden className="grow-y mx-auto block w-full max-w-14 rounded-t-sm bg-brand-mid" style={{ height: `${Math.max(6, (b.count / most) * 78)}%` }} />}</span><span className="num mt-2 text-sm text-muted">{b.label.replace("\u2013", " to ")}%</span></li>)}</ol> : <p className="mt-3 text-muted">Bars show up once papers are marked.</p>}
          </Panel>
          <Panel className="p-5 sm:p-6">
            <h2 className="mb-5 text-lg!">How long they took</h2>
            {s.avgTimeSeconds === null ? <p className="text-muted">Times show up once students hand in.</p> : <ul className="space-y-4">{timeDistribution.map((b) => <li key={b.label}><p className="num mb-1.5 flex justify-between gap-3"><span>{b.label} <span className="text-sm text-muted">{b.rangeText}</span></span><span className="font-semibold">{b.count}</span></p><Meter value={b.percent} label={`${b.label}: ${plural(b.count, "student")}`} /></li>)}</ul>}
          </Panel>
        </div>

        {insights.length > 0 && <Section title="What could help next" className="mt-10" end={<span className="text-sm text-muted">Worked out from the marks</span>}>
          <List>{insights.map((x) => <li key={x.id} className="grid grid-cols-1 gap-x-8 gap-y-2 border-t border-line p-5 first:border-0 md:grid-cols-2"><div><h3 className={cx("text-base!", x.severity === "high" && "text-danger")}>{x.observation}</h3><p className="num text-muted">{x.supportingMetric}. {x.explanation}</p></div><p className="md:pt-0.5"><span className="font-medium">Try this: </span>{x.suggestedAction}</p></li>)}</List>
        </Section>}

        <Section title="Students" className="mt-10">
          <Kinds label="Which students" value={status} onChange={setStatus} items={kinds} />
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_16rem]"><Find value={query} onChange={setQuery} label="Find a student" hint="Name or roll number" /><Choose label="Order" value={sort} onChange={setSort} options={ORDERS} /></div>
          <Found n={filteredStudents.length} of={students.length} what={students.length === 1 ? "student" : "students"} clear={query || status !== "all" ? () => { setQuery(""); setStatus("all"); } : undefined} />
          {!filteredStudents.length ? <Empty title="No student found">Try part of the name, or clear the filters.</Empty> : <>
            <List className="md:hidden">{rows.cut(filteredStudents).map((x) => (
              <Row key={x.studentId} href={studentHref(x)} lead={<Avatar name={x.name} photo={x.photo} className="size-11 text-sm" />} title={x.name}
                sub={written(x) ? <><span className="num block">{x.score !== null && `${x.score} of ${x.totalMarks} marks`}{x.rank !== null && `, rank ${x.rank}`}</span><span className="num block">{answers(x.correctCount, x.partialCount, x.wrongCount, x.skippedCount)}</span>{x.integrityStatus === "review_required" && <span className="block font-medium text-danger">Please check</span>}</> : undefined}
                end={x.percentage !== null && x.status !== "pending_review" ? <Percent value={x.percentage} low={LOW_MARKS} /> : <Badge tone={STATUS_BADGE[x.status].tone}>{STATUS_BADGE[x.status].label}</Badge>} />
            ))}</List>
            <div className="max-md:hidden"><TableWrap>
              <thead><tr><th className={th}>Rank</th><th className={th}>Student</th><th className={th}>Marks</th><th className={th}>Answers</th><th className={th}>Time</th><th className={th}>Result</th>{isTeacher && <th className={th}><span className="sr-only">Paper</span></th>}</tr></thead>
              <tbody>{rows.cut(filteredStudents).map((x) => { const href = studentHref(x); return <tr key={x.studentId}>
                <td className={cx(td, "num font-semibold")}>{x.rank ?? <span className="text-sm font-normal text-muted">None</span>}</td>
                <td className={td}><span className="flex items-center gap-3"><Avatar name={x.name} photo={x.photo} className="size-9 text-sm" /><span className="min-w-0">{href ? <Link href={href} className={nameLink}>{x.name}</Link> : <span className="font-medium">{x.name}</span>}<span className="block text-sm text-muted">{[x.rollNumber, x.batchNames[0]].filter(Boolean).join(", ") || x.email}</span></span></span></td>
                <td className={td}><Percent value={x.percentage} low={LOW_MARKS} sub={x.score !== null && `${x.score} of ${x.totalMarks}${x.attemptNo > 1 ? `, try ${x.attemptNo}` : ""}`} /></td>
                <td className={cx(td, "num max-w-44 text-sm")}>{written(x) ? answers(x.correctCount, x.partialCount, x.wrongCount, x.skippedCount) : <span className="text-muted">None yet</span>}</td>
                <td className={cx(td, "num text-sm whitespace-nowrap")}>{x.timeTaken > 0 ? fmtDuration(x.timeTaken) : <span className="text-muted">None yet</span>}</td>
                <td className={td}><Badge tone={STATUS_BADGE[x.status].tone}>{STATUS_BADGE[x.status].label}</Badge>{x.integrityStatus !== "no_flags" && <span className={cx("mt-1 block text-sm", x.integrityStatus === "review_required" ? "font-medium text-danger" : "text-muted")}>{INTEGRITY_LABEL[x.integrityStatus].label}</span>}</td>
                {isTeacher && <td className={cx(td, "text-right")}>{x.attemptId && <Link href={`/attempts/${x.attemptId}`} className="inline-flex min-h-10 items-center rounded-lg px-3 font-medium whitespace-nowrap text-brand-strong hover:bg-brand-soft">{x.needsReviewCount > 0 ? `Mark ${x.needsReviewCount}` : "Open"}</Link>}</td>}
              </tr>; })}</tbody>
            </TableWrap></div>
            {rows.rest(filteredStudents.length, "students")}
          </>}
        </Section>

        {supportCases.length > 0 && <Section title="Students to help" className="mt-10"><List>{supportCases.map((c) => { const x = studentById.get(c.studentId); return <Row key={c.studentId} href={x ? studentHref(x) : isTeacher ? undefined : `/management/students/${c.studentId}`} lead={<Avatar name={c.name} photo={x?.photo} className="size-11 text-sm" />} title={c.name} sub={<>{c.criteria.map((why) => <span key={why} className="num block">{why}</span>)}</>} end={<Badge tone={c.priority === "high" ? "danger" : "warn"}>{c.recommendedAction}</Badge>} />; })}</List></Section>}

        <Section title="Questions" className="mt-10" end={<Choose label="When a question counts as hard" value={line} onChange={setLine} options={LINES} className="w-auto!" />}>
          {questions.length ? <><List>{few.cut(questions).map((q) => <QuestionRow key={q.id} q={q} hard={HARD[classifyObservedDifficulty(q.accuracyPercent, activeThresholds)]} />)}</List>{few.rest(questions.length, "questions")}</> : <Empty title="No questions">This exam has no questions.</Empty>}
        </Section>
        {groups.some(([, list]) => list.length > 0) && <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">{groups.filter(([, list]) => list.length > 0).map(([title, list]) => <Panel key={title} className="p-5 sm:p-6"><h3 className="mb-5 text-base!">{title}</h3><ul className="space-y-4">{list.map((g) => <li key={g.key}><p className="mb-1.5 flex justify-between gap-3"><span>{g.label} <span className="num text-sm text-muted">{plural(g.questionCount, "question")}</span></span><span className="num font-semibold whitespace-nowrap">{g.avgAccuracy === null ? "Not marked yet" : `${g.avgAccuracy}% right`}</span></p><Meter value={g.avgAccuracy ?? 0} tone={HARD[classifyObservedDifficulty(g.avgAccuracy, activeThresholds)].meter} label={`${g.label}: ${g.avgAccuracy ?? 0}% right`} />{g.highestStudent && g.lowestStudent && g.highestStudent.studentId !== g.lowestStudent.studentId && <p className="num mt-1.5 text-sm text-muted">Best: {g.highestStudent.name}, {g.highestStudent.accuracy}%. Lowest: {g.lowestStudent.name}, {g.lowestStudent.accuracy}%.</p>}</li>)}</ul></Panel>)}</div>}

        <Section title="What the exam page noticed" className="mt-10" end={isTeacher && <More href={`/exams/${exam.id}/monitor`}>Open the monitor</More>}>
          <p className="-mt-2 mb-4 max-w-[70ch] text-muted">{integrity.monitoringLevel === "off" ? "Watching was off for this exam." : "Leaving the page or pasting text can have a good reason. It is never proof of cheating, so talk to the student first. Marks are not changed by it."}</p>
          {integrity.monitoringLevel !== "off" && <Stats items={[{ label: "Nothing noticed", value: integrity.noFlagsCount, sub: `of ${plural(integrity.attemptsEvaluated, "paper")}` }, { label: "Small things", value: integrity.monitorNoticeCount }, { label: "Please check", value: integrity.reviewRequiredCount, sub: "Left the exam 3 times or more", bad: integrity.reviewRequiredCount > 0 }, { label: "Things noticed", value: integrity.totalEvents, sub: "All papers together" }]} />}
          {integrity.eventBreakdown.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{integrity.eventBreakdown.map((e) => <li key={e.type}><Badge>{e.label}: {e.count}, by {plural(e.studentsAffected, "student")}</Badge></li>)}</ul>}
          {integrity.records.length > 0 && <List className="mt-4">{integrity.records.map((r) => <Row key={r.attemptId} href={isTeacher ? `/attempts/${r.attemptId}` : `/management/students/${r.studentId}`} title={r.name} sub={<><span className="num block">{r.eventTypeCounts.map((e) => `${e.label} (${e.count})`).join(", ")}</span>{r.latestEventAt && <span className="num block">Last at {fmtDateTime(r.latestEventAt)}</span>}</>} end={<Badge tone={INTEGRITY_LABEL[r.reviewStatus].tone}>{INTEGRITY_LABEL[r.reviewStatus].label}</Badge>} />)}</List>}
        </Section>
      </div>
    </>
  );
}

/** One question with how many got it right. Opening it shows what everybody chose. */
function QuestionRow({ q, hard }: { q: Question; hard: (typeof HARD)[ObservedDifficulty] }): ReactNode {
  return (
    <li className="border-t border-line p-5 first:border-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        <div className="min-w-0 flex-1"><p className="num mb-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted"><span className="font-semibold text-ink">Question {q.n}</span><Badge tone={hard.badge}>{hard.label}</Badge><span>{QTYPE_TEXT[q.questionType] ?? q.questionType}, {plural(q.marks, "mark")}{q.topic && `, ${q.topic}`}</span></p><p className="prose-text font-medium break-words">{q.text}</p><p className="num mt-1.5 text-sm text-muted">{answers(q.correctCount, q.partialCount, q.incorrectCount, q.unansweredCount)}{q.pendingCount > 0 && `, ${q.pendingCount} to mark`}</p></div>
        <div className="sm:w-40 sm:shrink-0">{q.accuracyPercent === null ? <p className="text-sm text-muted">Not marked yet</p> : <><p className="num mb-1.5 font-semibold">{q.accuracyPercent}% right</p><Meter value={q.accuracyPercent} tone={hard.meter} label={`Question ${q.n}: ${q.accuracyPercent}% right`} /></>}</div>
      </div>
      {q.optionDistribution.length > 0 && q.evaluatedCount > 0 && <details className="mt-2"><summary className="inline-flex min-h-11 cursor-pointer items-center font-medium text-brand-strong">What they chose</summary><ul className="mt-1 space-y-3">{q.optionDistribution.map((o) => <li key={o.id}><p className="mb-1.5 flex justify-between gap-4"><span className="min-w-0 break-words"><span className="num font-semibold">{o.id}.</span> {o.text}{o.isCorrect && <span className="ml-2 inline-block"><Badge tone="brand">Right answer</Badge></span>}</span><span className="num shrink-0 font-semibold">{o.count}</span></p><Meter value={o.percent} label={`${o.id}: ${o.percent}%`} /></li>)}</ul></details>}
    </li>
  );
}
