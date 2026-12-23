import type { Metadata } from "next";
import { ManagementAttendance } from "@/components/management-attendance";
import { readView } from "@/lib/attendance-view";
import { connectDb } from "@/lib/db";
import { dayKey } from "@/lib/format";
import { requirePagePermission } from "@/lib/session";
export const metadata: Metadata = { title: "Attendance" };

export default async function InstituteAttendance({ searchParams }: PageProps<"/attendance">) {
  await requirePagePermission("reports:view:institute"); await connectDb();
  const today = dayKey(new Date());
  return <ManagementAttendance view={readView(await searchParams, today)} today={today} />;
}
