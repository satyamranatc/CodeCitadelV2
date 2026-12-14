import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LabRoom } from "@/components/lab";
import { groqConfigured } from "@/lib/ai";
import { dayKey } from "@/lib/format";
import { langOf } from "@/lib/labs";
import { isLocked } from "@/server/unlock";
import { labDays, labFor, labProblem, openLabs } from "@/server/labs";
/** Checking a program waits for an AI. */
export const maxDuration = 60;
export const metadata: Metadata = { title: "Labs" };

export default async function OpenLab({ params }: PageProps<"/labs/[id]">) {
  const user = await openLabs();
  if (!user) redirect("/labs");
  const { id } = await params, [lab, days, problem] = await Promise.all([labFor(user, id), labDays(user.id), labProblem(user, id)]), today = dayKey(new Date());
  if (!lab && !problem) notFound();
  if (!problem && (await isLocked(user))) redirect("/labs");
  const seconds = days.find((d) => d.day === today)?.seconds ?? 0;
  // The problem's id is also its program's id, so a student has one program for each problem.
  if (problem) { const l = langOf(problem.lang)!, file = l.files[0]!, saved = lab?.lang === problem.lang; return <LabRoom key={id} problem={problem} start={{ id, title: problem.title, lang: problem.lang, files: saved ? lab.files : [{ name: file.name, content: problem.handedIn || problem.starter || `${problem.lang === "python" ? "#" : "//"} Write your program here\n` }], task: "", saved, today: seconds }} />; }
  return <LabRoom key={id} hasAi={groqConfigured()} start={{ ...lab!, saved: true, today: seconds }} />;
}
