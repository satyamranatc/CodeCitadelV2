import type { Metadata } from "next";
import { AddLecture, Lectures, PlaylistCopyPaste } from "@/components/lectures";
import { Empty, Meter } from "@/components/ui";
import { isLearnerRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { classForPage, listClasses } from "@/server/classes";
import { inExam } from "@/server/community";
import { lecturesFor, syllabusSectionsFor } from "@/server/lectures";

export const metadata: Metadata = { title: "Lectures" };

/** The same lectures, for one class, with how much of its syllabus they cover. */
export default async function ClassLecturesPage({ params }: PageProps<"/classes/[id]/lectures">) {
  const [user, { id }] = await Promise.all([requirePageUser(), params]);
  const { batch, canTeach } = await classForPage(id, user);
  const student = isLearnerRole(user.role);
  if (await inExam(user)) return <Empty title="Lectures are closed during your exam">They open again as soon as you submit.</Empty>;

  const one = { id, name: batch.name };
  const [{ list }, sections, teachableClasses] = await Promise.all([
    lecturesFor(user, one),
    syllabusSectionsFor([{ id, ...(batch.subjectId && { subjectId: batch.subjectId }) }]),
    canTeach ? listClasses(user) : Promise.resolve([]),
  ]);

  const otherClasses = teachableClasses
    .filter((c) => c.id !== id)
    .map((c) => ({ id: c.id, name: c.name }));

  const topics = new Set((sections[id] ?? []).flatMap((s) => s.topics));
  const covered = new Set(list.flatMap((l) => l.tags).filter((t) => topics.has(t))).size;
  const actions = canTeach && (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <PlaylistCopyPaste
        classId={id}
        className={batch.name}
        lectureCount={list.length}
        otherClasses={otherClasses}
      />
      <AddLecture classes={[one]} sections={sections} />
    </div>
  );

  if (!list.length) {
    return (
      <Empty title="No lectures yet" action={actions}>
        {student
          ? "When your teacher adds a video of a class, it shows up here."
          : "Add the video of a class, tick the topics it covered, or paste a lecture playlist copied from another classroom."}
      </Empty>
    );
  }

  return (
    <>
      {(actions || covered > 0) && (
        <div className="mb-6 flex flex-wrap items-center gap-x-8 gap-y-4">
          {covered > 0 && (
            <div className="min-w-0 flex-1 basis-64">
              <p className="mb-2 flex justify-between gap-3 text-sm">
                <span className="font-medium">Syllabus on video</span>
                <span className="num text-muted">
                  {covered} of {topics.size} topics
                </span>
              </p>
              <Meter value={(covered / topics.size) * 100} label={`${covered} of ${topics.size} topics have a video`} />
            </div>
          )}
          {actions && <div className="ml-auto">{actions}</div>}
        </div>
      )}
      <Lectures list={list} student={student} sections={sections} oneClass />
    </>
  );
}
