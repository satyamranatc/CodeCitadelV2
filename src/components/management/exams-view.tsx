"use client";
import { useMemo, useState } from "react";
import Link from "@/components/link";
import { LOW_MARKS, nameLink, Percent, Stats } from "@/components/management/charts";
import { Choose, Find, Found, Kinds, Narrow, useFirst } from "@/components/management/filters";
import { Badge, cx, DateTile, Empty, List, Row, TableWrap, td, th, type Tone } from "@/components/ui";
import { plural } from "@/lib/format";
import type { ManagementExamRow } from "@/server/management-ops";

const PHASE: Record<ManagementExamRow["phase"], [string, Tone]> = { open: ["Open", "brand"], upcoming: ["Coming up", "gold"], closed: ["Finished", "neutral"], draft: ["Draft", "neutral"] };
const KINDS = [{ id: "exam", name: "Exams only" }, { id: "quiz", name: "Quizzes only" }] as const, RANGES = [{ id: "7", name: "Last 7 days" }, { id: "30", name: "Last 30 days" }, { id: "90", name: "Last 90 days" }] as const;
const SORTS = [{ id: "newest", name: "Newest first" }, { id: "lowest_avg", name: "Lowest marks first" }, { id: "highest_avg", name: "Highest marks first" }, { id: "lowest_pass", name: "Fewest passed first" }, { id: "most_graded", name: "Most papers first" }] as const;
const newest = (a: ManagementExamRow, b: ManagementExamRow) => +new Date(b.startDate) - +new Date(a.startDate);
const ORDER: Record<string, (a: ManagementExamRow, b: ManagementExamRow) => number> = {
  newest,
  lowest_avg: (a, b) => (a.avgScore ?? 101) - (b.avgScore ?? 101) || newest(a, b),
  highest_avg: (a, b) => (b.avgScore ?? -1) - (a.avgScore ?? -1) || newest(a, b),
  most_graded: (a, b) => b.gradedCount - a.gradedCount || newest(a, b),
  lowest_pass: (a, b) => (a.passRate ?? 101) - (b.passRate ?? 101) || newest(a, b),
};
const papers = (e: ManagementExamRow) => (e.rosterCount !== null ? `${e.gradedCount} of ${e.rosterCount}` : String(e.gradedCount));
const left = (e: ManagementExamRow) => [e.inProgressCount && `${e.inProgressCount} writing now`, e.pendingReviewCount && `${e.pendingReviewCount} to mark`].filter(Boolean).join(", ");

