import type { Metadata } from "next";
import { BulletinForm } from "@/components/bulletin-form";
import { RoadArt } from "@/components/roadmap-art";
import { PageHeader } from "@/components/ui";
import { requirePagePermission } from "@/lib/session";

export const metadata: Metadata = { title: "New announcement" };

export default async function NewBulletin() {
  const user = await requirePagePermission("announcements:institute");
  return <><PageHeader title="New announcement" art={<RoadArt name="horn" />} lead="It shows at the top of every student’s home page. News for one class belongs in that class." /><BulletinForm name={user.name} /></>;
}
