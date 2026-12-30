"use client";

import { useMemo, useState } from "react";
import { Search, X } from "@/components/icons";
import Link from "@/components/link";
import { MetricPct } from "@/components/management/charts";
import { Empty, TableWrap, cx, td, th } from "@/components/ui";
import { fmtHours } from "@/lib/management-analytics";
import type { DateWindow, ManagementClassroomRow } from "@/server/management-ops";

export function ManagementClassroomsTable({
  classrooms,
  teachers,
  subjects,
  days,
}: {
  classrooms: ManagementClassroomRow[];
  teachers: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
  days: DateWindow;
}) {
  const [query, setQuery] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [subjectId, setSubjectId] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return classrooms.filter((c) => {
      if (teacherId && c.teacherId !== teacherId) return false;
      if (subjectId && c.subjectId !== subjectId) return false;
      if (q && !`${c.name} ${c.subjectName} ${c.teacherName} ${c.section}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [classrooms, query, teacherId, subjectId]);

  const hasFilters = Boolean(query || teacherId || subjectId);

  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 rounded-2xl border border-line bg-surface p-3 sm:grid-cols-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search classroom, subject, teacher..."
            aria-label="Search classrooms"
            className="field min-h-11! py-2! pl-9! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
          />
        </label>
        <select
          aria-label="Filter by teacher"
          value={teacherId}
          onChange={(e) => setTeacherId(e.target.value)}
          className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
        >
          <option value="">All teachers</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by subject"
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
        >
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between text-xs text-muted">
        <span className="num">
          Showing <strong className="text-ink">{filtered.length}</strong> of {classrooms.length} classrooms
        </span>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setTeacherId("");
              setSubjectId("");
            }}
            className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline dark:text-teal-400"
          >
            <X className="size-3.5" /> Clear filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <Empty title="No matching classrooms" />
      ) : (
        <>
          <div className="space-y-2.5 md:hidden">
            {filtered.map((c) => (
              <Link
                key={c.id}
                href={`/management/classrooms/${c.id}?days=${days}`}
                className="block rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-sunken"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-teal-700 dark:text-teal-400">{c.subjectName}</p>
                    <p className="truncate font-semibold text-ink">{c.name}</p>
                    <p className="truncate text-xs text-muted">
                      {c.teacherName} · {c.studentCount} students
                    </p>
                  </div>
                  {c.studentsNeedingAttention > 0 && (
                    <span className="num shrink-0 rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-medium text-danger">
                      {c.studentsNeedingAttention} flagged
                    </span>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-sunken/70 p-2.5 text-center">
                  <div>
                    <p className="num text-sm font-semibold text-ink">
                      {c.avgAttendancePercent !== null ? `${c.avgAttendancePercent}%` : "—"}
                    </p>
                    <p className="text-[11px] text-muted">Attendance</p>
                  </div>
                  <div className="border-x border-line px-1">
                    <p className="num text-sm font-semibold text-ink">
                      {c.avgExamScore !== null ? `${c.avgExamScore}%` : "—"}
                    </p>
                    <p className="text-[11px] text-muted">Exam Avg</p>
                  </div>
                  <div>
                    <p className="num text-sm font-semibold text-ink">{fmtHours(c.conductedMinutes)}</p>
                    <p className="text-[11px] text-muted">Conducted</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="hidden md:block">
            <TableWrap pin>
              <thead>
                <tr className="border-b border-line bg-sunken/60">
                  <th className={th}>Batch / Subject</th>
                  <th className={th}>Teacher</th>
                  <th className={th}>Students</th>
                  <th className={th}>Conducted / Sched.</th>
                  <th className={th}>Teaching Hrs</th>
                  <th className={th}>Avg Attendance</th>
                  <th className={th}>Avg Exam</th>
                  <th className={th}>Assignments</th>
                  <th className={th}>Progress</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td className={td}>
                      <Link href={`/management/classrooms/${c.id}?days=${days}`} className="font-medium hover:text-teal-700 dark:hover:text-teal-300">
                        {c.name}
                      </Link>
                      <span className="block text-xs text-muted">
                        {c.subjectName}
                        {c.section ? ` · ${c.section}` : ""}
                      </span>
                    </td>
                    <td className={td}>
                      <Link href={`/management/teachers/${c.teacherId}?days=${days}`} className="text-sm text-muted hover:text-ink">
                        {c.teacherName}
                      </Link>
                    </td>
                    <td className={cx(td, "num text-sm")}>
                      <span>{c.studentCount}</span>
                      {c.studentsNeedingAttention > 0 && (
                        <span className="block text-[11px] font-medium text-danger">{c.studentsNeedingAttention} flagged</span>
                      )}
                    </td>
                    <td className={cx(td, "num text-sm")}>
                      <span className="font-medium">{c.conductedClasses}</span>
                      <span className="text-muted"> / {c.hasSchedule ? c.scheduledClasses : "—"}</span>
                    </td>
                    <td className={cx(td, "num text-sm font-medium")}>{fmtHours(c.conductedMinutes)}</td>
                    <td className={td}><MetricPct value={c.avgAttendancePercent} /></td>
                    <td className={td}><MetricPct value={c.avgExamScore} warnAt={65} dangerAt={50} /></td>
                    <td className={td}><MetricPct value={c.assignmentCompletionPercent} warnAt={70} dangerAt={50} /></td>
                    <td className={td}><MetricPct value={c.overallProgressPercent} warnAt={70} dangerAt={50} /></td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          </div>
        </>
      )}
    </div>
  );
}
