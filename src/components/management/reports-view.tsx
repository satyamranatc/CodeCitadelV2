"use client";

import { useRouter } from "next/navigation";
import { ArrowDown, Printer } from "@/components/icons";
import { Button, Empty, Panel, TableWrap, cx, td, th } from "@/components/ui";
import type { DateWindow, ManagementReportTable, ReportKind } from "@/server/management-ops";

const REPORT_CARDS: { kind: ReportKind; label: string; desc: string }[] = [
  { kind: "students", label: "Student Performance", desc: "Attendance, exam averages, assignments, learning hours, and attention flags." },
  { kind: "teachers", label: "Teacher Activity", desc: "Scheduled vs conducted classes, teaching hours, registers, and batch context." },
  { kind: "classrooms", label: "Classroom Performance", desc: "Batch enrollment, delivery hours, attendance, exam averages, and progress." },
  { kind: "attendance", label: "Attendance Summary", desc: "Student-wise held classes, attendance %, consecutive absences, and class hours." },
  { kind: "exams", label: "Examination Report", desc: "Graded exam attempts with averages, highest, and lowest scores." },
  { kind: "monthly", label: "Monthly Academic Summary", desc: "Executive overview of institute KPIs and period comparisons." },
];

export function ManagementReportsView({
  report,
  days,
  teacherId,
  batchId,
  teachers,
  classrooms,
}: {
  report: ManagementReportTable;
  days: DateWindow;
  teacherId: string;
  batchId: string;
  teachers: { id: string; name: string }[];
  classrooms: { id: string; name: string; teacherId: string }[];
}) {
  const router = useRouter();

  const buildQuery = (overrides?: Partial<{ kind: ReportKind; days: DateWindow; teacher: string; batch: string; format: string }>) => {
    const q = new URLSearchParams();
    q.set("kind", overrides?.kind ?? report.kind);
    q.set("days", String(overrides?.days ?? days));
    const t = overrides?.teacher !== undefined ? overrides.teacher : teacherId;
    const b = overrides?.batch !== undefined ? overrides.batch : batchId;
    if (t) q.set("teacher", t);
    if (b) q.set("batch", b);
    if (overrides?.format) q.set("format", overrides.format);
    return q.toString();
  };

  const navigate = (overrides: Partial<{ kind: ReportKind; days: DateWindow; teacher: string; batch: string }>) => {
    router.push(`/management/reports?${buildQuery(overrides)}`);
  };

  const visibleBatches = teacherId ? classrooms.filter((c) => c.teacherId === teacherId) : classrooms;
  const csvHref = `/api/management/reports?${buildQuery({ format: "csv" })}`;
  const excelHref = `/api/management/reports?${buildQuery({ format: "excel" })}`;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5 print:border-0 print:pb-2">
        <div>
          <p className="text-xs font-medium tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Analytics & Exports
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Reports</h1>
          <p className="mt-1 text-sm text-muted">
            Generate accurate, audit-ready academic reports from live institute records in CSV, Excel, or PDF.
          </p>
        </div>

        <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center print:hidden">
          <a
            href={csvHref}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-sunken sm:min-h-9"
          >
            <ArrowDown className="size-4" /> CSV
          </a>
          <a
            href={excelHref}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-sunken sm:min-h-9"
          >
            <ArrowDown className="size-4" /> Excel
          </a>
          <Button variant="primary" size="sm" onClick={() => window.print()} className="min-h-11 sm:min-h-9">
            <Printer className="size-4" /> PDF
          </Button>
        </div>
      </header>

      {/* Report Type Selector */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 print:hidden">
        {REPORT_CARDS.map((card) => {
          const active = card.kind === report.kind;
          return (
            <button
              key={card.kind}
              type="button"
              onClick={() => navigate({ kind: card.kind })}
              className={cx(
                "rounded-xl border p-3.5 text-left transition-colors",
                active
                  ? "border-teal-600 bg-teal-50/60 dark:border-teal-400 dark:bg-teal-950/40"
                  : "border-line bg-surface hover:border-line-strong hover:bg-sunken/50",
              )}
            >
              <p className="text-sm font-semibold text-ink">{card.label}</p>
              <p className="mt-1 text-xs text-muted">{card.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Scope Filters */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-line bg-surface p-3 print:hidden">
        <div role="group" aria-label="Report period" className="inline-flex rounded-lg border border-line bg-sunken p-0.5 text-xs">
          {([7, 30, 90] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => navigate({ days: d })}
              className={cx(
                "rounded-md px-3 py-1.5 font-medium transition-colors",
                days === d ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink",
              )}
            >
              Last {d}d
            </button>
          ))}
        </div>

        <select
          aria-label="Filter report by teacher"
          value={teacherId}
          onChange={(e) => navigate({ teacher: e.target.value, batch: "" })}
          className="field min-h-11! w-full py-2! text-base sm:min-h-9! sm:w-auto! sm:min-w-[11rem] sm:py-1! sm:text-sm"
        >
          <option value="">All teachers</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter report by classroom"
          value={batchId}
          onChange={(e) => navigate({ batch: e.target.value })}
          className="field min-h-11! w-full py-2! text-base sm:min-h-9! sm:w-auto! sm:min-w-[12rem] sm:py-1! sm:text-sm"
        >
          <option value="">All classrooms</option>
          {visibleBatches.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Live Preview Table (also formatted cleanly for Print / PDF) */}
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sunken/50 px-4 py-3">
          <div>
            <h2 className="text-base font-semibold">{report.title}</h2>
            <p className="text-xs text-muted">{report.subtitle}</p>
          </div>
          <span className="num text-xs text-muted">{report.rows.length} rows</span>
        </div>

        {report.rows.length === 0 ? (
          <div className="p-6">
            <Empty title="No records match this report scope">
              Try widening the date range or clearing the teacher/classroom filters.
            </Empty>
          </div>
        ) : (
          <TableWrap pin>
            <thead>
              <tr className="border-b border-line bg-sunken/60">
                {report.headers.map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.rows.map((row, idx) => (
                <tr key={idx}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={cx(
                        td,
                        "text-sm",
                        cIdx === 0 && "font-medium text-ink",
                        typeof cell === "number" && "num",
                      )}
                    >
                      {cell === null || cell === "" ? "—" : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Panel>
    </div>
  );
}
