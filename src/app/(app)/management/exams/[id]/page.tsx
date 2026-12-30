import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ManagementExamDetailView } from "@/components/management/exam-detail-view";
import { isManagementRole, roleLabel } from "@/lib/rbac";
import { requirePagePermission } from "@/lib/session";
import { getManagementExamDetail } from "@/server/management-ops";

export const metadata: Metadata = { title: "Exam Report Card · Academic Management" };

export default async function ManagementExamDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePagePermission("reports:view:institute");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const detail = await getManagementExamDetail(user, id);
  if (!detail) notFound();

  const isShared = sp.shared === "1";
  const sharedBy = typeof sp.by === "string" ? sp.by.trim().slice(0, 40) : undefined;
  const showWelcome = isShared && (isManagementRole(user.role) || user.role === "admin");

  return (
    <ManagementExamDetailView
      detail={detail}
      viewerName={user.name}
      viewerRoleLabel={roleLabel(user.role, "full")}
      showWelcome={showWelcome}
      sharedBy={sharedBy}
    />
  );
}