export function ManagementExamsView({ exams, teachers, subjects, classrooms, nowMs, initialTeacher = "", initialSubject = "", initialBatch = "" }: {
  exams: ManagementExamRow[]; teachers: { id: string; name: string }[]; subjects: string[]; classrooms: { id: string; name: string; teacherId: string }[]; nowMs: number; initialTeacher?: string; initialSubject?: string; initialBatch?: string;
}) {
  const [query, setQuery] = useState(""), [teacher, setTeacher] = useState(initialTeacher), [subject, setSubject] = useState(initialSubject), [batch, setBatch] = useState(initialBatch), [phase, setPhase] = useState("all"), [kind, setKind] = useState(""), [range, setRange] = useState(""), [sort, setSort] = useState("newest"), { cut, rest } = useFirst(20);
  // Everything but the phase, so the numbers on the phase buttons stay true to the other filters.
  const matching = useMemo(() => {
    const q = query.trim().toLowerCase(), since = range ? nowMs - Number(range) * 86_400_000 : 0;
    return exams.filter((e) => (!teacher || e.teacherId === teacher) && (!subject || e.subject === subject) && (!batch || e.batchIds.includes(batch)) && (!kind || e.kind === kind) && +new Date(e.startDate) >= since && (!q || `${e.title} ${e.subject} ${e.teacherName} ${e.batchNames.join(" ")}`.toLowerCase().includes(q)));
  }, [exams, query, teacher, subject, batch, kind, range, nowMs]);
  const found = useMemo(() => matching.filter((e) => phase === "all" || e.phase === phase).sort(ORDER[sort]), [matching, phase, sort]);
  const marked = found.filter((e) => e.avgScore !== null), graded = marked.reduce((n, e) => n + e.gradedCount, 0), average = graded ? Math.round(marked.reduce((n, e) => n + e.avgScore! * e.gradedCount, 0) / graded) : null, passed = graded ? Math.round((marked.reduce((n, e) => n + e.passCount, 0) / graded) * 100) : null;
  const count = (p: string) => matching.filter((e) => e.phase === p).length, open = found.filter((e) => e.phase === "open").length;
  const clear = query || teacher || subject || batch || phase !== "all" || kind || range ? () => { setQuery(""); setTeacher(""); setSubject(""); setBatch(""); setPhase("all"); setKind(""); setRange(""); } : undefined;
  if (!exams.length) return <Empty title="No exams yet">Exams show up here once a teacher makes one.</Empty>;

  return (
    <>
      <Stats className="mb-8" items={[
        { label: found.length === 1 ? "Exam" : "Exams", value: found.length, sub: open ? `${open} open now` : undefined },
        { label: graded === 1 ? "Paper marked" : "Papers marked", value: graded },
        { label: "Average", value: average === null ? "None yet" : `${average}%`, bad: average !== null && average < LOW_MARKS },
        { label: "Passed", value: passed === null ? "None yet" : `${passed}%`, bad: passed !== null && passed < LOW_MARKS },
      ]} />
      <Kinds label="Which exams" value={phase} onChange={setPhase} items={[["all", "All", matching.length], ["open", "Open", count("open")], ["upcoming", "Coming up", count("upcoming")], ["closed", "Finished", count("closed")]]} />
      <Narrow className="mt-3" on={[teacher, subject, batch, kind, range, sort !== "newest"].filter(Boolean).length} first={<Find value={query} onChange={setQuery} label="Find an exam" hint="Exam, subject or teacher" />}>
        <Choose label="Teacher" value={teacher} onChange={(v) => { setTeacher(v); setBatch(""); }} options={teachers} all="All teachers" />
        <Choose label="Subject" value={subject} onChange={setSubject} options={subjects.map((s) => ({ id: s, name: s }))} all="All subjects" />
        <Choose label="Class" value={batch} onChange={setBatch} options={teacher ? classrooms.filter((c) => c.teacherId === teacher) : classrooms} all="All classes" />
        <Choose label="Kind" value={kind} onChange={setKind} options={KINDS} all="Exams and quizzes" />
        <Choose label="Time" value={range} onChange={setRange} options={RANGES} all="Any time" />
        <Choose label="Order" value={sort} onChange={setSort} options={SORTS} />
      </Narrow>
      <Found n={found.length} of={exams.length} what={exams.length === 1 ? "exam" : "exams"} clear={clear} />

      {!found.length ? <Empty title="No exam found">Try part of the name, or clear the filters.</Empty> : <>
        <List className="md:hidden">{cut(found).map((e) => (
          <Row key={e.id} href={`/management/exams/${e.id}`} lead={<DateTile date={e.startDate} tone={e.phase === "open" ? "brand" : "plain"} />} title={e.title}
            sub={<><span className="block">{e.subject}, {e.teacherName}</span><span className="num block">{e.phase === "upcoming" ? "Not started yet" : left(e) || `${papers(e)} marked${e.passRate !== null ? `, ${e.passRate}% passed` : ""}`}</span></>} end={e.avgScore !== null ? <Percent value={e.avgScore} low={LOW_MARKS} sub="average" /> : <Badge tone={PHASE[e.phase][1]}>{PHASE[e.phase][0]}</Badge>} />
        ))}</List>
        <div className="max-md:hidden"><TableWrap>
          <thead><tr><th className={th}>Exam</th><th className={th}>Class</th><th className={th}>State</th><th className={th}>Papers marked</th><th className={th}>Average</th><th className={th}>Passed</th></tr></thead>
          <tbody>{cut(found).map((e) => <tr key={e.id}>
            <td className={td}><span className="flex items-center gap-3"><DateTile date={e.startDate} tone={e.phase === "open" ? "brand" : "plain"} /><span className="min-w-0"><Link href={`/management/exams/${e.id}`} className={nameLink}>{e.title}</Link><span className="num block text-sm text-muted">{e.subject}, {e.duration} min</span></span></span></td>
            <td className={td}><span className="block">{e.examType === "open" ? "Open to everyone" : e.batchNames.join(", ") || "No class"}</span><Link href={`/management/teachers/${e.teacherId}`} className="text-sm text-muted hover:text-ink hover:underline">{e.teacherName}</Link></td>
            <td className={td}><Badge tone={PHASE[e.phase][1]}>{PHASE[e.phase][0]}</Badge></td>
            <td className={cx(td, "num whitespace-nowrap")}>{papers(e)}{left(e) && <span className="block text-sm text-muted">{left(e)}</span>}</td>
            <td className={td}><Percent value={e.avgScore} low={LOW_MARKS} sub={e.highestScore !== null && e.gradedCount > 1 && `${e.lowestScore} to ${e.highestScore}%`} /></td>
            <td className={td}><Percent value={e.passRate} low={LOW_MARKS} sub={e.passRate !== null && plural(e.passCount, "student")} /></td>
          </tr>)}</tbody>
        </TableWrap></div>
        {rest(found.length, "exams")}
      </>}
    </>
  );
}
