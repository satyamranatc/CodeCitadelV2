import { NextResponse } from "next/server";
import { SlowDown } from "@/lib/action";
import { connectDb } from "@/lib/db";
import { deed, fault } from "@/lib/log";
import { buildCsv, buildExcelXml } from "@/lib/management-analytics";
import { rateLimit } from "@/lib/rate-limit";
import { AuthError, ForbiddenError, requirePermission } from "@/lib/session";
import { buildManagementReport, normalizeDays, REPORT_KINDS, type ReportKind } from "@/server/management-ops";

export async function GET(request: Request) {
  try {
    const user = await requirePermission("reports:view:institute");
    await connectDb();
    // Every report in both formats, three times over, still fits in an hour. Copying everything again and again doesn't.
    await rateLimit("mgmt-report", user.id, 40, 3600);
    const url = new URL(request.url);

    const rawKind = url.searchParams.get("kind") ?? "students";
    const kind: ReportKind = REPORT_KINDS.includes(rawKind as ReportKind) ? (rawKind as ReportKind) : "students";
    const format = url.searchParams.get("format") === "excel" ? "excel" : "csv";
    const days = normalizeDays(url.searchParams.get("days"), 30);
    const teacherId = url.searchParams.get("teacher") || undefined;
    const batchId = url.searchParams.get("batch") || undefined;

    const report = await buildManagementReport(user, kind, { days, teacherId, batchId });
    const safeName = report.filename.replace(/[^a-zA-Z0-9_-]/g, "");
    // The file leaves CodeCitadel with students' names in it, so The Architect can see who took it.
    const part = batchId ? " of one class" : teacherId ? " of one teacher" : "";
    await deed(user, `Downloaded the report “${report.title}”${part}, last ${days} days (${format === "excel" ? "Excel" : "CSV"}, ${report.rows.length} ${report.rows.length === 1 ? "row" : "rows"})`);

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
    if (err instanceof SlowDown) {
      return NextResponse.json({ error: err.message }, { status: 429, headers: { "Retry-After": String(err.wait) } });
    }
    await fault("management-report", err);
    return NextResponse.json({ error: "Could not generate report." }, { status: 500 });
  }
}
