import type { Metadata } from "next";
import { AddLecture, Lectures } from "@/components/lectures";
import { Empty, Meter } from "@/components/ui";
import { isLearnerRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { classForPage } from "@/server/classes";
import { inExam } from "@/server/community";
import { lecturesFor, syllabusSectionsFor } from "@/server/lectures";

export const metadata: Metadata = { title: "Lectures" };

/** The same lectures, for one class, with how much of its syllabus they cover. */
export default async function ClassLecturesPage({ params }: PageProps<"/classes/[id]/lectures">) {
  const [user, { id }] = await Promise.all([requirePageUser(), params]), { batch, canTeach } = await classForPage(id, user), student = isLearnerRole(user.role);
  if (await inExam(user)) return <Empty title="Lectures are closed during your exam">They open again as soon as you submit.</Empty>;
  const one = { id, name: batch.name }, [{ list }, sections] = await Promise.all([lecturesFor(user, one), syllabusSectionsFor([{ id, ...(batch.subjectId && { subjectId: batch.subjectId }) }])]);
  const topics = new Set((sections[id] ?? []).flatMap((s) => s.topics)), covered = new Set(list.flatMap((l) => l.tags).filter((t) => topics.has(t))).size, add = canTeach && <AddLecture classes={[one]} sections={sections} />;
  if (!list.length) return <Empty title="No lectures yet" action={add}>{student ? "When your teacher adds a video of a class, it shows up here." : "Add the video of a class, and tick the topics it covered."}</Empty>;
  return (
    <>
      {(add || covered > 0) && <div className="mb-6 flex flex-wrap items-center gap-x-8 gap-y-4">{covered > 0 && <div className="min-w-0 flex-1 basis-64"><p className="mb-2 flex justify-between gap-3 text-sm"><span className="font-medium">Syllabus on video</span><span className="num text-muted">{covered} of {topics.size} topics</span></p><Meter value={(covered / topics.size) * 100} label={`${covered} of ${topics.size} topics have a video`} /></div>}{add && <div className="ml-auto">{add}</div>}</div>}
      <Lectures list={list} student={student} sections={sections} oneClass />
    </>
  );
}
