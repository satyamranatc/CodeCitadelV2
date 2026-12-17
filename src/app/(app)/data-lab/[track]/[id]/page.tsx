import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DataRoom } from "@/components/data-room";
import { groqConfigured } from "@/lib/ai";
import { isTrack, TRACKS } from "@/lib/data-lab";
import { findTask, openDataTask } from "@/server/data-lab";
import { HomeworkRoom } from "@/components/homework";
import { homeworkStrip, isHomework } from "@/server/homework";
import { openLabs } from "@/server/labs";
import { isLocked } from "@/server/unlock";

export async function generateMetadata({ params }: PageProps<"/data-lab/[track]/[id]">): Promise<Metadata> {
  const found = findTask((await params).id);
  return { title: found ? `${found.task.title}, ${TRACKS[found.track].name}` : "Data labs" };
}
export default async function DataTaskPage({ params }: PageProps<"/data-lab/[track]/[id]">) {
  const { track, id } = await params, found = findTask(id);
  if (!found) notFound();
  // Questions that were under pandas or Matplotlib keep working from old links.
  if (found.track !== track) { if (isTrack(track)) notFound(); redirect(`/data-lab/${found.track}/${id}`); }
  const user = await openLabs(), key = `data:${id}`, set = user && (await isHomework(user, key));
  if (!user || (!set && (await isLocked(user)))) redirect(`/data-lab/${track}`);
  const [view, strip] = await Promise.all([openDataTask(user, found.track, id, Boolean(set)), set ? homeworkStrip(user, key) : null]);
  if (!view) notFound();
  if (view === "closed") redirect(`/data-lab/${track}`);
  return <HomeworkRoom strip={strip}><DataRoom key={id} view={view} hasAi={groqConfigured()} /></HomeworkRoom>;
}
