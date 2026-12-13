import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Types } from "mongoose";
import { LabRoom } from "@/components/lab";
import { dayKey } from "@/lib/format";
import { langOf } from "@/lib/labs";
import { findClass } from "@/server/classes";
import { labDays, labFor, labTask, openLabs } from "@/server/labs";
import { activeSession } from "@/server/live";
export const metadata: Metadata = { title: "New program" };

export default async function NewLab({ searchParams }: PageProps<"/labs/new">) {
  const user = await openLabs(), sp = await searchParams;
  if (!user) redirect("/labs");
  const today = dayKey(new Date()), seconds = async () => (await labDays(user.id)).find((d) => d.day === today)?.seconds ?? 0;

  // The lab a teacher opened during a live class. Its program id is the same for the whole class, so
  // each student keeps one copy, and the teacher can find every copy to watch.
  if (typeof sp.live === "string") {
    const found = await findClass(sp.live, user), session = found && (await activeSession(found.batch._id));
    const lab = session?.lab, lang = lab && langOf(lab.lang);
    if (!session || !lab || !lang) redirect(`/classes/${sp.live}/live`);
    if (await labFor(user, lab.key)) redirect(`/labs/${lab.key}`);
    return <LabRoom start={{ id: lab.key, title: `${session.title} lab`, lang: lang.key, files: lang.files, task: lab.task, saved: false, today: await seconds() }} />;
  }

  const task = typeof sp.class === "string" && typeof sp.day === "string" ? await labTask(user, sp.class, sp.day) : null, lang = langOf(task?.lang ?? String(sp.lang));
  if (!lang) redirect("/labs");
  return <LabRoom start={{ id: String(new Types.ObjectId()), title: task?.title ?? `${lang.name} practice`, lang: lang.key, files: lang.files, task: task?.text ?? "", saved: false, today: await seconds() }} />;
}
