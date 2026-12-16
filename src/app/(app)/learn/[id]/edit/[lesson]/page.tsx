import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonEditor } from "@/components/lesson-editor";
import Link from "@/components/link";
import { groqConfigured } from "@/lib/ai";
import { connectDb } from "@/lib/db";
import { requirePageUser } from "@/lib/session";
import { lessonFor } from "@/server/courses";
export const metadata: Metadata = { title: "Edit lesson" };
/** Drafting notes with AI can take a while. */
export const maxDuration = 60;

export default async function EditLesson({ params }: PageProps<"/learn/[id]/edit/[lesson]">) {
  const user = await requirePageUser(), { id, lesson } = await params; await connectDb();
  const v = await lessonFor(user, id, lesson); if (!v?.course.canEdit) notFound();
  const { seconds: _, ...l } = v.lesson;
  return <><p className="mb-1 max-lg:hidden"><Link href={`/learn/${id}/edit`} className="font-medium text-brand-strong hover:underline">{v.course.title}</Link></p><LessonEditor key={lesson} course={id} art={v.course.art} lesson={l} sections={v.course.sections.map((s) => s.name)} hasAi={groqConfigured()} /></>;
}
