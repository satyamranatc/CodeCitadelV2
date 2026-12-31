"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { ArrowDown, Check, Printer } from "@/components/icons";
import Link from "@/components/link";
import { WindowSwitch } from "@/components/management/charts";
import { Choose, useFirst } from "@/components/management/filters";
import { RoadArt } from "@/components/roadmap-art";
import { Button, buttonClass, cx, Empty, PageHeader, TableWrap, td, th } from "@/components/ui";
import { plural } from "@/lib/format";
import type { DateWindow, ManagementReportTable, ReportKind } from "@/server/management-ops";

const KINDS: [ReportKind, string, string][] = [
  ["students", "Students", "Attendance, marks, homework and learning time of each student"],
  ["teachers", "Teachers", "Classes held, time taught and attendance marked"],
  ["classrooms", "Classes", "Attendance, marks and homework of each class"],
  ["attendance", "Attendance", "How many classes each student came to and missed"],
  ["exams", "Exams", "Papers marked, with average, highest and lowest marks"],
  ["monthly", "The whole institute", "The main numbers, next to the days before"],
];

/** Choose what the report is about, look at it, then take it along. The file holds exactly what the page shows. */
export function ManagementReportsView({ report, days, teacherId, batchId, teachers, classrooms }: { report: ManagementReportTable; days: DateWindow; teacherId: string; batchId: string; teachers: { id: string; name: string }[]; classrooms: { id: string; name: string; teacherId: string }[] }) {
  const router = useRouter(), [pending, start] = useTransition(), { cut, rest } = useFirst();
  const now = { kind: report.kind as string, days: String(days), teacher: teacherId, batch: batchId }, ask = (change: Partial<typeof now> & { format?: string }) => new URLSearchParams(Object.entries({ ...now, ...change }).filter((x): x is [string, string] => Boolean(x[1]))).toString();
  const go = (change: Partial<typeof now>) => start(() => router.push(`/management/reports?${ask(change)}`, { scroll: false })), file = (format: string) => `/api/management/reports?${ask({ format })}`;
  const rows = report.rows.map((row, i) => ({ row, i }));
  return (
    <div data-wide-report aria-busy={pending}>
      {pending && <div role="progressbar" aria-label="Updating" className="going fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-brand print:hidden" />}
      <div className="print:hidden">
        <PageHeader title="Reports" art={<RoadArt name="books" />} lead="Three small steps, and the file is yours." />
        <Step n={1}>What is the report about?</Step>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{KINDS.map(([kind, name, about]) => {
          const on = kind === report.kind;
          return <li key={kind}><Link href={`/management/reports?${ask({ kind })}`} scroll={false} aria-current={on ? "true" : undefined} className={cx("flex h-full items-start gap-3 rounded-2xl border p-4 transition-colors", on ? "border-brand bg-brand-soft" : "border-line bg-surface hover:bg-sunken")}><span className="min-w-0 flex-1"><span className="block font-semibold">{name}</span><span className={cx("block text-sm", !on && "text-muted")}>{about}</span></span>{on && <Check className="size-5 shrink-0 text-brand-strong" />}</Link></li>;
        })}</ul>
        <Step n={2} className="mt-8">Which days, and whose?</Step>
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <WindowSwitch days={days} basePath="/management/reports" extra={{ kind: now.kind, teacher: teacherId, batch: batchId }} />
          <Choose label="Teacher" value={teacherId} onChange={(teacher) => go({ teacher, batch: "" })} options={teachers} all="All teachers" className="sm:w-48!" />
          <Choose label="Class" value={batchId} onChange={(batch) => go({ batch })} options={teacherId ? classrooms.filter((c) => c.teacherId === teacherId) : classrooms} all="All classes" className="sm:w-52!" />
        </div>
      </div>
      <section>
        <Step n={3} className="print:hidden">Take it with you</Step>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="hidden print:block">{report.title}</h2><p className="num text-muted"><span className="print:hidden">{report.title}, </span>{report.subtitle.charAt(0).toLowerCase() + report.subtitle.slice(1)}</p></div>
          {rows.length > 0 && <div className="flex flex-wrap gap-2 print:hidden"><Button onClick={() => window.print()}><Printer />Print or save as PDF</Button><a href={file("excel")} className={buttonClass("secondary")}><ArrowDown />Excel</a><a href={file("csv")} className={buttonClass("secondary")}><ArrowDown />CSV</a></div>}</div>
        {rows.length ? <>
          <div className="print:hidden"><Preview headers={report.headers} rows={cut(rows)} />{rest(rows.length, "rows")}</div>
          {/* On paper every row is there, also the ones not opened on the screen. */}
          <div className="hidden print:block"><Preview headers={report.headers} rows={rows} /></div>
          <p className="num mt-3 text-sm text-muted">{plural(rows.length, "row")}</p>
        </> : <Empty title="Nothing for this choice">Take more days, or choose all teachers and classes.</Empty>}
      </section>
    </div>
  );
}
/** The page is done from top to bottom, and the numbers say so. */
const Step = ({ n, children, className }: { n: number; children: string; className?: string }) => <h2 className={cx("mb-4 flex items-center gap-3", className)}><span aria-hidden className="num grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-base text-brand-strong">{n}</span>{children}</h2>;
const Preview = ({ headers, rows }: { headers: string[]; rows: { row: ManagementReportTable["rows"][number]; i: number }[] }) => <TableWrap pin><thead><tr>{headers.map((h) => <th key={h} className={cx(th, "print:px-2 print:text-xs")}>{h}</th>)}</tr></thead><tbody>{rows.map(({ row, i }) => <tr key={i}>{row.map((cell, c) => <td key={c} className={cx(td, "print:px-2 print:py-1.5 print:text-xs", c === 0 ? "min-w-36 font-medium" : typeof cell === "string" && (cell.length > 40 ? "min-w-80 print:min-w-0" : cell.length > 14 && "min-w-40 print:min-w-0"), typeof cell === "number" && "num")}>{cell === null || cell === "" || cell === "—" ? <span className="text-sm text-muted">None</span> : String(cell)}</td>)}</tr>)}</tbody></TableWrap>;
