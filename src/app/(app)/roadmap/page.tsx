import type { Metadata } from "next";
import { RoadmapView } from "@/components/roadmap-view";
import { PageHeader } from "@/components/ui";
import { ROADMAPS } from "@/lib/roadmaps";
import { evidenceOf } from "@/server/knowledge";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "Roadmap" };

export default async function RoadmapPage() {
  const evidence = await evidenceOf(await requirePageUser());
  return (
    <>
      <PageHeader
        title="Roadmap"
        lead="Pick where you want to go. See what you know already, what it opens, and what to learn next."
      />
      <RoadmapView tracks={ROADMAPS} evidence={evidence} />
    </>
  );
}
