import type { Metadata } from "next";
import { RoadmapView } from "@/components/roadmap-view";
import { PageHeader } from "@/components/ui";
import { ROADMAPS } from "@/lib/roadmaps";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Roadmap" };

export default async function RoadmapPage() {
  await requirePageUser();
  return (
    <>
      <PageHeader
        title="Roadmap"
        lead="Pick where you want to go. Every stop is explained the way a friend would explain it."
      />
      <RoadmapView tracks={ROADMAPS} />
    </>
  );
}
