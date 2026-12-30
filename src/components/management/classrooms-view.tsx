"use client";
import { useMemo, useState } from "react";
import Link from "@/components/link";
import { held, LOW_MARKS, nameLink, Percent, time } from "@/components/management/charts";
import { Choose, Find, Found } from "@/components/management/filters";
import { Badge, cx, Empty, List, Row, TableWrap, td, th } from "@/components/ui";
import { plural } from "@/lib/format";
import type { DateWindow, ManagementClassroomRow } from "@/server/management-ops";

export function ManagementClassroomsTable({ classrooms, teachers, subjects, days }: { classrooms: ManagementClassroomRow[]; teachers: { id: string; name: string }[]; subjects: { id: string; name: string }[]; days: DateWindow }) {
  const [query, setQuery] = useState(""), [teacher, setTeacher] = useState(""), [subject, setSubject] = useState(""), href = (c: ManagementClassroomRow) => `/management/classrooms/${c.id}?days=${days}`;
  const found = useMemo(() => { const q = query.trim().toLowerCase(); return classrooms.filter((c) => (!teacher || c.teacherId === teacher) && (!subject || c.subjectId === subject) && (!q || `${c.name} ${c.subjectName} ${c.teacherName} ${c.section}`.toLowerCase().includes(q))); }, [classrooms, query, teacher, subject]);
  return (
    <>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))]"><div className="col-span-2 lg:col-span-1"><Find value={query} onChange={setQuery} label="Find a class" hint="Class, subject or teacher" /></div><Choose label="Teacher" value={teacher} onChange={setTeacher} options={teachers} all="All teachers" /><Choose label="Subject" value={subject} onChange={setSubject} options={subjects} all="All subjects" /></div>
      <Found n={found.length} of={classrooms.length} what={classrooms.length === 1 ? "class" : "classes"} clear={query || teacher || subject ? () => { setQuery(""); setTeacher(""); setSubject(""); } : undefined} />
      {!classrooms.length ? <Empty title="No classes yet">Classes show up here once teachers make them.</Empty> : !found.length ? <Empty title="No class found">Try part of the name, or clear the filters.</Empty> : <>
        <List className="md:hidden">{found.map((c) => <Row key={c.id} href={href(c)} title={c.name} sub={<><span className="block">{c.teacherName}, {plural(c.studentCount, "student")}</span><span className="num block">{time(c.conductedMinutes)} taught{c.avgExamScore !== null && `, ${c.avgExamScore}% in exams`}</span>{c.studentsNeedingAttention > 0 && <span className="num block font-medium text-danger">{c.studentsNeedingAttention} need attention</span>}</>} end={<Percent value={c.avgAttendancePercent} />} />)}</List>
        <div className="max-md:hidden"><TableWrap>
          <thead><tr><th className={th}>Class</th><th className={th}>Students</th><th className={th}>Classes held</th><th className={th}>Attendance</th><th className={th}>Exams</th><th className={th}>Homework</th><th className={th}>Overall</th></tr></thead>
          <tbody>{found.map((c) => <tr key={c.id}>
            <td className={td}><Link href={href(c)} className={nameLink}>{c.name}</Link><span className="block text-sm text-muted">{[c.subjectName, c.teacherName].filter(Boolean).join(", ")}</span></td>
            <td className={cx(td, "num whitespace-nowrap")}>{c.studentCount}{c.studentsNeedingAttention > 0 && <span className="mt-1 block"><Badge tone="danger">{c.studentsNeedingAttention} need attention</Badge></span>}</td>
            <td className={cx(td, "num whitespace-nowrap")}>{held(c)}<span className="block text-sm text-muted">{time(c.conductedMinutes)}</span></td>
            <td className={td}><Percent value={c.avgAttendancePercent} /></td>
            <td className={td}><Percent value={c.avgExamScore} low={LOW_MARKS} /></td>
            <td className={td}><Percent value={c.assignmentCompletionPercent} low={LOW_MARKS} /></td>
            <td className={td}><Percent value={c.overallProgressPercent} low={LOW_MARKS} /></td>
          </tr>)}</tbody>
        </TableWrap></div>
      </>}
    </>
  );
}
