"use client";
import { useMemo, useState } from "react";
import { fmtDate } from "@/lib/format";
import { findResources, RESOURCE_TYPES, type ResourceType, type SharedResource } from "@/lib/class-resources";
import { ArrowDown, ExternalLink, Link2, Play } from "./icons";
import { DocMark, PdfMark } from "./post-files";
import { buttonClass, cx, Empty, Panel } from "./ui";

const FIRST = 40;
function Mark({ r }: { r: SharedResource }) {
  if (r.type === "pdf") return <PdfMark />;
  if (r.type === "doc") return <DocMark name={r.about.split(",")[0]!} />;
  if (r.type === "link") return <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Link2 className="size-5" /></span>;
  return (
    <span aria-hidden className="relative block size-11 shrink-0 overflow-hidden rounded-xl bg-sunken">
      {/* eslint-disable-next-line @next/next/no-img-element -- only this class may see it, and YouTube already serves its own small */}
      <img src={r.video ? `https://i.ytimg.com/vi/${r.video}/default.jpg` : r.url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      {r.video && <span className="absolute inset-0 grid place-items-center bg-black/25"><Play className="size-5 text-white" /></span>}
    </span>
  );
}
/** Everything shared with a class in one place, so nobody scrolls the stream for a PDF from last month. */
export function ResourceLibrary({ all, staff }: { all: SharedResource[]; staff: boolean }) {
  const [words, setWords] = useState(""), [type, setType] = useState<ResourceType | "all">("all"), [more, setMore] = useState(false);
  const counts = useMemo(() => Object.fromEntries((Object.keys(RESOURCE_TYPES) as ResourceType[]).map((t) => [t, all.filter((r) => r.type === t).length])) as Record<ResourceType, number>, [all]);
  const list = useMemo(() => findResources(all, words, type), [all, words, type]), shown = more ? list : list.slice(0, FIRST);
  if (!all.length) return <Empty title="No resources yet">{staff ? "Post an announcement of the type Resource on the Stream, and what you attach shows up here." : "PDFs, links and files your teacher shares will be here."}</Empty>;
  return (
    <div className="max-w-4xl">
      <input type="search" className="field" aria-label="Search resources" placeholder="Search by name, teacher or what it is about" value={words} onChange={(e) => setWords(e.target.value)} />
      <div role="group" aria-label="Type" className="my-4 flex gap-2 overflow-x-auto [scrollbar-width:none]">{([["all", "All", all.length], ...(Object.keys(RESOURCE_TYPES) as ResourceType[]).map((t) => [t, RESOURCE_TYPES[t], counts[t]])] as [ResourceType | "all", string, number][]).filter(([, , n]) => n).map(([t, label, n]) => (
        <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className={cx("flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors pointer-coarse:min-h-11", type === t ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-muted hover:text-ink")}>{label}<span className="num font-normal">{n}</span></button>
      ))}</div>
      <p role="status" className="sr-only">{list.length} found</p>
      {list.length ? <Panel><ul className="divide-y divide-line">{shown.map((r) => (
        <li key={r.key} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:px-5">
          <Mark r={r} />
          <div className="min-w-0 flex-1 basis-48"><p className="font-medium break-words">{r.title}</p><p className="text-sm text-muted">{r.about}. {r.by}, {fmtDate(r.at)}</p></div>
          <div className="flex gap-2 max-sm:w-full max-sm:*:flex-1">
            {r.url && <a href={r.url} target="_blank" rel={r.save ? "noopener" : "noopener noreferrer nofollow ugc"} aria-label={`Open ${r.title}`} className={buttonClass("secondary", "sm")}><ExternalLink aria-hidden />Open</a>}
            {r.save && <a href={r.save} download aria-label={`Download ${r.title}`} className={buttonClass("secondary", "sm")}><ArrowDown aria-hidden />Download</a>}
          </div>
        </li>
      ))}</ul></Panel> : <p className="py-10 text-center text-muted">Nothing here matches. Try fewer words, or choose All.</p>}
      {list.length > shown.length && <button type="button" onClick={() => setMore(true)} className={buttonClass("secondary", "md", "mt-4")}>Show all {list.length}</button>}
    </div>
  );
}
