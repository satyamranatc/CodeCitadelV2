import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { RoadmapView } from "@/components/roadmap-view";
import { SyllabusRoad } from "@/components/syllabus-road";
import { Choices, PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { Batch } from "@/lib/models";
import { isLearnerRole } from "@/lib/rbac";
import { ROADMAPS } from "@/lib/roadmaps";
import { requirePageUser } from "@/lib/session";
import type { BatchDoc } from "@/lib/types";
import { evidenceOf } from "@/server/knowledge";
import { syllabusOf } from "@/server/syllabus";

export const metadata: Metadata = { title: "Roadmap" };

/** What your class is learning comes first, from the class's own syllabus. The careers it can lead to are one tap away. */
export default async function RoadmapPage({ searchParams }: PageProps<"/roadmap">) {
  const user = await requirePageUser(), { track, class: cls, view } = await searchParams; await connectDb();
  const classes = isLearnerRole(user.role) || user.role === "teacher" ? await Batch.find({ ...(user.role === "teacher" ? { teacherId: user.id } : { students: user.id }), archivedAt: null }).select("name subjectId").sort({ createdAt: -1 }).lean<BatchDoc[]>() : [];
  const all = await syllabusOf(classes.map((c) => ({ id: String(c._id), subjectId: c.subjectId })), user), own = classes.filter((c) => all.get(String(c._id))?.total);
  const careers = Boolean(track) || view === "careers" || !own.length, shown = own.find((c) => String(c._id) === cls) ?? own[0];
  return (
    <>
      <PageHeader title="Roadmap" art={<RoadArt name="rocket" />} lead={careers ? "Pick where you want to go. See what you know already, what it opens, and what to learn next." : "What your class is learning, one step at a time."} />
      {own.length > 0 && <div className="mb-8"><Choices label="Show" items={[...own.map((c) => ({ href: `/roadmap?class=${c._id}`, label: c.name, on: !careers && c === shown })), { href: "/roadmap?view=careers", label: "Careers", on: careers }]} /></div>}
      {careers || !shown ? <RoadmapView tracks={ROADMAPS} evidence={await evidenceOf(user)} first={typeof track === "string" ? track : undefined} /> : <SyllabusRoad key={String(shown._id)} syllabus={all.get(String(shown._id))!} className={shown.name} />}
    </>
  );
}
