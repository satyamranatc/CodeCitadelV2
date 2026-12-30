import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Picture, roomFor } from "@/components/dsa/picture";
import { ArrowRight, Check } from "@/components/icons";
import Link from "@/components/link";
import { RoadArt } from "@/components/roadmap-art";
import { cx, LinkButton, Meter, PageHeader, Panel } from "@/components/ui";
import { GROUPS, TOPICS } from "@/lib/dsa";
import { RUNS } from "@/lib/dsa/play";
import type { Topic } from "@/lib/dsa/types";
import { dsaProgress } from "@/server/dsa";
import { openLabs } from "@/server/labs";
import { isLocked } from "@/server/unlock";
export const metadata: Metadata = { title: "DSA" };

/** A real moment from the middle of the lesson, as the cover of its card. */
function Cover({ t, className }: { t: Topic; className?: string }) {
  const steps = RUNS[t.slug]!(t.start), step = steps[Math.floor(steps.length * 0.6)]!, views = step.views.slice(0, 1).map((v) => (v.kind === "stack" ? { ...v, label: "", cells: v.cells.slice(0, 2) } : "label" in v ? { ...v, label: "" } : v));
  return <div className={cx("grid place-items-center overflow-hidden bg-sunken/70", className)}><div className="w-full max-w-72 px-4 [&_ol]:[zoom:0.55] [&_svg]:max-h-32"><Picture step={{ ...step, views }} room={{ ...roomFor(steps), marks: 0, stack: 2 }} /></div></div>;
}

export default async function Dsa() {
  const user = await openLabs();
  if (await isLocked(user)) redirect("/problems");
  const { known, next } = await dsaProgress(user.id);
  return (
    <>
      <PageHeader title="DSA" art={<RoadArt name="tree" />} lead="Data structures and algorithms you can watch. Type your own numbers, and see every step beside the code." />
      <Panel className="mb-10 overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_18rem] lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="self-center p-5 sm:p-7">{next ? <><p className="text-muted">{known.size ? "Next for you" : "Start here"}</p><h2 className="mt-0.5 text-2xl">{next.name}</h2><p className="mt-1 max-w-[55ch] text-muted">{next.like}</p><LinkButton href={`/problems/dsa/${next.slug}`} className="mt-5 max-sm:w-full">{known.size ? "Go on" : "Begin"}<ArrowRight aria-hidden /></LinkButton></> : <><h2 className="text-2xl">You know all {TOPICS.length}</h2><p className="text-muted">Come back before an interview. Two minutes with a picture brings it all back.</p></>}</div>
          {next && <Cover t={next} className="py-6 max-sm:hidden" />}
        </div>
        <div className="flex items-center gap-4 border-t border-line px-5 py-3 sm:px-7"><span className="num shrink-0 text-sm text-muted">{known.size} of {TOPICS.length} known</span><Meter value={(known.size / TOPICS.length) * 100} label={`${known.size} of ${TOPICS.length} topics known`} /></div>
      </Panel>
      <div className="space-y-12">{GROUPS.map(([name, about], g) => { const list = TOPICS.filter((t) => t.group === name); return (
        <section key={name} aria-labelledby={`g${g}`}><div className="mb-4 flex items-end justify-between gap-4"><div><h2 id={`g${g}`} className="text-2xl">{name}</h2><p className="text-muted">{about}</p></div><span className="num shrink-0 text-sm text-muted">{list.filter((t) => known.has(t.slug)).length} of {list.length}</span></div>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map((t) => (
            <li key={t.slug}><Link href={`/problems/dsa/${t.slug}`} prefetch={false} className="group flex h-full overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-brand max-sm:items-center sm:flex-col">
              <Cover t={t} className="h-36 border-b border-line max-sm:hidden" />
              <span className="flex min-h-18 min-w-0 flex-1 items-center gap-3 p-4"><span className="min-w-0 flex-1"><span role="heading" aria-level={3} className="block font-semibold group-hover:text-brand-strong">{t.name}</span><span className="block text-sm text-muted">{t.hook}</span></span>{known.has(t.slug) ? <Check filled aria-label="Known" className="size-6 shrink-0 text-brand" /> : <ArrowRight aria-hidden className="size-5 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand" />}</span>
            </Link></li>))}</ul>
        </section>); })}</div>
    </>
  );
}
