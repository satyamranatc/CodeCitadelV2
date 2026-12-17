"use client";
import { useSyncExternalStore } from "react";
import { howLong } from "@/lib/courses";
import { plural } from "@/lib/format";
import type { ArtName } from "@/lib/roadmaps";
import { Check } from "./icons";
import Link from "./link";
import { readLast, useRead } from "./notes-progress";
import { RoadArt } from "./roadmap-art";
import { cx, LinkButton, Meter, Panel } from "./ui";

/** A subject of the notes, shown as a course to read by yourself. */
export interface SelfCourse { slug: string; name: string; about: string; art: ArtName; topic: string; tint: string; minutes: number; chapters: [slug: string, title: string][] }
const never = () => () => {}, none = () => null;

/** The written courses. What is read is kept in this browser, the same ticks the notes use. */
export function SelfCourses({ items }: { items: SelfCourse[] }) {
  const [done] = useRead(), last = useSyncExternalStore(never, readLast, none), [subject, chapter] = last?.split("/") ?? [];
  const left = (c: SelfCourse) => c.chapters.filter(([s]) => !done[`${c.slug}/${s}`]), now = items.find((c) => c.slug === subject && left(c).length), next = now && (left(now).find(([s]) => s === chapter) ?? left(now)[0]!), read = now ? now.chapters.length - left(now).length : 0;
  return (
    <>
      {now && next && <Panel className="mb-9 overflow-hidden"><div className="flex items-center gap-5 p-5 sm:gap-8 sm:p-7"><RoadArt name={now.art} className="size-24 shrink-0 max-sm:hidden sm:size-28" /><div className="min-w-0 flex-1"><p className="text-muted">{read ? "Go on with" : "You started"} {now.name}</p><h2 className="mt-0.5 text-2xl break-words">{next[1]}</h2><p className="num mt-1 text-muted">{read} of {plural(now.chapters.length, "chapter")} read</p><LinkButton href={`/notes/${now.slug}/${next[0]}`} className="mt-4 max-sm:w-full">Continue</LinkButton></div></div><Meter value={(read / now.chapters.length) * 100} label={`${read} of ${now.chapters.length} chapters read`} /></Panel>}
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{items.map((c) => { const n = c.chapters.length - left(c).length, all = c.chapters.length; return (
        <li key={c.slug}><Link href={`/notes/${c.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-brand">
          <div className={cx("flex h-36 items-end justify-between gap-3 px-5 pt-4", c.tint)}><p className="self-start text-sm font-semibold">{c.topic}</p><RoadArt name={c.art} className="-mb-1 size-28 shrink-0 transition-transform duration-300 ease-out group-hover:-translate-y-1.5" /></div>
          {n > 0 && <Meter value={(n / all) * 100} label={`${n} of ${all} chapters read`} />}
          <div className="flex flex-1 flex-col p-5"><div className="flex items-start justify-between gap-3"><h3 className="text-lg leading-snug group-hover:text-brand-strong">{c.name}</h3>{n === all && <Check filled aria-label="Finished" className="size-6 shrink-0 text-brand" />}</div>
            <p className="mt-1.5 text-muted">{c.about}</p>
            <p className="num mt-auto pt-4 text-sm text-muted"><span className="font-medium text-ink">{plural(all, "chapter")}</span>, about {howLong(Math.round(c.minutes / 30) * 1800)} of reading</p>
            {n > 0 && n < all && <p className="num mt-0.5 text-sm text-brand-strong">{n} of {all} read</p>}</div>
        </Link></li>); })}</ul>
    </>
  );
}
