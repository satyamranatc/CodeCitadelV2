import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DataRoom } from "@/components/data-room";
import { HomeworkRoom } from "@/components/homework";
import { groqConfigured } from "@/lib/ai";
import { findTask, openDataTask } from "@/server/data-lab";
import { homeworkStrip, isHomework } from "@/server/homework";
import { openLabs } from "@/server/labs";
import { isLocked } from "@/server/unlock";

const find = (id: string) => { const f = findTask(id); return f?.track === "javascript" ? f : null; };
export async function generateMetadata({ params }: PageProps<"/javascript/[id]">): Promise<Metadata> {
  const found = find((await params).id);
  return { title: found ? `${found.task.title}, JavaScript` : "JavaScript practice" };
}
export default async function JavaScriptTaskPage({ params }: PageProps<"/javascript/[id]">) {
  const { id } = await params;
  if (!find(id)) notFound();
  const user = await openLabs(), key = `data:${id}`, set = await isHomework(user, key);
  if (!set && (await isLocked(user))) redirect("/javascript");
  const [view, strip] = await Promise.all([openDataTask(user, "javascript", id, Boolean(set)), set ? homeworkStrip(user, key) : null]);
  if (!view) notFound();
  if (view === "closed") redirect("/javascript");
  return <HomeworkRoom strip={strip}><DataRoom key={id} view={view} hasAi={groqConfigured()} /></HomeworkRoom>;
}
