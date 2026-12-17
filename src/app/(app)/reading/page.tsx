import type { Metadata } from "next";
import { ManageView } from "@/components/manage-view";
import { RoadArt } from "@/components/roadmap-art";
import { LinkButton, PageHeader } from "@/components/ui";
import { requirePageUser } from "@/lib/session";
export const metadata: Metadata = { title: "Notes report" };

/** The teachers' side of the public notes: who reads them, and how far. */
export default async function Reading({ searchParams }: PageProps<"/reading">) {
  const user = await requirePageUser("teacher", "admin"), sp = await searchParams;
  return <><PageHeader title="Notes" art={<RoadArt name="books" />} lead="What your students have read. A chapter counts after half a minute on its page."><LinkButton variant="secondary" href="/notes">Open the notes</LinkButton></PageHeader><ManageView user={user} area="notes" path="/reading" sp={sp} thing="chapter" /></>;
}
