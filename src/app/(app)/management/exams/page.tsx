import type { Metadata } from "next";
import { ManagementExamsView } from "@/components/management/exams-view";
import { LinkButton } from "@/components/ui";
import { requirePagePermission } from "@/lib/session";
import { getManagementExams } from "@/server/management-ops";

export const metadata: Metadata = { title: "Exams · Academic Management" };

export default async function ManagementExamsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requirePagePermission("reports:view:institute");
  const sp = await searchParams;
  const data = await getManagementExams(user);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="text-xs font-medium tracking-wider text-teal-700 uppercase dark:text-teal-400">
            Academic Operations
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Exams &amp; Report Cards</h1>
          <p className="mt-1 text-sm text-muted">
            Inspect recent institute exams by teacher, subject, or classroom, and drill into every student&rsquo;s exam report card.
          </p>
        </div>
        <LinkButton href="/management/reports?kind=exams" variant="secondary" size="sm">
          Export exam report
        </LinkButton>
      </header>

      <ManagementExamsView
        exams={data.exams}
        teachers={data.teachers}
        subjects={data.subjects}
        classrooms={data.classrooms}
        nowMs={data.generatedAt}
        initialTeacher={typeof sp.teacher === "string" ? sp.teacher : ""}
        initialSubject={typeof sp.subject === "string" ? sp.subject : ""}
        initialBatch={typeof sp.batch === "string" ? sp.batch : ""}
      />
    </div>
  );
}
