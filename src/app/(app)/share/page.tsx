import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { ShareDesk } from "@/components/share-desk";
import { ShareLinks } from "@/components/share-links";
import { PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { resourcesFor, shareWith } from "@/server/share";
export const metadata: Metadata = { title: "Share with students" };

export default async function SharePage({ searchParams }: PageProps<"/share">) {
  const user = await requirePagePermission("announcements:official"); await connectDb();
  const [{ to }, resources] = await Promise.all([searchParams, resourcesFor(user)]);
  // Coming from one student's row, the message goes straight to them. Otherwise every card simply has its link to share.
  const people = to ? await shareWith(user) : null, student = people?.students.find((s) => s.id === to);
  return (
    <>
      <PageHeader title="Share with students" art={<RoadArt name="books" />} lead={student ? `Pick what ${student.name} needs, and it reaches them as a message.` : "Find what they need, and share its link anywhere."} />
      {people && student ? <ShareDesk key={student.id} resources={resources} {...people} to={student.id} /> : <ShareLinks resources={resources} />}
    </>
  );
}
