import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PathRoom } from "@/components/path/room";
import { openLabs } from "@/server/labs";
import { pathOf, roomOf } from "@/server/path";
export async function generateMetadata({ params }: PageProps<"/course/[course]/[chapter]">): Promise<Metadata> { const { course, chapter } = await params, p = pathOf(course); return { title: p?.levels.flatMap((l) => l.chapters).find((c) => c.slug === chapter)?.title ?? p?.name ?? "Course" }; }

/** A chapter has the whole window, without the menu. */
export default async function Chapter({ params, searchParams }: PageProps<"/course/[course]/[chapter]">) {
  const { course, chapter } = await params, p = pathOf(course);
  if (!p) notFound();
  const user = await openLabs(); if (!user) redirect(`/course/${p.id}`);
  const v = await roomOf(user, p, chapter), from = Number((await searchParams).step);
  if (!v) notFound();
  if (v === "closed") redirect(`/course/${p.id}`);
  return <PathRoom key={chapter} v={v} from={Number.isInteger(from) && from > 0 ? from : 0} />;
}
