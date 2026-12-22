import type { Metadata } from "next";
import { RoadArt } from "@/components/roadmap-art";
import { ShareDesk } from "@/components/share-desk";
import { Empty, PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { resourcesFor, shareWith } from "@/server/share";
export const metadata: Metadata = { title: "Share with students" };

export default async function SharePage({ searchParams }: PageProps<"/share">) {
  const user = await requirePagePermission("announcements:official"); await connectDb();
  const [{ to }, resources, people] = await Promise.all([searchParams, resourcesFor(user), shareWith(user)]);
  return (
    <>
      <PageHeader title="Share with students" art={<RoadArt name="books" />} lead="Somebody came to you for help? Pick what they need, and it reaches them as a message." />
      {people.students.length ? <ShareDesk key={String(to)} resources={resources} {...people} to={people.students.some((s) => s.id === to) ? String(to) : ""} /> : <Empty title="No students yet">Students show up here once they join a class.</Empty>}
    </>
  );
}
