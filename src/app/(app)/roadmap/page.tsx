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
        title="Course Roadmap"
        lead="Pick a path to see the right order to learn each topic, what to build at every step, and tick off your progress as you go."
      />
      <RoadmapView tracks={ROADMAPS} />
    </>
  );
}
