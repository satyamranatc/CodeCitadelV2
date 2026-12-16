import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DataLabWorkspace } from "@/components/data-lab-workspace";
import { isDataTrack, taskById, TRACKS } from "@/lib/data-lab";
import { openDataTask } from "@/server/data-lab";
import { openLabs } from "@/server/labs";
import { isLocked } from "@/server/unlock";

export async function generateMetadata({ params }: PageProps<"/data-lab/[track]/[id]">): Promise<Metadata> {
  const { track, id } = await params;
  const t = taskById(id);
  if (!t || !isDataTrack(track)) return { title: "Data Lab" };
  return { title: `${t.title} · ${TRACKS[track].name}` };
}

export default async function DataTaskPage({ params }: PageProps<"/data-lab/[track]/[id]">) {
  const { track, id } = await params;
  if (!isDataTrack(track)) notFound();

  const user = await openLabs();
  if (!user || (await isLocked(user))) redirect(`/data-lab/${track}`);

  const data = await openDataTask(user, track, id);
  if (!data) notFound();
  if (data === "closed") redirect(`/data-lab/${track}`);

  return (
    <DataLabWorkspace
      key={id}
      task={data.task}
      initialCode={data.code}
      initialSolved={data.solved}
      trackPoints={data.trackPoints}
      trackMaxPoints={data.trackMaxPoints}
      levelLeftToUnlock={data.levelLeftToUnlock}
      next={data.next}
      allTasks={data.allTasks}
    />
  );
}
