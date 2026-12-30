"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { findChapters } from "@/lib/find-chapters";
import { findTopics, type TopicIndex } from "@/lib/find-topics";
import { ArrowRight, Search } from "./icons";
import Link from "./link";
import { cx } from "./ui";

interface Row { href: string; name: string; under: string }
interface Finds { label: string; placeholder: string; /** What fits the typed words, or null while it is still being fetched. */ find: (typed: string) => Row[] | null; none: ReactNode; /** Somebody is about to search. */ wake?: () => void; went?: (href: string) => void; /** In a narrow column, where the results push the rest down instead of lying over it. */ inline?: boolean; className?: string }

/** A search field with its results below. Enter opens the first one, and the arrow keys walk through them. */
function Finder({ label, placeholder, find, none, wake, went, inline, className }: Finds) {
  const [q, setQ] = useState(""), [open, setOpen] = useState(false), router = useRouter(), box = useRef<HTMLFormElement>(null), asked = q.trim().length > 1, found = asked ? find(q) : [];
  // The keyboard of a phone goes away with it, so that the page can be seen.
  const go = (href: string) => { setQ(""); setOpen(false); (document.activeElement as HTMLElement | null)?.blur(); went?.(href); };
  const keys = (e: KeyboardEvent) => {
    if (e.key === "Escape") { setQ(""); return; } if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; const all = [...(box.current?.querySelectorAll<HTMLElement>("input, a") ?? [])], at = all.indexOf(document.activeElement as HTMLElement); if (at < 0 || all.length < 2) return;
    e.preventDefault(); all[(at + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length]!.focus();
  };
  return (
    <form ref={box} role="search" onSubmit={(e) => { e.preventDefault(); const first = found?.[0]; if (first) { router.push(first.href); go(first.href); } }} onPointerEnter={wake} onFocus={() => { wake?.(); setOpen(true); }} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }} onKeyDown={keys} className={cx("relative", className)}>
      <Search aria-hidden className={cx("pointer-events-none absolute left-4 text-muted", inline ? "top-3.5 size-4.5" : "top-4 size-5")} />
      <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} aria-label={label} placeholder={placeholder} autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go" className={cx("field border-line! hover:border-line-strong! focus:border-brand!", inline ? "min-h-11.5! rounded-xl! pl-11!" : "min-h-13! rounded-2xl! pl-12! text-lg")} />
      <p role="status" className="sr-only">{asked && open && found ? `${found.length} found` : ""}</p>
      {asked && open && <div className={cx("rounded-2xl border border-line bg-surface p-1.5 text-left", inline ? "mt-2" : "absolute inset-x-0 top-full z-20 mt-2 max-h-[min(28rem,60dvh)] overflow-y-auto overscroll-contain shadow-[0_24px_60px_-24px_rgb(15_23_42/0.45)]")}>
        {!found ? <p className="px-3.5 py-3 text-muted">Looking</p> : found.length ? <ul>{found.map((f) => <li key={f.href}><Link href={f.href} onClick={() => go(f.href)} className={cx("group flex min-h-12 items-center gap-3 rounded-xl py-2 hover:bg-sunken focus-visible:bg-sunken", inline ? "px-2.5" : "px-3.5")}><span className="min-w-0 flex-1"><span className="line-clamp-2 leading-snug font-medium group-hover:text-brand-strong">{f.name}</span><span className="mt-0.5 line-clamp-2 text-sm leading-snug text-muted">{f.under}</span></span>{!inline && <ArrowRight aria-hidden className="size-4.5 shrink-0 text-muted" />}</Link></li>)}</ul>
          : <p className="px-3.5 py-3 text-muted">{none}</p>}
      </div>}
    </form>
  );
}

/** Finds a chapter by a few letters of its name, in every subject at once. */
export function FindChapter({ titles }: { titles: Record<string, string> }) {
  return <Finder label="Find a chapter" placeholder="Find a chapter, such as joins" none="No chapter has that name yet. Try one shorter word." className="mt-6 max-w-lg" find={(q) => findChapters(titles, q).map((f) => ({ href: `/notes/${f.path}`, name: f.title, under: f.subject }))} />;
}

/** Shows which heading was meant, for two seconds, once it is on the page. */
function pointAt(href: string) {
  const [path, id] = href.split("#"); if (!id) return; const till = Date.now() + 5000;
  const look = () => { const el = location.pathname === path ? document.getElementById(id) : null; if (!el) { if (Date.now() < till) setTimeout(look, 120); return; } const name = (el.lastElementChild ?? el) as HTMLElement, soft = "var(--brand-soft)"; name.animate([{ backgroundColor: soft, boxShadow: `0 0 0 8px ${soft}`, borderRadius: "4px" }, { backgroundColor: soft, boxShadow: `0 0 0 8px ${soft}`, borderRadius: "4px", offset: 0.7 }, { backgroundColor: "transparent", boxShadow: "0 0 0 8px transparent", borderRadius: "4px" }], { duration: 2400, easing: "ease-out" }); };
  setTimeout(look, 120);
}
/** Every heading of a subject is fetched once, when somebody begins to search. */
const kept = new Map<string, TopicIndex>();
/** Finds a topic inside one subject: chapters, the headings in them, and the terms explained below. */
export function FindTopic({ subject, name, example, inline, className }: { subject: string; name: string; example?: string; inline?: boolean; className?: string }) {
  const [index, setIndex] = useState<TopicIndex | null>(() => kept.get(subject) ?? null), [lost, setLost] = useState(false), asking = useRef(false);
  const wake = () => {
    if (index || asking.current) return; asking.current = true; setLost(false);
    fetch(`/notes/${subject}/topics.json`).then((r) => (r.ok ? (r.json() as Promise<TopicIndex>) : Promise.reject(new Error(String(r.status))))).then((i) => { kept.set(subject, i); setIndex(i); }, () => setLost(true)).finally(() => { asking.current = false; });
  };
  return <Finder label={`Find a topic in ${name}`} placeholder={example ? `Find a topic, such as ${example}` : "Find a topic"} wake={wake} went={pointAt} inline={inline} className={className}
    none={lost ? "The search couldn’t load. Check your connection, then tap here again." : `Nothing in ${name} has that name. Try one shorter word.`}
    find={(q) => (index ? findTopics(index, subject, q, inline ? 6 : 8).map((f) => { const at = `Chapter ${f.no}${f.whole ? "" : `: ${f.chapter}`}`; return { href: f.href, name: f.name, under: `${f.term ? `${f.term}, in ` : ""}${f.term ? at.replace("Chapter", "chapter") : at}${f.soon ? ", coming soon" : ""}` }; }) : lost ? [] : null)} />;
}
