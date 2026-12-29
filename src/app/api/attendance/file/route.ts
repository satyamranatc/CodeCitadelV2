import Papa from "papaparse";
import { api, UserError } from "@/lib/action";
import { csvRows, isMonth } from "@/lib/attendance-sheet";
import { attendanceWorkbook } from "@/lib/attendance-xlsx";
import { rateLimit } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";
import { attendanceSheets, sheetClasses } from "@/server/attendance-sheet";

/**
 * Attendance as a file. `as` is xlsx or csv, `month` is 2026-12, and `teacher` and `class` narrow it. One class without a month gives every month, each on its own tab.
 * Whose classes are in it comes from the sign-in, never from the address: management gets the institute, a teacher only their own classes.
 */
export async function GET(req: Request) {
  let made: { body: BodyInit; type: string; name: string } | null = null;
  const refused = await api(async () => {
    const user = await requireUser("admin", "management", "management_plus", "teacher"), q = new URL(req.url).searchParams, month = q.get("month"), cls = q.get("class") ?? "", csv = q.get("as") === "csv";
    if (month ? !isMonth(month) : !cls || csv) throw new UserError("Choose a month.");
    await rateLimit("attendance-file", user.id, 40, 600);
    const classes = await sheetClasses(user, { teacher: q.get("teacher") ?? "", cls }), months = await attendanceSheets(classes, month);
    if (!months.some((m) => m.classes.length)) throw new UserError("There is no attendance to download for this choice.");
    const name = [cls && classes[0]!.name, "attendance", month].filter(Boolean).join(" ").toLowerCase().replace(/[^a-z\d]+/g, "-").replace(/^-|-$/g, "");
    // A spreadsheet runs a cell that starts with = + - @ as a formula. A leading quote keeps a student's name as text.
    made = csv ? { body: "\ufeff" + Papa.unparse(csvRows(months[0]!), { escapeFormulae: true }), type: "text/csv; charset=utf-8", name: `${name}.csv` }
      : { body: new Uint8Array(attendanceWorkbook(months)), type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", name: `${name}.xlsx` };
  });
  const file = made as { body: BodyInit; type: string; name: string } | null;
  return file ? new Response(file.body, { headers: { "Content-Type": file.type, "Content-Disposition": `attachment; filename="${file.name}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } }) : refused;
}
