import type { Metadata } from "next";
import { Tabs } from "@/components/client";
import { Lectures } from "@/components/lectures";
import { RoadArt } from "@/components/roadmap-art";
import { Choices, Empty, LinkButton, PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { EXAM_TABS } from "@/lib/nav";
import { requirePageUser } from "@/lib/session";
import { lecturesFor } from "@/server/lectures";
import { inExam } from "@/server/community";
export const metadata: Metadata = { title: "Lectures" };

/** Every recording and lecture of somebody's classes in one place. */
export default async function LecturesPage({ searchParams }: PageProps<"/exams/lectures">) {
  const user = await requirePageUser(); await connectDb();
  const student = user.role === "student", top = <><PageHeader title="Lectures" art={<RoadArt name="browser" />} lead={student ? "Missed a class, or want to see it again? Everything your teachers recorded is here." : "Everything recorded for your classes, and how many have watched it."} /><Tabs items={EXAM_TABS} /></>;
  if (await inExam(user)) return <>{top}<Empty title="Lectures are closed during your exam">They open again as soon as you submit.</Empty></>;
  const { classes, list } = await lecturesFor(user), want = (await searchParams).class, on = classes.find((c) => c.id === want)?.id ?? "", shown = on ? list.filter((l) => l.classId === on) : list;
  return <>{top}
    {classes.length > 1 && <div className="mb-6"><Choices label="Class" items={[{ href: "/exams/lectures", on: !on, label: "All classes" }, ...classes.map((c) => ({ href: `/exams/lectures?class=${c.id}`, on: c.id === on, label: <>{c.name}<span className="num ml-2 text-sm font-normal text-muted">{c.count}</span></> }))]} /></div>}
    {shown.length ? <Lectures key={on} list={shown} student={student} /> : <Empty title="No lectures yet" action={!student && <LinkButton href="/classes">Open a class</LinkButton>}>{student ? "When a teacher adds the recording of a class, it shows up here." : "Open a class, go to Syllabus and add the recording to a class you have taught. It shows up here too."}</Empty>}
  </>;
}
