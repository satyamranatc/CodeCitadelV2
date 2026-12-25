import type { Metadata } from "next";
import { ResourceLibrary } from "@/components/resource-library";
import { requirePageUser } from "@/lib/session";
import { classForPage } from "@/server/classes";
import { resourcesOf } from "@/server/class-resources";
export const metadata: Metadata = { title: "Resources" };

export default async function Resources({ params }: PageProps<"/classes/[id]/resources">) {
  const user = await requirePageUser(), { id } = await params, { canTeach } = await classForPage(id, user);
  return <ResourceLibrary all={await resourcesOf(id)} staff={canTeach} />;
}
