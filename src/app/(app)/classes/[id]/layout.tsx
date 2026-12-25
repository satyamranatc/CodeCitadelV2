import { GoLive } from "@/components/go-live";
import { Tabs } from "@/components/client";
import { Cover } from "@/components/cover";
import Link from "@/components/link";
import { LiveDot } from "@/components/ui";
import { dayNames, grouped, span } from "@/lib/attendance";
import { plural } from "@/lib/format";
import { requirePageUser } from "@/lib/session";
import { classForPage } from "@/server/classes";
import { liveNow } from "@/server/live";

export default async function ClassLayout({ children, params }: LayoutProps<"/classes/[id]">) {
  const user = await requirePageUser();
  const { id } = await params;
  const [{ batch, canTeach, looking }, live] = await Promise.all([classForPage(id, user, true), liveNow(id)]);
  const base = `/classes/${id}`;
  return (
    <>
      <Cover id={id} className="flex min-h-24 items-center justify-between gap-4 px-4 py-4 max-sm:-mx-4 max-sm:-mt-6 sm:mb-2 sm:min-h-48 sm:flex-wrap sm:items-end sm:rounded-3xl sm:p-8 lg:mb-4">
        <div className="min-w-0 max-w-2xl"><h1 className="line-clamp-2 text-xl leading-snug break-words sm:line-clamp-none sm:text-[2.25rem]">{batch.name}</h1><p className="mt-0.5 max-sm:text-sm sm:mt-1.5">{[batch.section, batch.room && `Room ${batch.room}`, plural(batch.students.length, "student")].filter(Boolean).join(", ")}</p>{batch.slots?.length ? <p className="max-sm:hidden">{grouped(batch.slots).map((g) => `${dayNames(g.days)}, ${span(g)}`).join("; ")}</p> : null}</div>
        {live && !looking && <Link href={`/live/${id}`} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-white px-4 whitespace-nowrap sm:px-5 font-semibold text-[#be123c] transition-transform active:scale-95"><LiveDot />Live now</Link>}
        {!live && canTeach && !batch.archivedAt && <GoLive id={id} />}
      </Cover>
      {batch.archivedAt && <p className="my-3 rounded-xl bg-warn-soft px-4 py-3 text-warn">This class is archived.</p>}
      <Tabs items={looking ? [{ href: `${base}/people`, label: "People" }, { href: `${base}/grades`, label: "Grades" }] : [
        // What is used every day comes first. The rest is looked up now and then.
        { href: base, label: "Stream" }, { href: `${base}/live`, label: "Live class", live: Boolean(live), also: `${base}/labs` }, { href: `${base}/classwork`, label: "Homeworks & Assignments" },
        { href: `${base}/lectures`, label: "Lectures" }, { href: `${base}/resources`, label: "Resources" }, { href: `${base}/syllabus`, label: "Syllabus" }, { href: `${base}/notes`, label: "Notes" }, { href: `${base}/attendance`, label: "Attendance" },
        ...(canTeach ? [{ href: `${base}/grades`, label: "Grades" }] : []), { href: `${base}/people`, label: "People" }, ...(canTeach ? [{ href: `${base}/settings`, label: "Settings" }] : []),
      ]} />
      {children}
    </>
  );
}
