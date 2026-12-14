import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { LabRoom } from "@/components/lab";
import { groqConfigured } from "@/lib/ai";
import { dayKey } from "@/lib/format";
import { langOf } from "@/lib/labs";
import { isLocked } from "@/server/unlock";
import { labDays, labTask, openLabs } from "@/server/labs";
/** Checking a program waits for an AI. */
export const maxDuration = 60;
export const metadata: Metadata = { title: "New program" };

export default async function NewLab({ searchParams }: PageProps<"/labs/new">) {
  const user = await openLabs(), sp = await searchParams;
  if (typeof sp.live === "string") redirect(`/live/${encodeURIComponent(sp.live)}?tab=lab`); // where the class lab opened before it had its own page
  if (!user || (await isLocked(user))) redirect("/labs");
  const task = typeof sp.class === "string" && typeof sp.day === "string" ? await labTask(user, sp.class, sp.day) : null, lang = langOf(task?.lang ?? String(sp.lang));
  if (!lang) redirect("/labs");
  const today = dayKey(new Date()), seconds = (await labDays(user.id)).find((d) => d.day === today)?.seconds ?? 0;
  return <LabRoom hasAi={groqConfigured()} start={{ id: String(new Types.ObjectId()), title: task?.title ?? `${lang.name} practice`, lang: lang.key, files: lang.files, task: task?.text ?? "", saved: false, today: seconds }} />;
}
