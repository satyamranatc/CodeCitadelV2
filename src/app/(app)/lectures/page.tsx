import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AddLecture, Lectures } from "@/components/lectures";
import { RoadArt } from "@/components/roadmap-art";
import { Choices, Empty, PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { isLearnerRole } from "@/lib/rbac";
import { requirePageUser } from "@/lib/session";
import { inExam } from "@/server/community";
import { lecturesFor, syllabusSectionsFor } from "@/server/lectures";

export const metadata: Metadata = { title: "Lectures" };

/** The recordings and videos of every class somebody is in. */
export default async function LecturesPage({ searchParams }: PageProps<"/lectures">) {
  const user = await requirePageUser(), student = isLearnerRole(user.role), teaches = user.role === "teacher" || user.role === "admin";
  if (!student && !teaches) redirect("/dashboard");
  await connectDb();
  const art = <RoadArt name="browser" />;
  if (await inExam(user)) return <><PageHeader title="Lectures" art={art} /><Empty title="Lectures are closed during your exam">They open again as soon as you submit.</Empty></>;
  const [{ classes, allClasses, list }, sp] = await Promise.all([lecturesFor(user), searchParams]), on = classes.find((c) => c.id === sp.class)?.id ?? "", shown = on ? list.filter((l) => l.classId === on) : list;
  const sections = teaches ? await syllabusSectionsFor(allClasses) : {}, names = allClasses.map(({ id, name }) => ({ id, name }));
  return (
    <>
      <PageHeader title="Lectures" art={art} lead={student ? "Missed a class, or want to hear it again? Everything your teachers share is here." : "Recordings and videos for your classes, day by day."}>{teaches && <AddLecture classes={names} sections={sections} {...(on && { first: on })} />}</PageHeader>
      {classes.length > 1 && <div className="mb-6"><Choices label="Class" items={[{ href: "/lectures", on: !on, label: "All classes" }, ...classes.map((c) => ({ href: `/lectures?class=${c.id}`, on: c.id === on, label: <>{c.name}<span className="num ml-2 text-sm font-normal text-muted">{c.count}</span></> }))]} /></div>}
      {shown.length ? <Lectures key={on} list={shown} student={student} sections={sections} oneClass={classes.length === 1 || Boolean(on)} /> : <Empty title="No lectures yet">{student ? "When your teacher adds a video of a class, it shows up here." : names.length ? "Add the video of a class, and its students can watch it here." : "Once you have a class, its lectures live here."}</Empty>}
    </>
  );
}
