import { NextResponse } from "next/server";
import { buildCsv, buildExcelXml } from "@/lib/management-analytics";
import { AuthError, ForbiddenError, requirePermission } from "@/lib/session";
import { buildManagementReport, normalizeDays, REPORT_KINDS, type ReportKind } from "@/server/management-ops";

export async function GET(request: Request) {
  try {
    const user = await requirePermission("reports:view:institute");
    const url = new URL(request.url);

    const rawKind = url.searchParams.get("kind") ?? "students";
    const kind: ReportKind = REPORT_KINDS.includes(rawKind as ReportKind) ? (rawKind as ReportKind) : "students";
    const format = url.searchParams.get("format") === "excel" ? "excel" : "csv";
    const days = normalizeDays(url.searchParams.get("days"), 30);
    const teacherId = url.searchParams.get("teacher") || undefined;
    const batchId = url.searchParams.get("batch") || undefined;

    const report = await buildManagementReport(user, kind, { days, teacherId, batchId });
    const safeName = report.filename.replace(/[^a-zA-Z0-9_-]/g, "");

    if (format === "excel") {
      const xml = buildExcelXml(report.title, report.headers, report.rows);
      return new NextResponse(xml, {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.ms-excel; charset=utf-8",
          "Content-Disposition": `attachment; filename="${safeName}.xls"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const csv = buildCsv(report.headers, report.rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeName}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    return NextResponse.json({ error: "Could not generate report." }, { status: 500 });
  }
}
