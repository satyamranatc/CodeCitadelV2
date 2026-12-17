import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LabRoom } from "@/components/lab";
import { dayKey } from "@/lib/format";
import { langOf } from "@/lib/labs";
import { HomeworkRoom } from "@/components/homework";
import { homeworkStrip, isHomework } from "@/server/homework";
import { labDays, openLabs } from "@/server/labs";
import { openProblem } from "@/server/logic";
import { isLocked } from "@/server/unlock";
export const metadata: Metadata = { title: "Practice" };

export default async function SolveProblem({ params, searchParams }: PageProps<"/problems/[id]">) {
  const user = await openLabs();
  if (!user) redirect("/problems");
  const { id } = await params, key = `logic:${id}`, set = await isHomework(user, key);
  if (!set && (await isLocked(user))) redirect("/problems");
  const { lang } = await searchParams, [p, days, strip] = await Promise.all([openProblem(user, id, typeof lang === "string" ? lang : undefined, set), labDays(user.id), set ? homeworkStrip(user, key) : null]), today = dayKey(new Date());
  if (!p) notFound();
  if (p === "closed") redirect("/problems");
  return <HomeworkRoom strip={strip}><LabRoom key={`${id}${p.lang}`} judge={p} start={{ id, title: p.title, lang: p.lang, files: [{ name: langOf(p.lang)!.files[0]!.name, content: p.code || p.starter }], task: "", saved: Boolean(p.code), today: days.find((d) => d.day === today)?.seconds ?? 0 }} /></HomeworkRoom>;
}
