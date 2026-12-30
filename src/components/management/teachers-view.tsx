"use client";
import { useMemo, useState } from "react";
import Link from "@/components/link";
import { Change, held, LOW_MARKS, nameLink, Percent, planned, time } from "@/components/management/charts";
import { Choose, Find, Found } from "@/components/management/filters";
import { Avatar, cx, Empty, List, Row, TableWrap, td, th } from "@/components/ui";
import { plural } from "@/lib/format";
import type { DateWindow, ManagementTeacherRow } from "@/server/management-ops";

const SORTS = [{ id: "hours", name: "Most time taught first" }, { id: "batches", name: "Most classes first" }, { id: "register", name: "Best at marking attendance first" }, { id: "attendance", name: "Best attended first" }, { id: "name", name: "By name" }] as const;
const byName = (a: ManagementTeacherRow, b: ManagementTeacherRow) => a.name.localeCompare(b.name);
const ORDER: Record<string, (a: ManagementTeacherRow, b: ManagementTeacherRow) => number> = {
  hours: (a, b) => b.conductedMinutes - a.conductedMinutes || b.conductedClasses - a.conductedClasses,
  batches: (a, b) => b.batchCount - a.batchCount || byName(a, b),
  register: (a, b) => (b.attendanceCompletionPercent ?? -1) - (a.attendanceCompletionPercent ?? -1),
  attendance: (a, b) => (b.avgAttendancePercent ?? -1) - (a.avgAttendancePercent ?? -1),
  name: byName,
};

export function ManagementTeachersTable({ teachers, days }: { teachers: ManagementTeacherRow[]; days: DateWindow }) {
  const [query, setQuery] = useState(""), [sort, setSort] = useState("hours"), href = (t: ManagementTeacherRow) => `/management/teachers/${t.id}?days=${days}`;
  const found = useMemo(() => { const q = query.trim().toLowerCase(); return teachers.filter((t) => !q || `${t.name} ${t.email} ${t.batchNames.join(" ")}`.toLowerCase().includes(q)).sort(ORDER[sort]); }, [teachers, query, sort]);
  return (
    <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_18rem]"><Find value={query} onChange={setQuery} label="Find a teacher" hint="Teacher or class" /><Choose label="Order" value={sort} onChange={setSort} options={SORTS} /></div>
      <Found n={found.length} of={teachers.length} what={teachers.length === 1 ? "teacher" : "teachers"} clear={query ? () => setQuery("") : undefined} />
      {!teachers.length ? <Empty title="No teachers yet">Teachers show up here once they have a class.</Empty> : !found.length ? <Empty title="No teacher found">Try part of the name, or a class.</Empty> : <>
        <List className="md:hidden">{found.map((t) => <Row key={t.id} href={href(t)} lead={<Avatar name={t.name} photo={t.photo} className="size-11 text-sm" />} title={t.name} sub={<><span className="num block">{plural(t.batchCount, "class", "classes")}, {plural(t.studentCount, "student")}</span><span className="num block">{held(t)} classes held, {time(t.conductedMinutes)}</span></>} end={<Percent value={t.avgAttendancePercent} />} />)}</List>
        <div className="max-md:hidden"><TableWrap>
          <thead><tr><th className={th}>Teacher</th><th className={th}>Classes held</th><th className={th}>Time taught</th><th className={th}>Attendance marked</th><th className={th}>Students came</th><th className={th}>Exams</th><th className={th}>Work set</th></tr></thead>
          <tbody>{found.map((t) => <tr key={t.id}>
            <td className={td}><span className="flex items-center gap-3"><Avatar name={t.name} photo={t.photo} className="size-9 text-sm" /><span className="min-w-0"><Link href={href(t)} className={nameLink}>{t.name}</Link><span className="num block text-sm text-muted">{plural(t.batchCount, "class", "classes")}, {plural(t.studentCount, "student")}</span></span></span></td>
            <td className={cx(td, "num whitespace-nowrap")}>{held(t)}</td>
            <td className={cx(td, "num whitespace-nowrap")}>{time(t.conductedMinutes)}{planned(t) && <span className="block text-sm text-muted">{planned(t)}</span>}</td>
            <td className={td}><Percent value={t.attendanceCompletionPercent} none="No timings" /></td>
            <td className={td}><Percent value={t.avgAttendancePercent} /></td>
            <td className={td}><Percent value={t.avgExamScore} low={LOW_MARKS} sub={<Change value={t.examDelta} />} /></td>
            <td className={cx(td, "num whitespace-nowrap")}>{plural(t.examsCreated, "exam")}<span className="block text-sm text-muted">{plural(t.assignmentsCreated, "homework", "homeworks")}</span></td>
          </tr>)}</tbody>
        </TableWrap></div>
        <p className="mt-4 max-w-[70ch] text-sm text-muted">Marks alone don’t show how good a teacher is. Look at the size of the class, how many classes were held and which way the marks are moving.</p>
      </>}
    </>
  );
}
