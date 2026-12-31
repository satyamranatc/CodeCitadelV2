"use client";
import { useMemo, useState } from "react";
import Link from "@/components/link";
import { LOW_MARKS, nameLink, Percent, StatusBadge, time } from "@/components/management/charts";
import { Choose, Find, Found, Kinds, Narrow, useFirst } from "@/components/management/filters";
import { Avatar, cx, Empty, List, Row, TableWrap, td, th } from "@/components/ui";
import { plural } from "@/lib/format";
import { STATUS_WORDS, type AcademicStatus } from "@/lib/management-analytics";
import type { ManagementStudentRow } from "@/server/management-ops";

const SORTS = [{ id: "attention", name: "Who needs you first" }, { id: "attendance", name: "Lowest attendance first" }, { id: "exam", name: "Lowest marks first" }, { id: "hours", name: "Most learning time first" }, { id: "name", name: "By name" }] as const;
/** What each group means, in one line under the buttons. The rules are in lib/management-analytics.ts. */
const MEANS: Record<string, string> = {
  all: "Those who need a talk come first.",
  needs_attention: "One thing is badly off, or two things at once. A call now helps most.",
  watch: "One small thing is off. No hurry, just look again soon.",
  on_track: "Coming to class, doing the work, marks are fine.",
};
const RANK: Record<AcademicStatus, number> = { needs_attention: 0, watch: 1, on_track: 2, no_data: 3 };
const byName = (a: ManagementStudentRow, b: ManagementStudentRow) => a.name.localeCompare(b.name);
const ORDER: Record<string, (a: ManagementStudentRow, b: ManagementStudentRow) => number> = {
  attention: (a, b) => RANK[a.status] - RANK[b.status] || b.signals.length - a.signals.length || byName(a, b),
  attendance: (a, b) => (a.attendancePercent ?? 101) - (b.attendancePercent ?? 101) || byName(a, b),
  exam: (a, b) => (a.examAverage ?? 101) - (b.examAverage ?? 101) || byName(a, b),
  hours: (a, b) => b.totalLearningMinutes - a.totalLearningMinutes || byName(a, b),
  name: byName,
};

