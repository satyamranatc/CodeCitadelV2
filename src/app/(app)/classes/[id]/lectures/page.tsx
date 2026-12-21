import type { Metadata } from "next";
import { AddLectureButton, Lectures } from "@/components/lectures";
import { Empty } from "@/components/ui";
import { isLearnerRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { classForPage } from "@/server/classes";
import { inExam } from "@/server/community";
import { lecturesFor } from "@/server/lectures";

export const metadata: Metadata = { title: "Lectures" };

/** Udemy-style day-by-day unlisted YouTube lectures inside a classroom tab. */
export default async function ClassLecturesPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  const student = isLearnerRole(user.role);
  const canAdd = canTeach && (user.role === "teacher" || user.role === "admin");

  if (await inExam(user)) {
    return <Empty title="Lectures are closed during your exam">They open again as soon as you submit.</Empty>;
  }

  const { list } = await lecturesFor(user);
  const shown = list.filter((l) => l.classId === id);

  return (
    <div className="space-y-5">
      {canAdd && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Add unlisted YouTube lectures day by day as {batch.name} proceeds.</p>
          <AddLectureButton classes={[{ id, name: batch.name }]} defaultClassId={id} />
        </div>
      )}
      {shown.length ? (
        <Lectures key={id} list={shown} student={student} />
      ) : (
        <Empty
          title="No lectures yet"
          action={canAdd ? <AddLectureButton classes={[{ id, name: batch.name }]} defaultClassId={id} /> : undefined}
        >
          {student
            ? "When your teacher adds a day's lecture video for this class, it shows up here."
            : "Add today's unlisted YouTube lecture video above and students can watch it right here."}
        </Empty>
      )}
    </div>
  );
}
