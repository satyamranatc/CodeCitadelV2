import type { Metadata } from "next";
import { ManagementAttendance } from "@/components/management-dashboard";
import { connectDb } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
export const metadata: Metadata = { title: "Attendance" };

export default async function InstituteAttendance({ searchParams }: PageProps<"/attendance">) {
  await requirePagePermission("reports:view:institute"); await connectDb();
  const { teacher } = await searchParams;
  return <ManagementAttendance teacher={typeof teacher === "string" ? teacher : ""} />;
}
