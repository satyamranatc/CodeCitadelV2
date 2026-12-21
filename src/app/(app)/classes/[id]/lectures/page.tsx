import type { Metadata } from "next";
import { AddLectureButton, Lectures } from "@/components/lectures";
import { Empty, Meter, Panel } from "@/components/ui";
import { isLearnerRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { classForPage } from "@/server/classes";
import { inExam } from "@/server/community";
import { lecturesFor, syllabusSectionsFor } from "@/server/lectures";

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

  const [{ list }, syllabusSections] = await Promise.all([
    lecturesFor(user),
    syllabusSectionsFor(id, batch.subjectId),
  ]);
  const shown = list.filter((l) => l.classId === id);

  const allTopics = new Set(syllabusSections.flatMap((s) => s.topics));
  const coveredTopics = new Set(shown.flatMap((l) => l.tags).filter((t) => allTopics.has(t)));
  const totalTopics = allTopics.size;
  const coveragePct = totalTopics ? Math.round((coveredTopics.size / totalTopics) * 100) : 0;

  return (
    <div className="space-y-5">
      {canAdd && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Add unlisted YouTube lectures day by day and tick the syllabus topics covered in {batch.name}.</p>
          <AddLectureButton classes={[{ id, name: batch.name }]} defaultClassId={id} syllabusSections={syllabusSections} />
        </div>
      )}
      {totalTopics > 0 && shown.length > 0 && (
        <Panel className="p-4 sm:p-5">
          <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">Syllabus topics covered across lectures</span>
            <span className="num text-muted">
              {coveredTopics.size} of {totalTopics} topics ({coveragePct}%)
            </span>
          </div>
          <Meter value={coveragePct} label={`${coveragePct}% of syllabus covered`} />
        </Panel>
      )}
      {shown.length ? (
        <Lectures key={id} list={shown} student={student} syllabusSections={syllabusSections} />
      ) : (
        <Empty
          title="No lectures yet"
          action={canAdd ? <AddLectureButton classes={[{ id, name: batch.name }]} defaultClassId={id} syllabusSections={syllabusSections} /> : undefined}
        >
          {student
            ? "When your teacher adds a day's lecture video for this class, it shows up here."
            : "Add today's unlisted YouTube lecture video above and tick the syllabus topics you taught."}
        </Empty>
      )}
    </div>
  );
}
