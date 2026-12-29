import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { StudentProgressView } from "@/components/student-progress";
import { Empty, LinkButton, PageHeader } from "@/components/ui";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import { dayKey } from "@/lib/format";
import { can, seesInstitute } from "@/lib/rbac";
import { requirePagePermission } from "@/lib/session";
import { parseProgressParams } from "@/lib/student-progress";
import { teacherList } from "@/server/management";
import { trackStudents } from "@/server/track";

export const metadata: Metadata = { title: "Student progress" };

export default async function Students({ searchParams }: PageProps<"/students">) {
  const user = await requirePagePermission("reports:view:assigned", "reports:view:institute");
  const sp = await searchParams;
  await connectDb();

  const looks = seesInstitute(user);
  const helps = can(user, "announcements:official");
  const [teachers, tracked] = await Promise.all([
    looks ? teacherList() : Promise.resolve([]),
    looks
      ? cached("institute:students", 60_000, () => trackStudents(user))
      : cached(`teacher:students:${user.id}`, 30_000, () => trackStudents(user)),
  ]);

  const initial = parseProgressParams(
    sp,
    looks,
    new Set(teachers.map((t) => t.id)),
    tracked.classes,
  );

  return (
    <>
      <PageHeader
        title="Student progress"
        art={<RoadArt name="plant" />}
        lead="What each student has practised in Labs, the workbook and design practice. Open a name for their full report card."
      >
        {can(user, "certificates:manage") && (
          <LinkButton variant="secondary" href="/certificates">
            Certificates
          </LinkButton>
        )}
      </PageHeader>

      {!tracked.rows.length ? (
        <Empty title="No students yet">Share a class code, and everyone who joins shows up here.</Empty>
      ) : (
        <StudentProgressView
          rows={tracked.rows}
          classes={tracked.classes}
          teachers={teachers}
          initial={initial}
          looks={looks}
          helps={helps}
          today={dayKey(new Date())}
        />
      )}
    </>
  );
}