/** Every student, with what may need a talk on top. A list on a phone, a table where there is room to compare. */
export function ManagementStudentsTable({ students, teachers, classrooms, initialStatus = "all", initialTeacher = "", initialBatch = "" }: {
  students: ManagementStudentRow[]; teachers: { id: string; name: string }[]; classrooms: { id: string; name: string; teacherId: string }[]; initialStatus?: string; initialTeacher?: string; initialBatch?: string;
}) {
  const [query, setQuery] = useState(""), [status, setStatus] = useState(initialStatus), [teacher, setTeacher] = useState(initialTeacher), [batch, setBatch] = useState(initialBatch), [sort, setSort] = useState("attention"), { cut, rest } = useFirst();
  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => (status === "all" || s.status === status) && (!teacher || s.teacherIds.includes(teacher)) && (!batch || s.batchIds.includes(batch)) && (!q || `${s.name} ${s.rollNumber} ${s.email} ${s.batchNames.join(" ")} ${s.teacherNames.join(" ")}`.toLowerCase().includes(q))).sort(ORDER[sort]);
  }, [students, query, status, teacher, batch, sort]);
  const count = (s: AcademicStatus) => students.filter((x) => x.status === s).length;
  const clear = query || status !== "all" || teacher || batch ? () => { setQuery(""); setStatus("all"); setTeacher(""); setBatch(""); } : undefined;
  // One class is named, the one that was asked for, and the others are counted. Three long names made a row as tall as a card.
  const at = (s: ManagementStudentRow) => ({ name: s.batchNames[Math.max(0, s.batchIds.indexOf(batch))] ?? "No class", more: s.batchNames.length > 1 ? `and ${s.batchNames.length - 1} more` : "" });
  const why = (s: ManagementStudentRow) => s.signals.slice(0, 2).map((x) => x.label).join(", ");

  return (
    <>
      <Kinds label="Which students" value={status} onChange={setStatus} items={[["all", "Everyone", students.length], ["needs_attention", "Need attention", count("needs_attention")], ["watch", STATUS_WORDS.watch, count("watch")], ["on_track", STATUS_WORDS.on_track, count("on_track")]]} />
      <p className="mt-2 mb-4 text-sm text-muted" aria-live="polite">{MEANS[status]}</p>
      <Narrow on={[teacher, batch, sort !== "attention"].filter(Boolean).length} first={<Find value={query} onChange={setQuery} label="Find a student" hint="Name, roll number or class" />}>
        <Choose label="Teacher" value={teacher} onChange={(v) => { setTeacher(v); setBatch(""); }} options={teachers} all="All teachers" />
        <Choose label="Class" value={batch} onChange={setBatch} options={teacher ? classrooms.filter((c) => c.teacherId === teacher) : classrooms} all="All classes" />
        <Choose label="Order" value={sort} onChange={setSort} options={SORTS} />
      </Narrow>
      <Found n={found.length} of={students.length} what={students.length === 1 ? "student" : "students"} clear={clear} />

      {!students.length ? <Empty title="No students yet">Students show up here once they join a class.</Empty> : !found.length ? <Empty title="No student found">Try part of the name, or clear the filters.</Empty> : <>
        <List className="md:hidden">{cut(found).map((s) => (
          <Row key={s.id} href={`/management/students/${s.id}`} lead={<Avatar name={s.name} photo={s.photo} className="size-11 text-sm" />} title={s.name}
            sub={<><span className={cx("num block", s.status === "needs_attention" && "font-medium text-danger")}>{why(s) || [s.attendancePercent !== null && `${s.attendancePercent}% attendance`, s.examAverage !== null && `${s.examAverage}% in exams`].filter(Boolean).join(", ") || "Nothing to show yet"}</span><span className="num block">{[at(s).name, at(s).more].filter(Boolean).join(" ")}</span></>} />
        ))}</List>
        <div className="max-md:hidden"><TableWrap>
          <thead><tr><th className={th}>Student</th><th className={th}>Class</th><th className={th}>Attendance</th><th className={th}>Exams</th><th className={th}>Homework</th><th className={cx(th, "whitespace-nowrap")}>Learning time</th><th className={th}>Status</th></tr></thead>
          <tbody>{cut(found).map((s) => <tr key={s.id}>
            <td className={cx(td, "min-w-48")}><span className="flex items-center gap-3"><Avatar name={s.name} photo={s.photo} className="size-9 text-sm" /><span className="min-w-0"><Link href={`/management/students/${s.id}`} className={nameLink}>{s.name}</Link>{s.rollNumber && <span className="block text-sm text-muted">{s.rollNumber}</span>}</span></span></td>
            <td className={td}><span className="block">{at(s).name}</span><span className="num block text-sm text-muted">{at(s).more || s.teacherNames.join(", ")}</span></td>
            <td className={td}><Percent value={s.attendancePercent} sub={`${s.attendanceAttended} of ${s.attendanceHeld}`} /></td>
            <td className={td}><Percent value={s.examAverage} low={LOW_MARKS} sub={plural(s.examCount, "exam")} /></td>
            <td className={cx(td, "num whitespace-nowrap")}>{s.assignmentTotal ? `${s.assignmentCompleted} of ${s.assignmentTotal}` : <span className="text-sm text-muted">None yet</span>}</td>
            <td className={cx(td, "num whitespace-nowrap")}>{time(s.totalLearningMinutes)}{s.codingMinutes > 0 && <span className="block text-sm text-muted">{time(s.codingMinutes)} in labs</span>}</td>
            <td className={td}><StatusBadge status={s.status} />{s.signals[0] && <span className="mt-1 block max-w-44 text-sm leading-snug text-muted">{s.signals[0].label}</span>}</td>
          </tr>)}</tbody>
        </TableWrap></div>
        {rest(found.length, "students")}
      </>}
    </>
  );
}
