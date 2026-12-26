"use client";
import { useEffect, useState } from "react";
import { MOST } from "@/lib/homework";
import { plural } from "@/lib/format";
import { markBySolved, practiceCatalogue } from "@/server/actions/homework";
import type { Catalogue } from "@/server/homework";
import { ActionButton } from "./client";
import { ChevronRight, ExternalLink, X } from "./icons";
import { Button, cx } from "./ui";

/** Remembered while the page is open, so opening the picker again is instant. */
let kept: Catalogue | null = null;
export function PracticePicker({ value, onChange }: { value: string[]; onChange: (keys: string[]) => void }) {
  const [all, setAll] = useState(kept), [failed, setFailed] = useState(false), [turn, setTurn] = useState(0), [tab, setTab] = useState(0), [find, setFind] = useState("");
  useEffect(() => { if (kept) return; let off = false; practiceCatalogue().then((r) => { if (off) return; if (r.ok && r.data) setAll((kept = r.data)); else setFailed(true); }, () => { if (!off) setFailed(true); }); return () => { off = true; }; }, [turn]);
  if (!all) return <div className="rounded-xl bg-sunken p-5 text-center text-muted" role="status">{failed ? <><p className="mb-3">The questions didn&rsquo;t load. Check your connection.</p><Button variant="secondary" size="sm" onClick={() => { setFailed(false); setTurn((t) => t + 1); }}>Try again</Button></> : "Opening Practice"}</div>;
  const on = new Set(value), full = value.length >= MOST, q = find.trim().toLowerCase(), names = new Map(all.flatMap((t) => t.levels.flatMap((l) => l.items.map((i) => [i.key, i.title] as const))));
  const add = (keys: string[]) => onChange([...value, ...keys.filter((k) => !on.has(k))].slice(0, MOST)), drop = (keys: string[]) => onChange(value.filter((k) => !keys.includes(k)));
  const levels = all[tab]!.levels.map((l) => ({ ...l, items: q ? l.items.filter((i) => `${i.title} ${i.ask}`.toLowerCase().includes(q)) : l.items })).filter((l) => l.items.length);
  return (
    <fieldset className="min-w-0"><legend className="mb-1.5 font-medium">Questions from Practice</legend>
      <div className="overflow-hidden rounded-2xl border border-line-strong">
        <div className="space-y-3 border-b border-line p-3">
          <div role="group" aria-label="Kind of practice" className="grid grid-cols-2 gap-1 rounded-xl bg-sunken p-1 sm:grid-cols-4">{all.map((t, i) => { const n = t.levels.reduce((s, l) => s + l.items.filter((x) => on.has(x.key)).length, 0); return <button key={t.name} type="button" aria-pressed={i === tab} onClick={() => setTab(i)} className={cx("min-h-10 rounded-lg px-2 text-sm font-medium transition-colors", i === tab ? "bg-surface text-ink shadow-sm" : "text-muted")}>{t.name}{n > 0 && <span className="num ml-1.5 text-brand-strong">{n}</span>}</button>; })}</div>
          <input type="search" className="field" placeholder={`Search ${all[tab]!.name}`} aria-label={`Search ${all[tab]!.name}`} value={find} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} />
        </div>
        <div className="max-h-[22rem] overflow-y-auto overscroll-contain">{levels.map((l) => { const keys = l.items.map((i) => i.key), n = keys.filter((k) => on.has(k)).length, whole = n === keys.length; return (
          <details key={`${tab}${l.name}${Boolean(q)}`} open={Boolean(q) || undefined} className="group border-b border-line last:border-0">
            <summary className="flex min-h-13 items-center gap-2 px-4 py-2 hover:bg-sunken"><ChevronRight aria-hidden className="size-4.5 shrink-0 text-muted transition-transform group-open:rotate-90" /><span className="min-w-0 flex-1 font-medium">{l.name}</span><span className={cx("num shrink-0 text-sm", n ? "font-medium text-brand-strong" : "text-muted")}>{n ? `${n} of ${keys.length}` : keys.length}</span></summary>
            <div className="px-4 pb-1"><button type="button" disabled={!whole && full} onClick={() => (whole ? drop(keys) : add(keys))} className="min-h-10 text-sm font-medium text-brand-strong disabled:text-muted">{whole ? "Take these out" : `Pick all ${keys.length}`}</button></div>
            <ul className="pb-2">{l.items.map((i) => <li key={i.key} className="flex items-start pr-2 hover:bg-sunken"><label className="flex min-w-0 flex-1 cursor-pointer gap-3 py-2 pl-4"><input type="checkbox" className="mt-1 size-4.5 shrink-0 accent-brand" checked={on.has(i.key)} disabled={full && !on.has(i.key)} onChange={() => (on.has(i.key) ? drop([i.key]) : add([i.key]))} /><span className="min-w-0"><span className="block">{i.title}</span><span className="line-clamp-2 text-sm text-muted">{i.ask}</span></span></label><a href={i.href} target="_blank" rel="noreferrer" aria-label={`Open ${i.title} in a new tab`} title="Open in a new tab" className="grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:text-ink"><ExternalLink className="size-4" aria-hidden /></a></li>)}</ul>
          </details>); })}{!levels.length && <p className="p-5 text-center text-muted">Nothing in {all[tab]!.name} matches &ldquo;{find}&rdquo;.</p>}</div>
        <div className="border-t border-line bg-sunken p-3">
          <p className="flex min-h-8 items-center justify-between gap-3 px-1 text-sm" aria-live="polite"><span>{value.length ? <span className="font-medium">{plural(value.length, "question")} picked</span> : <span className="text-muted">Open a level and pick the questions. You can mix all four kinds.</span>}{full && <span className="text-muted">, the most one homework can have</span>}</span>{value.length > 0 && <button type="button" className="min-h-8 shrink-0 font-medium text-brand-strong" onClick={() => onChange([])}>Clear</button>}</p>
          {value.length > 0 && <ul className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">{value.map((k) => <li key={k}><button type="button" onClick={() => drop([k])} className="flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-sm"><span className="sr-only">Take out </span>{names.get(k) ?? "No longer in Practice"}<X className="size-3.5 text-muted" aria-hidden /></button></li>)}</ul>}
        </div>
      </div>
    </fieldset>
  );
}
/** `over` is after the due date, when it also marks those who didn't finish. */
export const MarkBySolved = ({ classId, workId, left, over }: { classId: string; workId: string; left: number; over: boolean }) => <ActionButton variant="secondary" size="sm" action={() => markBySolved({ id: classId, classworkId: workId })} confirm={{ title: `Mark ${plural(left, "student")} now?`, body: `${over ? "Each one gets the share of the marks they solved. Someone who solved nothing gets 0." : "Everyone who finished gets full marks."} SQL, pandas and design answers are checked on the student’s own screen, so open a few and read them first. You can change any mark afterwards.`, cta: "Give marks" }}>{over ? "Mark the rest" : "Mark who finished"}</ActionButton>;
