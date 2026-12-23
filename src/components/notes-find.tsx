"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { findChapters } from "@/lib/find-chapters";
import { ArrowRight, Search } from "./icons";
import Link from "./link";

/** Finds a chapter by a few letters of its name, in every subject at once. */
export function FindChapter({ titles }: { titles: Record<string, string> }) {
  const [q, setQ] = useState(""), [open, setOpen] = useState(false), router = useRouter(), found = findChapters(titles, q), asked = q.trim().length > 1;
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); if (found[0]) router.push(`/notes/${found[0].path}`); }} onFocus={() => setOpen(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} onKeyDown={(e) => { if (e.key === "Escape") { setQ(""); } }} className="relative mt-6 max-w-lg">
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
      <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} aria-label="Find a chapter" placeholder="Find a chapter, such as joins" autoComplete="off" enterKeyHint="go" className="field min-h-13! rounded-2xl! border-line! pl-12! text-lg hover:border-line-strong! focus:border-brand!" />
      <p role="status" className="sr-only">{asked && open ? `${found.length} found` : ""}</p>
      {asked && open && <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 text-left shadow-[0_24px_60px_-24px_rgb(15_23_42/0.45)]">
        {found.length ? <ul>{found.map((f) => <li key={f.path}><Link href={`/notes/${f.path}`} className="group flex min-h-12 items-center gap-3 rounded-xl px-3.5 py-2 hover:bg-sunken focus-visible:bg-sunken"><span className="min-w-0 flex-1"><span className="block truncate font-medium group-hover:text-brand-strong">{f.title}</span><span className="block truncate text-sm text-muted">{f.subject}</span></span><ArrowRight aria-hidden className="size-4.5 shrink-0 text-muted" /></Link></li>)}</ul>
          : <p className="px-3.5 py-3 text-muted">No chapter has that name yet. Try one shorter word.</p>}
      </div>}
    </form>
  );
}
