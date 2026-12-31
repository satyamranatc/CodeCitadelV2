import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DataRoom } from "@/components/data-room";
import { groqConfigured } from "@/lib/ai";
import { isTrack, trackHref, TRACKS } from "@/lib/data-lab";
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
  // Questions that were under pandas or Matplotlib keep working from old links, and JavaScript lives at an address of its own.
  if (found.track !== track || found.track === "javascript") { if (isTrack(track)) notFound(); redirect(`${trackHref(found.track)}/${id}`); }
  const user = await openLabs(), key = `data:${id}`, set = await isHomework(user, key);
  if (!set && (await isLocked(user))) redirect(`/data-lab/${track}`);
  const [view, strip] = await Promise.all([openDataTask(user, found.track, id, Boolean(set)), set ? homeworkStrip(user, key) : null]);
  if (!view) notFound();
  if (view === "closed") redirect(`/data-lab/${track}`);
  return <HomeworkRoom strip={strip}><DataRoom key={id} view={view} hasAi={groqConfigured()} /></HomeworkRoom>;
}
