import type { Metadata } from "next";
import { TeacherExamIntelligenceDashboard } from "@/components/teacher-exam-intelligence";
import { Empty } from "@/components/ui";
import { roleLabel } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { examForStaff } from "@/server/exams";
import { examTeacherAnalytics } from "@/server/results";

export const metadata: Metadata = { title: "Results & Analytics" };

export default async function Results({ params }: PageProps<"/exams/[id]/results">) {
  const user = await requirePageUser("teacher", "admin");
  const { id } = await params;
  const exam = await examForStaff(id, user);
  const detail = await examTeacherAnalytics(exam);

  if (detail.summary.participantCount === 0) {
    return (
      <Empty title="No results yet">
        Results, teaching insights, and question analytics will appear here as students start and submit this exam.
      </Empty>
    );
  }

  return (
    <TeacherExamIntelligenceDashboard
      detail={detail}
      viewerName={user.name}
      viewerRoleLabel={roleLabel(user.role, "full")}
    />
  );
}
