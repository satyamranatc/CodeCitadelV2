import type { Metadata } from "next";
import { AttendanceSheet, SheetChoices } from "@/components/attendance-sheet";
import { FileButtons } from "@/components/file-buttons";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { cx, Empty, LinkButton, PageHeader } from "@/components/ui";
import { addMonths, isMonth, monthName, monthOf, sheetUrl } from "@/lib/attendance-sheet";
import { connectDb } from "@/lib/db";
import { dayKey } from "@/lib/format";
import { requirePagePermission } from "@/lib/session";
import { attendanceSheets, sheetClasses } from "@/server/attendance-sheet";
import { teacherList } from "@/server/management";
export const metadata: Metadata = { title: "Attendance sheet" };

/** The whole institute's month laid out like its spreadsheet, to look at or to download. It only reads. */
export default async function MonthPage({ searchParams }: PageProps<"/attendance/sheet">) {
  const user = await requirePagePermission("reports:view:institute"); await connectDb();
  const sp = await searchParams, one = (k: string) => { const v = sp[k]; return typeof v === "string" ? v : ""; }, today = dayKey(new Date()), current = monthOf(today), asked = one("month");
  const month = isMonth(asked) && asked <= current ? asked : current, [teachers, all] = await Promise.all([teacherList(), sheetClasses(user)]);
  // A teacher or class that is gone falls back to everyone, as on the attendance page.
  const teacher = teachers.find((t) => t.id === one("teacher"))?.id ?? "", taught = all.filter((c) => !teacher || String(c.teacherId) === teacher), cls = taught.some((c) => String(c._id) === one("class")) ? one("class") : "", view = { month, teacher, cls };
  const [sheet] = await attendanceSheets(cls ? taught.filter((c) => String(c._id) === cls) : taught, month), any = Boolean(sheet?.classes.length);
  const arrow = (to: string, label: string, Icon: typeof ChevronLeft, open: boolean) => { const box = "grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface"; return open ? <Link scroll={false} href={sheetUrl({ ...view, month: to })} aria-label={label} className={cx(box, "transition-[background-color,scale] hover:bg-sunken active:scale-95")}><Icon className="size-5" /></Link> : <span aria-hidden className={cx(box, "opacity-40")}><Icon className="size-5" /></span>; };
  return (
    <>
      <PageHeader title="Attendance sheet" art={<RoadArt name="table" />} lead="A month at a glance, laid out like your spreadsheet."><LinkButton variant="quiet" href="/attendance">Back to attendance</LinkButton></PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-3">{arrow(addMonths(month, -1), "Earlier month", ChevronLeft, month > "2024-01")}<h2 className="min-w-36 text-center" aria-live="polite">{monthName(month)}</h2>{arrow(addMonths(month, 1), "Later month", ChevronRight, month < current)}</div>
        <SheetChoices view={view} teachers={teachers.map(({ id, name }) => ({ id, name }))} classes={taught.map((c) => ({ id: String(c._id), name: c.name })).sort((a, b) => a.name.localeCompare(b.name))} />
        {any && <FileButtons month={month} teacher={teacher} cls={cls} />}
      </div>
      {any ? <AttendanceSheet key={`${month}${teacher}${cls}`} sheet={sheet!} today={today} /> : <Empty title={`No attendance in ${monthName(month)}`}>Choose another month, or show all teachers and classes.</Empty>}
    </>
  );
}
