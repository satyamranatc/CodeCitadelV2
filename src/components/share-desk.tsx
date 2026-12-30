"use client";
import { useState } from "react";
import { KINDS, MOST_PEOPLE, MOST_SHARED, type Kind, type Resource } from "@/lib/share";
import { plural } from "@/lib/format";
import { shareResources } from "@/server/actions/share";
import type { ShareStudent } from "@/server/share";
import { useAction } from "./client";
import { Check, X } from "./icons";
import Link from "./link";
import { RoadArt } from "./roadmap-art";
import { Avatar, Button, cx, Field, Panel } from "./ui";

const FILTERS: (Kind | "All")[] = ["All", ...KINDS];
const chip = (on: boolean) => cx("inline-flex min-h-10 shrink-0 items-center rounded-lg px-3.5 font-medium whitespace-nowrap transition-colors", on ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink");
const has = (text: string, words: string) => words.toLowerCase().split(/\s+/).every((w) => text.toLowerCase().includes(w));

/** Left: everything that can be handed out. Right: who gets it. */
export function ShareDesk({ resources, classes, students, to }: { resources: Resource[]; classes: { id: string; name: string; students: number }[]; students: ShareStudent[]; to: string }) {
  const { pending, run } = useAction(), [kind, setKind] = useState<Kind | "All">("All"), [words, setWords] = useState(""), [picked, setPicked] = useState<string[]>([]), [who, setWho] = useState<string[]>(to ? [to] : []), [name, setName] = useState(""), [whole, setWhole] = useState(false), [classId, setClassId] = useState(""), [note, setNote] = useState(""), [link, setLink] = useState("");
  const q = words.trim(), found = resources.filter((r) => (kind === "All" || r.kind === kind) && (q ? has(`${r.title} ${r.about}`, q) : !r.deep)), shown = found.slice(0, 60), full = picked.length + (link.trim() ? 1 : 0) >= MOST_SHARED;
  const match = name.trim() ? students.filter((s) => !who.includes(s.id) && has(`${s.name} ${s.className}`, name.trim())).slice(0, 6) : [], ready = (picked.length > 0 || link.trim()) && (whole ? classId : who.length);
  const toggle = (href: string) => setPicked((p) => (p.includes(href) ? p.filter((x) => x !== href) : p.length + (link.trim() ? 1 : 0) >= MOST_SHARED ? p : [...p, href]));
  const send = () => run(() => shareResources({ students: whole ? [] : who, classId: whole ? classId : "", items: picked, link: link.trim(), note }), () => { setPicked([]); setLink(""); setNote(""); setWho([]); });
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section aria-label="What to share" className="min-w-0">
        <div className="mb-4 flex flex-wrap items-center gap-3"><input type="search" className="field sm:w-64" aria-label="Search what to share" placeholder="Search, like joins or resume" value={words} onChange={(e) => setWords(e.target.value)} />
          <div role="group" aria-label="Kind" className="flex max-w-full gap-1 overflow-x-auto rounded-xl bg-sunken p-1 [scrollbar-width:none]">{FILTERS.map((k) => <button key={k} type="button" aria-pressed={k === kind} className={chip(k === kind)} onClick={() => setKind(k)}>{k}</button>)}</div></div>
        {shown.length ? <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">{shown.map((r) => { const on = picked.includes(r.href); return (
          <li key={r.href} className={cx("flex items-center gap-1 rounded-2xl border bg-surface pr-2 transition-colors", on ? "border-brand bg-brand-soft" : "border-line")}>
            <button type="button" aria-pressed={on} disabled={!on && full} onClick={() => toggle(r.href)} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3.5 text-left disabled:opacity-50">
              <span aria-hidden className="size-10 shrink-0 [&>svg]:size-full"><RoadArt name={r.art} /></span><span className="min-w-0 flex-1 leading-snug"><span className="block font-medium">{r.title}</span>{r.about && <span className="line-clamp-2 text-sm text-muted">{r.about}</span>}</span>
              <span aria-hidden className={cx("grid size-6 shrink-0 place-items-center rounded-full border-2", on ? "border-brand bg-brand text-on-brand" : "border-line-strong")}>{on && <Check className="size-4" />}</span></button>
            <Link href={r.href} target="_blank" className="rounded-lg px-2 py-2.5 text-sm font-medium text-brand-strong hover:bg-brand-soft" aria-label={`Look at ${r.title}`}>Look</Link>
          </li>); })}</ul> : <Panel className="p-8 text-center text-muted">Nothing matches. Try a shorter word.</Panel>}
        {found.length > shown.length && <p className="mt-4 text-muted">Showing {shown.length} of {found.length}. Type more to narrow it down.</p>}
      </section>
      <Panel className="space-y-5 p-5 lg:sticky lg:top-9">
        <div role="group" aria-label="Who gets it" className="grid grid-cols-2 gap-1 rounded-xl bg-sunken p-1">{([[false, "Students"], [true, "A class"]] as const).map(([v, label]) => <button key={label} type="button" aria-pressed={whole === v} className={cx(chip(whole === v), "justify-center")} onClick={() => setWhole(v)}>{label}</button>)}</div>
        {whole ? <Field label="Class" hint="It goes on the class stream for everyone."><select className="field" value={classId} onChange={(e) => setClassId(e.target.value)}><option value="">Choose a class</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.students})</option>)}</select></Field> : <div>
          <label className="mb-1.5 block font-medium" htmlFor="share-to">To</label>
          {who.length > 0 && <ul className="mb-2 flex flex-wrap gap-2">{who.map((id) => { const s = students.find((x) => x.id === id)!; return <li key={id} className="flex min-h-9 items-center gap-2 rounded-full bg-brand-soft pl-1.5 font-medium text-brand-strong"><Avatar name={s.name} photo={s.photo} className="size-6 text-xs" />{s.name}<button type="button" aria-label={`Remove ${s.name}`} className="grid size-9 place-items-center rounded-full hover:bg-brand-pale" onClick={() => setWho((w) => w.filter((x) => x !== id))}><X className="size-4" /></button></li>; })}</ul>}
          {who.length < MOST_PEOPLE && <input id="share-to" className="field" autoComplete="off" placeholder="Student’s name or class" value={name} onChange={(e) => setName(e.target.value)} />}
          {match.length > 0 && <ul className="mt-2 overflow-hidden rounded-xl border border-line">{match.map((s) => <li key={s.id} className="border-t border-line first:border-0"><button type="button" className="flex min-h-13 w-full items-center gap-3 px-3 py-2 text-left hover:bg-sunken" onClick={() => { setWho((w) => [...w, s.id]); setName(""); }}><Avatar name={s.name} photo={s.photo} /><span className="min-w-0 leading-snug"><span className="block font-medium">{s.name}</span><span className="block truncate text-sm text-muted">{s.className}</span></span></button></li>)}</ul>}
          {name.trim() && !match.length && <p className="mt-2 text-sm text-muted">No student by that name.</p>}</div>}
        <Field label="Your link (optional)" hint="A PDF, a video or any page."><input className="field" type="url" maxLength={300} placeholder="https://" value={link} disabled={!link && picked.length >= MOST_SHARED} onChange={(e) => setLink(e.target.value)} /></Field>
        <Field label="A few words (optional)"><textarea className="field" rows={3} maxLength={300} placeholder="Start with joins, then try the practice." value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <div><Button className="w-full" disabled={pending || !ready} onClick={send}>{pending ? "Sending" : picked.length + (link.trim() ? 1 : 0) ? `Share ${plural(picked.length + (link.trim() ? 1 : 0), "thing")}` : "Share"}</Button><p className="mt-2 text-center text-sm text-muted">{full ? `That's the most for one message.` : `Up to ${MOST_SHARED} things at a time.`}</p></div>
      </Panel>
    </div>
  );
}
