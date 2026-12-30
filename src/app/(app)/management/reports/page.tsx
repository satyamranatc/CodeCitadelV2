import type { Metadata } from "next";
import { ManagementReportsView } from "@/components/management/reports-view";
import { requirePagePermission } from "@/lib/session";
import {
  buildManagementReport,
  getManagementStudents,
  normalizeDays,
  REPORT_KINDS,
  type ReportKind,
} from "@/server/management-ops";

export const metadata: Metadata = { title: "Reports · Academic Management" };

export default async function ManagementReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePagePermission("reports:view:institute");
  const sp = await searchParams;
  const days = normalizeDays(sp.days, 30);
  const rawKind = typeof sp.kind === "string" ? sp.kind : "students";
  const kind: ReportKind = REPORT_KINDS.includes(rawKind as ReportKind) ? (rawKind as ReportKind) : "students";
  const teacherId = typeof sp.teacher === "string" ? sp.teacher : "";
  const batchId = typeof sp.batch === "string" ? sp.batch : "";

  const [report, meta] = await Promise.all([
    buildManagementReport(user, kind, {
      days,
      teacherId: teacherId || undefined,
      batchId: batchId || undefined,
    }),
    getManagementStudents(user, days),
  ]);

  return (
    <ManagementReportsView
      report={report}
      days={days}
      teacherId={teacherId}
      batchId={batchId}
      teachers={meta.teachers}
      classrooms={meta.classrooms}
    />
  );
}
