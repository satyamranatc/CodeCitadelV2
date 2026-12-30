import type { Metadata } from "next";
import { PerformanceAnalyticsView, type PerfTab } from "@/components/management/performance-view";
import { requirePagePermission } from "@/lib/session";
import { getManagementPerformance, normalizeDays } from "@/server/management-ops";

export const metadata: Metadata = { title: "Performance Analytics · Academic Management" };

const VALID_TABS: PerfTab[] = ["attendance", "hours", "assessments", "progress"];

export default async function ManagementPerformancePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePagePermission("reports:view:institute");
  const sp = await searchParams;
  const days = normalizeDays(sp.days, 30);
  const rawTab = typeof sp.tab === "string" ? sp.tab : "attendance";
  const activeTab: PerfTab = VALID_TABS.includes(rawTab as PerfTab) ? (rawTab as PerfTab) : "attendance";

  const data = await getManagementPerformance(user, {
    days,
    teacherId: typeof sp.teacher === "string" && sp.teacher ? sp.teacher : undefined,
    batchId: typeof sp.batch === "string" && sp.batch ? sp.batch : undefined,
    subjectId: typeof sp.subject === "string" && sp.subject ? sp.subject : undefined,
    studentId: typeof sp.student === "string" && sp.student ? sp.student : undefined,
  });

  return <PerformanceAnalyticsView data={data} activeTab={activeTab} />;
}
