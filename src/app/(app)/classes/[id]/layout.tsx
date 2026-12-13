import { Tabs } from "@/components/client";
import { Cover } from "@/components/cover";
import Link from "@/components/link";
import { LiveDot } from "@/components/ui";
import { dayNames, grouped, span } from "@/lib/attendance";
import { plural } from "@/lib/format";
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
      <Cover id={id} className="mb-2 flex min-h-36 flex-wrap items-end justify-between gap-4 rounded-3xl p-5 sm:min-h-48 sm:p-8 lg:mb-4">
        <div className="max-w-2xl"><h1 className="text-[1.75rem] break-words sm:text-[2.25rem]">{batch.name}</h1><p className="mt-1.5">{[batch.section, batch.room && `Room ${batch.room}`, plural(batch.students.length, "student")].filter(Boolean).join(", ")}</p>{batch.slots?.length ? <p>{grouped(batch.slots).map((g) => `${dayNames(g.days)}, ${span(g)}`).join("; ")}</p> : null}</div>
        {live && <Link href={`${base}/live`} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 font-semibold text-[#be123c] transition-transform active:scale-95"><LiveDot />Live now</Link>}
      </Cover>
      {batch.archivedAt && <p className="my-3 rounded-xl bg-warn-soft px-4 py-3 text-warn">This class is archived.</p>}
      <Tabs items={[
        { href: base, label: "Stream" }, { href: `${base}/classwork`, label: "Classwork" }, { href: `${base}/live`, label: "Live class", live: Boolean(live) },
        { href: `${base}/attendance`, label: "Attendance" }, { href: `${base}/syllabus`, label: "Syllabus" }, { href: `${base}/notes`, label: "Notes" }, { href: `${base}/people`, label: "People" },
        ...(canTeach ? [{ href: `${base}/labs`, label: "Labs", live: Boolean(live?.lab) }, { href: `${base}/grades`, label: "Grades" }, { href: `${base}/settings`, label: "Settings" }] : []),
      ]} />
      {children}
    </>
  );
}
