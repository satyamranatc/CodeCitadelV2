import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LabRoom } from "@/components/lab";
import { dayKey } from "@/lib/format";
import { labDays, labFor, openLabs } from "@/server/labs";
export const metadata: Metadata = { title: "Labs" };

export default async function OpenLab({ params }: PageProps<"/labs/[id]">) {
  const user = await openLabs();
  if (!user) redirect("/labs");
  const [lab, days] = await Promise.all([labFor(user, (await params).id), labDays(user.id)]), today = dayKey(new Date());
  if (!lab) notFound();
  return <LabRoom key={lab.id} start={{ ...lab, saved: true, today: days.find((d) => d.day === today)?.seconds ?? 0 }} />;
}
