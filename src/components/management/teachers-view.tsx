"use client";

import { useMemo, useState } from "react";
import { Search } from "@/components/icons";
import Link from "@/components/link";
import { DeltaTag, MetricPct } from "@/components/management/charts";
import { Avatar, Empty, TableWrap, cx, td, th } from "@/components/ui";
import { plural } from "@/lib/format";
import { fmtHours } from "@/lib/management-analytics";
import type { DateWindow, ManagementTeacherRow } from "@/server/management-ops";

type SortKey = "hours" | "batches" | "attendance" | "register" | "name";

export function ManagementTeachersTable({
  teachers,
  days,
}: {
  teachers: ManagementTeacherRow[];
  days: DateWindow;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("hours");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = teachers.filter((t) => {
      if (!q) return true;
      return `${t.name} ${t.email} ${t.batchNames.join(" ")}`.toLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      switch (sort) {
        case "batches":
          return b.batchCount - a.batchCount || a.name.localeCompare(b.name);
        case "attendance":
          return (b.avgAttendancePercent ?? -1) - (a.avgAttendancePercent ?? -1);
        case "register":
          return (b.attendanceCompletionPercent ?? -1) - (a.attendanceCompletionPercent ?? -1);
        case "name":
          return a.name.localeCompare(b.name);
        case "hours":
        default:
          return b.conductedMinutes - a.conductedMinutes || b.conductedClasses - a.conductedClasses;
      }
    });
  }, [teachers, query, sort]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search teacher or assigned batch..."
            aria-label="Search teachers"
            className="field min-h-11! py-2! pl-9! text-base sm:min-h-10! sm:py-1.5! sm:text-sm"
          />
        </label>
        <select
          aria-label="Sort teachers"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          className="field min-h-11! py-2! text-base sm:min-h-10! sm:w-auto! sm:py-1.5! sm:text-sm"
        >
          <option value="hours">Sort: Teaching hours</option>
          <option value="batches">Sort: Assigned batches</option>
          <option value="register">Sort: Register completion</option>
          <option value="attendance">Sort: Batch attendance</option>
          <option value="name">Sort: Name A–Z</option>
        </select>
      </div>

      <p className="rounded-lg border border-line bg-sunken/70 px-3.5 py-2 text-xs text-muted">
        <strong className="text-ink">Holistic context:</strong> Review teacher delivery alongside scheduled vs conducted classes,
        register consistency, batch size, and score trends rather than evaluating raw exam averages in isolation.
      </p>

      {filtered.length === 0 ? (
        <Empty title="No matching teachers" />
      ) : (
        <>
          <div className="space-y-2.5 md:hidden">
            {filtered.map((t) => (
              <Link
                key={t.id}
                href={`/management/teachers/${t.id}?days=${days}`}
                className="block rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-sunken"
              >
                <div className="flex items-center gap-3">
                  <Avatar name={t.name} photo={t.photo} className="size-10 shrink-0 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{t.name}</p>
                    <p className="num truncate text-xs text-muted">
                      {plural(t.batchCount, "batch", "batches")} · {plural(t.studentCount, "student")}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-sunken/70 p-2.5 text-center">
                  <div>
                    <p className="num text-sm font-semibold text-ink">{fmtHours(t.conductedMinutes)}</p>
                    <p className="text-[11px] text-muted">Teaching</p>
                  </div>
                  <div className="border-x border-line px-1">
                    <p className="num text-sm font-semibold text-ink">
                      {t.avgAttendancePercent !== null ? `${t.avgAttendancePercent}%` : "—"}
                    </p>
                    <p className="text-[11px] text-muted">Attendance</p>
                  </div>
                  <div>
                    <p className="num text-sm font-semibold text-ink">
                      {t.avgExamScore !== null ? `${t.avgExamScore}%` : "—"}
                    </p>
                    <p className="text-[11px] text-muted">Exam Avg</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="hidden md:block">
            <TableWrap pin>
              <thead>
                <tr className="border-b border-line bg-sunken/60">
                  <th className={th}>Teacher</th>
                  <th className={th}>Batches & Load</th>
                  <th className={th}>Scheduled / Conducted</th>
                  <th className={th}>Teaching Hrs</th>
                  <th className={th}>Register %</th>
                  <th className={th}>Exams & HW</th>
                  <th className={th}>Batch Attendance</th>
                  <th className={th}>Exam Context</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id}>
                    <td className={td}>
                      <Link href={`/management/teachers/${t.id}?days=${days}`} className="flex items-center gap-3 hover:text-teal-700 dark:hover:text-teal-300">
                        <Avatar name={t.name} photo={t.photo} className="size-8 text-xs" />
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{t.name}</span>
                          <span className="block truncate text-xs text-muted">{t.email}</span>
                        </span>
                      </Link>
                    </td>
                    <td className={td}>
                      <span className="num block text-sm font-medium">{plural(t.batchCount, "batch", "batches")}</span>
                      <span className="num block text-xs text-muted">{plural(t.studentCount, "student")}</span>
                    </td>
                    <td className={cx(td, "num text-sm")}>
                      <span className="font-medium">{t.conductedClasses}</span>
                      <span className="text-muted"> / {t.hasSchedule ? t.scheduledClasses : "Untimed"}</span>
                    </td>
                    <td className={cx(td, "num text-sm font-medium")}>
                      {fmtHours(t.conductedMinutes)}
                      {t.hasSchedule && (
                        <span className="block text-[11px] font-normal text-muted">
                          of {fmtHours(t.scheduledMinutes)} sched.
                        </span>
                      )}
                    </td>
                    <td className={td}>
                      <MetricPct value={t.attendanceCompletionPercent} warnAt={80} dangerAt={60} unavailable="Untimed" />
                    </td>
                    <td className={cx(td, "num text-xs text-muted")}>
                      <div>
                        <strong className="text-ink">{t.examsCreated}</strong> exams
                      </div>
                      <div>
                        <strong className="text-ink">{t.assignmentsCreated}</strong> assignments
                      </div>
                    </td>
                    <td className={td}>
                      <MetricPct value={t.avgAttendancePercent} />
                    </td>
                    <td className={td}>
                      <div className="flex flex-col items-start gap-1">
                        <MetricPct value={t.avgExamScore} warnAt={65} dangerAt={50} />
                        {t.examDelta !== null && <DeltaTag value={t.examDelta} />}
                      </div>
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
