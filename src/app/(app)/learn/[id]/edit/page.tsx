import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AddLessons, CourseDetails, DeleteCourse, EditLessons, PublishCourse } from "@/components/courses";
import { Badge, LinkButton, Panel } from "@/components/ui";
import { TOPICS } from "@/lib/courses";
import { connectDb } from "@/lib/db";
import { requirePageUser } from "@/lib/session";
import { courseFor, topicNames } from "@/server/courses";
export const metadata: Metadata = { title: "Edit course" };

export default async function EditCourse({ params }: PageProps<"/learn/[id]/edit">) {
  const user = await requirePageUser(), { id } = await params; await connectDb();
  const c = await courseFor(user, id); if (!c?.canEdit) notFound();
  const topics = await topicNames(TOPICS), first = { topic: c.topic, title: c.title, summary: c.summary, level: c.level, art: c.art, learn: c.learn };
  return (
    <>
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4"><div className="min-w-0"><h1 className="text-3xl break-words">{c.title}</h1><p className="mt-1.5">{c.published ? <Badge tone="brand">Every student can see it</Badge> : <Badge tone="warn">Draft, hidden from students</Badge>}</p></div><div className="flex gap-2"><LinkButton variant="secondary" href={`/learn/${id}`}>View</LinkButton><PublishCourse id={id} on={c.published} /></div></header>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <section className="space-y-5"><h2>Lessons</h2><AddLessons id={id} sections={c.sections.map((s) => s.name)} /><EditLessons id={id} sections={c.sections} /></section>
        <section><h2 className="mb-5">About the course</h2><Panel><CourseDetails key={JSON.stringify(first)} id={id} first={first} topics={topics} /></Panel><div className="mt-6"><DeleteCourse id={id} title={c.title} /></div></section>
      </div>
    </>
  );
}
