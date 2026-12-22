import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ChapterRoom } from "@/components/speaking-course";
import { COURSES, find, isCourse, isOpen, keyOf } from "@/lib/speaking";
import { isStaffRole } from "@/lib/rbac";
import { passedOf, progressOf } from "@/server/speaking";
import { coachUser } from "../../open";

type Props = { params: Promise<{ course: string; id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { course, id } = await params; return { title: (isCourse(course) && find(course, id)?.chapter.title) || "Communication" }; }

export default async function ChapterPage({ params }: Props) {
  const { course, id } = await params, f = isCourse(course) ? find(course, id) : null; if (!isCourse(course) || !f) notFound();
  const { user, closed } = await coachUser(); if (closed) return closed;
  const doc = await progressOf(user.id), passed = passedOf(doc), key = keyOf(course, id);
  if (!isStaffRole(user.role) && !isOpen(course, id, passed)) redirect(`/communication/${course}`);
  const all = COURSES[course].levels.flatMap((l) => l.chapters), next = all[all.indexOf(f.chapter) + 1], p = doc?.at?.[key];
  return <ChapterRoom key={key} view={{ course, courseTitle: COURSES[course].title, level: f.level, chapter: f.chapter, place: p ? { hits: p.hits, asked: p.asked, goal: p.goal, ask: p.ask, again: p.again, tries: p.tries, n: p.n, subject: p.subject } : null, passed: passed.has(key), next: next ? { id: next.id, title: next.title } : null }} />;
}
