import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DataPlay } from "@/components/data-play";
import { Art } from "@/components/notes-art";
import { isTrack, TRACKS } from "@/lib/data-lab";
import { DATASETS } from "@/lib/data-lab/datasets";
import { KITS, tablesOf } from "@/lib/data-lab/kits";
import { openLabs } from "@/server/labs";
import { isLocked } from "@/server/unlock";

export async function generateMetadata({ params }: PageProps<"/data-lab/[track]/play">): Promise<Metadata> { const { track } = await params; return { title: isTrack(track) ? `${TRACKS[track].name} playground` : "Playground" }; }
export default async function PlayPage({ params }: PageProps<"/data-lab/[track]/play">) {
  const { track } = await params;
  if (!isTrack(track)) notFound();
  const user = await openLabs();
  if (!user || (await isLocked(user))) redirect(`/data-lab/${track}`);
  return <DataPlay key={track} track={track} setup={track === "sql" ? KITS.institute : ""} tables={track === "sql" ? tablesOf("institute") : []} files={[DATASETS.students, DATASETS.orders, DATASETS.sales, DATASETS.signups]} drawing={track === "sql" ? <Art name="schema" data={{}} /> : null} />;
}
