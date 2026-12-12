import { bandOf } from "@/components/class-list";
import { Tabs } from "@/components/client";
import { requirePageUser } from "@/lib/session";
import { classForPage } from "@/server/classes";
import { activeSession } from "@/server/live";

export default async function ClassLayout({ children, params }: LayoutProps<"/classes/[id]">) {
  const user = await requirePageUser();
  const { id } = await params;
  const { batch, canTeach } = await classForPage(id, user);
  const live = await activeSession(batch._id);
  const base = `/classes/${id}`;
  return (
    <>
      <header className="mb-3 flex gap-4"><span aria-hidden className={`w-2 shrink-0 rounded-sm ${bandOf(id)}`} /><div className="min-w-0"><h1 className="break-words">{batch.name}</h1>{(batch.section || batch.room) && <p className="text-muted">{[batch.section, batch.room && `Room ${batch.room}`].filter(Boolean).join(", ")}</p>}</div></header>
      {batch.archivedAt && <p className="mb-3 rounded-lg bg-warn-soft px-4 py-2 text-warn">This class is archived.</p>}
      <Tabs items={[
        { href: base, label: "Stream" }, { href: `${base}/classwork`, label: "Classwork" }, { href: `${base}/live`, label: "Live class", live: Boolean(live) },
        { href: `${base}/syllabus`, label: "Syllabus" }, { href: `${base}/notes`, label: "Notes" }, { href: `${base}/people`, label: "People" },
        ...(canTeach ? [{ href: `${base}/grades`, label: "Grades" }, { href: `${base}/settings`, label: "Settings" }] : []),
      ]} />
      {children}
    </>
  );
}
