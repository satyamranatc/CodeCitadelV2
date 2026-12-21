import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonRoom } from "@/components/courses";
import { ExternalLink } from "@/components/icons";
import { NotesBody } from "@/components/notes-body";
import { pageOfNotes } from "@/lib/courses";
import { connectDb } from "@/lib/db";
import { requirePageUser } from "@/lib/session";
import { lessonFor } from "@/server/courses";

export async function generateMetadata({ params }: PageProps<"/learn/[id]/[lesson]">): Promise<Metadata> { const user = await requirePageUser(), p = await params; await connectDb(); return { title: (await lessonFor(user, p.id, p.lesson))?.lesson.title ?? "Lesson" }; }
export default async function LessonPage({ params }: PageProps<"/learn/[id]/[lesson]">) {
  const user = await requirePageUser(), { id, lesson } = await params; await connectDb();
  const v = await lessonFor(user, id, lesson); if (!v) notFound();
  const blocks = pageOfNotes(v.lesson.notes);
  return (
    <LessonRoom key={lesson} view={v} isStudent={user.role === "student" || user.role === "tester" || user.role === "fellowship"}>
      {blocks.length > 0 && <article aria-label="Notes" className="mt-9"><NotesBody blocks={blocks} art={v.course.art} flush /></article>}
      {v.lesson.links.length > 0 && <section className="mt-10"><h2 className="mb-2 text-xl">Helpful links</h2><ul>{v.lesson.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-2 font-medium text-brand-strong hover:underline"><ExternalLink aria-hidden className="size-4 shrink-0" /><span className="min-w-0 truncate">{l.label || l.url.replace(/^https?:\/\/(www\.)?/, "")}</span></a></li>)}</ul></section>}
    </LessonRoom>
  );
}
