import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BulletinForm } from "@/components/bulletin-form";
import { RoadArt } from "@/components/roadmap-art";
import { PageHeader } from "@/components/ui";
import { connectDb } from "@/lib/db";
import { requirePagePermission } from "@/lib/session";
import { bulletinRow } from "@/server/bulletins";

export const metadata: Metadata = { title: "Change announcement" };

export default async function EditBulletin({ params }: PageProps<"/desk/announcements/[id]">) {
  const user = await requirePagePermission("announcements:institute");
  await connectDb();
  const b = await bulletinRow(user, (await params).id);
  if (!b?.mine) notFound();
  return <><PageHeader title={b.phase === "over" ? "Show it again" : "Change announcement"} art={<RoadArt name="horn" />} lead={b.phase === "over" ? "Choose new dates. It starts as new for every student." : undefined} /><BulletinForm key={b.id} value={b} name={user.name} /></>;
}
