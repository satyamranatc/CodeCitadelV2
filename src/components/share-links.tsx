"use client";
import { useState } from "react";
import { toast } from "sonner";
import { KINDS, type Kind, type Resource } from "@/lib/share";
import { Check, Link2 } from "./icons";
import Link from "./link";
import { RoadArt } from "./roadmap-art";
import { cx, Panel } from "./ui";

const FILTERS: (Kind | "All")[] = ["All", ...KINDS];
const has = (text: string, words: string) => words.toLowerCase().split(/\s+/).every((w) => text.toLowerCase().includes(w));

/** One tap: a phone opens its own share sheet (WhatsApp and the rest), a computer copies the link. */
export function ShareLink({ href, title }: { href: string; title: string }) {
  const [done, setDone] = useState(false);
  const share = async () => {
    const url = new URL(href, location.origin).href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) return void navigator.share({ title, url }).catch(() => {}); // closing the sheet is no mistake
    try { await navigator.clipboard.writeText(url); setDone(true); toast.success("Link copied"); setTimeout(() => setDone(false), 1500); } catch { toast.error(`Copy it by hand: ${url}`); }
  };
  return <button type="button" onClick={share} aria-label={`Share the link to ${title}`} title={done ? "Copied" : "Share link"} className="grid size-11 shrink-0 place-items-center rounded-xl text-brand-strong transition-colors hover:bg-brand-soft">{done ? <Check className="size-5" /> : <Link2 className="size-5" />}</button>;
}

/** Everything worth handing out, each with its own share button. With `only` the page is about one kind, so there is nothing to choose. */
export function ShareLinks({ resources, only, hint = "Search, like joins or resume" }: { resources: Resource[]; only?: Kind; hint?: string }) {
  const [kind, setKind] = useState<Kind | "All">(only ?? "All"), [words, setWords] = useState(""), q = words.trim();
  const found = resources.filter((r) => (kind === "All" || r.kind === kind) && (q ? has(`${r.title} ${r.about}`, q) : !r.deep)), shown = found.slice(0, 60);
  return (
    <section aria-label="What to share">
      <div className="mb-4 flex flex-wrap items-center gap-3"><input type="search" className="field sm:w-64" aria-label="Search what to share" placeholder={hint} value={words} onChange={(e) => setWords(e.target.value)} />
        {!only && <div role="group" aria-label="Kind" className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-sunken p-1 [scrollbar-width:none]">{FILTERS.map((k) => <button key={k} type="button" aria-pressed={k === kind} className={cx("inline-flex min-h-10 shrink-0 items-center rounded-lg px-3.5 font-medium whitespace-nowrap transition-colors", k === kind ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")} onClick={() => setKind(k)}>{k}</button>)}</div>}</div>
      {shown.length ? <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">{shown.map((r) => (
        <li key={r.href} className="flex items-center gap-1 rounded-2xl border border-line bg-surface pr-2 transition-colors hover:border-line-strong">
          <Link href={r.href} target="_blank" className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3.5"><span aria-hidden className="size-10 shrink-0 [&>svg]:size-full"><RoadArt name={r.art} /></span><span className="min-w-0 flex-1 leading-snug"><span className="block font-medium">{r.title}</span>{r.about && <span className="line-clamp-2 text-sm text-muted">{r.about}</span>}</span></Link>
          <ShareLink href={r.href} title={r.title} />
        </li>))}</ul> : <Panel className="p-8 text-center text-muted">Nothing matches. Try a shorter word.</Panel>}
      {found.length > shown.length && <p className="mt-4 text-muted">Showing {shown.length} of {found.length}. Type more to narrow it down.</p>}
    </section>
  );
}
