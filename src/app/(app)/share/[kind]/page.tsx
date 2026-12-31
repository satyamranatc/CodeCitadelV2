import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RoadArt } from "@/components/roadmap-art";
import { ShareLinks } from "@/components/share-links";
import { PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import type { ArtName } from "@/lib/roadmaps";
import { requirePagePermission } from "@/lib/session";
import type { Kind } from "@/lib/share";
import { resourcesFor } from "@/server/share";

/** The two kinds management shares most, each with a place of its own in the menu. */
const PAGES: Record<string, { kind: Kind; title: string; lead: string; hint: string; art: ArtName }> = {
  notes: { kind: "Notes", title: "Share notes", lead: "Press the link beside a subject and send it to your students. To send one chapter, search for it.", hint: "Search, like joins or loops", art: "books" },
  courses: { kind: "Courses", title: "Share courses", lead: "Press the link beside a course and send it to your students.", hint: "Search a course", art: "browser" },
};

export async function generateMetadata({ params }: PageProps<"/share/[kind]">): Promise<Metadata> { return { title: PAGES[(await params).kind]?.title ?? "Share with students" }; }

export default async function ShareKind({ params }: PageProps<"/share/[kind]">) {
  const user = await requirePagePermission("announcements:official"), page = PAGES[(await params).kind] ?? notFound(); await connectDb();
  return (
    <>
      <PageHeader title={page.title} art={<RoadArt name={page.art} />} lead={page.lead} />
      <ShareLinks key={page.kind} resources={(await resourcesFor(user)).filter((r) => r.kind === page.kind)} only={page.kind} hint={page.hint} />
    </>
  );
}
