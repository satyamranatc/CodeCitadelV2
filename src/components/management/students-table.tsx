"use client";

import { useMemo, useState } from "react";
import { Search, X } from "@/components/icons";
import Link from "@/components/link";
import { AcademicStatusBadge, MetricPct } from "@/components/management/charts";
import { Avatar, Empty, TableWrap, cx, td, th } from "@/components/ui";
import { fmtHours, type AcademicStatus } from "@/lib/management-analytics";
import type { ManagementStudentRow } from "@/server/management-ops";

type SortKey = "attention" | "attendance" | "exam" | "hours" | "name";

export function ManagementStudentsTable({
  students,
  teachers,
  classrooms,
  initialStatus = "all",
  initialTeacher = "",
  initialBatch = "",
}: {
  students: ManagementStudentRow[];
  teachers: { id: string; name: string }[];
  classrooms: { id: string; name: string; teacherId: string }[];
  initialStatus?: string;
  initialTeacher?: string;
  initialBatch?: string;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>(initialStatus);
  const [teacherId, setTeacherId] = useState(initialTeacher);
  const [batchId, setBatchId] = useState(initialBatch);
  const [sort, setSort] = useState<SortKey>("attention");

  const visibleClassrooms = useMemo(
    () => (teacherId ? classrooms.filter((c) => c.teacherId === teacherId) : classrooms),
    [classrooms, teacherId],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = students.filter((s) => {
      if (status !== "all" && s.status !== status) return false;
      if (teacherId && !s.teacherIds.includes(teacherId)) return false;
      if (batchId && !s.batchIds.includes(batchId)) return false;
      if (q) {
        const hay = `${s.name} ${s.rollNumber} ${s.email} ${s.batchNames.join(" ")} ${s.teacherNames.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const rank: Record<AcademicStatus, number> = { needs_attention: 0, watch: 1, on_track: 2, no_data: 3 };
    return [...list].sort((a, b) => {
      switch (sort) {
        case "attendance":
          return (a.attendancePercent ?? 101) - (b.attendancePercent ?? 101) || a.name.localeCompare(b.name);
        case "exam":
          return (a.examAverage ?? 101) - (b.examAverage ?? 101) || a.name.localeCompare(b.name);
        case "hours":
          return b.totalLearningMinutes - a.totalLearningMinutes || a.name.localeCompare(b.name);
        case "name":
          return a.name.localeCompare(b.name);
        case "attention":
        default:
          return rank[a.status] - rank[b.status] || b.signals.length - a.signals.length || a.name.localeCompare(b.name);
      }
    });
  }, [students, query, status, teacherId, batchId, sort]);

  const counts = useMemo(() => {
    let needs = 0;
    let watch = 0;
    let track = 0;
    for (const s of students) {
      if (s.status === "needs_attention") needs++;
      else if (s.status === "watch") watch++;
      else if (s.status === "on_track") track++;
    }
    return { needs, watch, track };
  }, [students]);

  const hasFilters = Boolean(query || status !== "all" || teacherId || batchId);

  return (
    <div className="space-y-4">
      {/* Status Quick Pills — horizontal thumb-swipeable on iPhone */}
      <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        {(
          [
            ["all", `All (${students.length})`],
            ["needs_attention", `Needs attention (${counts.needs})`],
            ["watch", `Watch (${counts.watch})`],
            ["on_track", `On track (${counts.track})`],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setStatus(val)}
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

      {/* Search & Filter Toolbar (16px on phones to prevent iOS Safari zoom) */}
      <div className="grid gap-2.5 rounded-2xl border border-line bg-surface p-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search student, roll no, batch..."
            aria-label="Search students"
            className="field min-h-11! py-2! pl-9! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
          />
        </label>

        <select
          aria-label="Filter by teacher"
          value={teacherId}
          onChange={(e) => {
            setTeacherId(e.target.value);
            setBatchId("");
          }}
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
          aria-label="Filter by classroom"
          value={batchId}
          onChange={(e) => setBatchId(e.target.value)}
          className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
        >
          <option value="">All classrooms</option>
          {visibleClassrooms.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort students"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className="field min-h-11! py-2! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
        >
          <option value="attention">Sort: Priority first</option>
          <option value="attendance">Sort: Lowest attendance</option>
          <option value="exam">Sort: Lowest exam avg</option>
          <option value="hours">Sort: Most learning hours</option>
          <option value="name">Sort: Name A–Z</option>
        </select>
      </div>

      <div className="flex items-center justify-between text-xs text-muted">
        <span className="num">
          Showing <strong className="text-ink">{filtered.length}</strong> of {students.length} students
        </span>
        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setStatus("all");
              setTeacherId("");
              setBatchId("");
            }}
            className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline dark:text-teal-400"
          >
            <X className="size-3.5" /> Clear filters
          </button>
        )}
      </div>

      {/* Students List — iPhone Cards on Mobile, Table on Desktop */}
      {filtered.length === 0 ? (
        <Empty title="No matching students">Try adjusting your search or clearing the active filters.</Empty>
      ) : (
        <>
          <div className="space-y-2.5 md:hidden">
            {filtered.map((s) => (
              <Link
                key={s.id}
                href={`/management/students/${s.id}`}
                className="block rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-sunken"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={s.name} photo={s.photo} className="size-9 shrink-0 text-xs" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-ink">{s.name}</p>
                      <p className="truncate text-xs text-muted">
                        {s.batchNames[0] ?? "—"} · {s.teacherNames[0] ?? "—"}
                      </p>
                    </div>
                  </div>
                  <AcademicStatusBadge status={s.status} />
                </div>

                {s.signals[0] && (
                  <p className="mt-2 rounded-lg bg-danger-soft/60 px-2.5 py-1 text-xs font-medium text-danger">
                    {s.signals.slice(0, 2).map((x) => x.label).join(" · ")}
                  </p>
                )}

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-sunken/70 p-2.5 text-center">
                  <div>
                    <p className="num text-sm font-semibold text-ink">
                      {s.attendancePercent !== null ? `${s.attendancePercent}%` : "—"}
                    </p>
                    <p className="text-[11px] text-muted">Attendance</p>
                  </div>
                  <div className="border-x border-line px-1">
                    <p className="num text-sm font-semibold text-ink">
                      {s.examAverage !== null ? `${s.examAverage}%` : "—"}
                    </p>
                    <p className="text-[11px] text-muted">Exam Avg</p>
                  </div>
                  <div>
                    <p className="num text-sm font-semibold text-ink">{fmtHours(s.totalLearningMinutes)}</p>
                    <p className="text-[11px] text-muted">Learning Hrs</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="hidden md:block">
            <TableWrap pin>
              <thead>
                <tr className="border-b border-line bg-sunken/60">
                  <th className={th}>Student</th>
                  <th className={th}>Course / Batch</th>
                  <th className={th}>Teacher</th>
                  <th className={th}>Attendance</th>
                  <th className={th}>Exam Avg</th>
                  <th className={th}>Assignments</th>
                  <th className={th}>Class Hrs</th>
                  <th className={th}>Coding Hrs</th>
                  <th className={th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td className={td}>
                      <Link href={`/management/students/${s.id}`} className="flex items-center gap-3 hover:text-teal-700 dark:hover:text-teal-300">
                        <Avatar name={s.name} photo={s.photo} className="size-8 text-xs" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{s.name}</span>
                          <span className="block truncate text-xs text-muted">{s.rollNumber || s.email}</span>
                        </span>
                      </Link>
                    </td>
                    <td className={td}>
                      <span className="block max-w-[14rem] truncate text-sm">{s.batchNames.join(", ")}</span>
                      {s.subjectNames.length > 0 && (
                        <span className="block max-w-[14rem] truncate text-xs text-muted">{s.subjectNames.join(", ")}</span>
                      )}
                    </td>
                    <td className={cx(td, "text-sm text-muted")}>{s.teacherNames.join(", ")}</td>
                    <td className={td}>
                      <MetricPct value={s.attendancePercent} />
                      {s.attendanceHeld > 0 && (
                        <span className="num block text-[11px] text-muted">
                          {s.attendanceAttended}/{s.attendanceHeld} held
                        </span>
                      )}
                    </td>
                    <td className={td}>
                      <MetricPct value={s.examAverage} warnAt={65} dangerAt={50} />
                      {s.examCount > 0 && (
                        <span className="num block text-[11px] text-muted">
                          {s.examCount} {s.examCount === 1 ? "exam" : "exams"}
                          {s.examDelta !== null ? ` (${s.examDelta >= 0 ? "+" : ""}${s.examDelta} pts)` : ""}
                        </span>
                      )}
                    </td>
                    <td className={cx(td, "num text-sm")}>
                      {s.assignmentTotal > 0 ? (
                        <>
                          <span className="font-medium">
                            {s.assignmentCompleted}/{s.assignmentTotal}
                          </span>
                          <span className="block text-[11px] text-muted">{s.assignmentPercent}%</span>
                        </>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className={cx(td, "num text-sm")}>{fmtHours(s.classroomMinutes)}</td>
                    <td className={cx(td, "num text-sm")}>
                      <span>{fmtHours(s.codingMinutes)}</span>
                      {s.problemsSolved > 0 && (
                        <span className="block text-[11px] text-muted">{s.problemsSolved} solved</span>
                      )}
                    </td>
                    <td className={td}>
                      <AcademicStatusBadge status={s.status} />
                      {s.signals[0] && (
                        <span className="mt-1 block max-w-[13rem] truncate text-[11px] text-muted" title={s.signals[0].detail}>
                          {s.signals[0].label}
                        </span>
                      )}
                    </td>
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
