import type { Metadata } from "next";
import { FullReport } from "@/components/full-report";
import { PrintButton } from "@/components/print-button";
import { RoadArt } from "@/components/roadmap-art";
import { PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { requirePageUser } from "@/lib/session";
export const metadata: Metadata = { title: "Report card" };

export default async function ReportCard({ searchParams }: PageProps<"/results">) {
  const user = await requirePageUser("student"), { subject } = await searchParams;
  await connectDb();
  return <><PageHeader title="Report card" art={<RoadArt name="chart" />}><PrintButton /></PageHeader><FullReport student={user} own subject={typeof subject === "string" ? subject : undefined} base="/results" /></>;
}
