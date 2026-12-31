import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackToManage } from "@/components/manage-view";
import { PracticeFile } from "@/components/practice-file";
import { RoadArt } from "@/components/roadmap-art";
import { TrackRoad } from "@/components/track-road";
import { Choices, PageHeader, Panel } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { isTrack, TRACKS } from "@/lib/data-lab";
import { isStaffRole } from "@/lib/rbac";
import { openLabs } from "@/server/labs";
import { unlockOf } from "@/server/unlock";

/** pandas and Matplotlib had pages of their own once. */
const MOVED = new Set(["pandas", "matplotlib"]);
export async function generateMetadata({ params }: PageProps<"/data-lab/[track]">): Promise<Metadata> {
  const { track } = await params;
  return { title: isTrack(track) ? TRACKS[track].name : "Data labs" };
}

export default async function DataTrackPage({ params }: PageProps<"/data-lab/[track]">) {
  const { track } = await params;
  if (MOVED.has(track)) redirect("/data-lab/python");
  if (!isTrack(track)) notFound();
  const t = TRACKS[track], user = await openLabs();
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) return <><PageHeader title={t.name} art={<RoadArt name={track === "sql" ? "database" : "panda"} />} /><Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Data labs" /></Panel></>;
  return (
    <>
      {isStaffRole(user.role) && <BackToManage href="/data-lab" />}
      <TrackRoad track={track} user={user} choices={<Choices label="Path" items={[{ href: "/data-lab/sql", on: track === "sql", label: "SQL" }, { href: "/data-lab/python", on: track === "python", label: "Python Libraries" }]} />}>{track === "sql" && <PracticeFile />}</TrackRoad>
    </>
  );
}
