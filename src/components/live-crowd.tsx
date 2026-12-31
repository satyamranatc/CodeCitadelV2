"use client";
import { useEffect, useRef, useState } from "react";
import type { Tile } from "./live-call";
import { Voice } from "./live-moments";
import { Bell, Hand, Mic, MicOff, X } from "./icons";
import { Avatar, Badge, cx } from "./ui";

/** Everybody in the video: a few faces and a number in the corner, and the whole class on a tap. Raised hands come first, in the order they went up. */
export function Crowd({ tiles, canTeach, lower, mute, summon }: { tiles: Tile[]; canTeach: boolean; /** Lights up one student's screen. */ summon: (t: Tile) => void; lower: (id: string) => void; mute: (id: string) => void }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }, away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", key); document.addEventListener("pointerdown", away);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", away); };
  }, [open]);
  const turn = (t: Tile) => t.hand || Infinity, all = [...tiles].sort((a, b) => Number(b.teacher) - Number(a.teacher) || (turn(a) === turn(b) ? Number(b.me) - Number(a.me) || a.name.localeCompare(b.name) : turn(a) - turn(b)));
  const small = "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-sunken [&_svg]:size-4.5";
  return (
    <div ref={box}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-9 cursor-pointer items-center gap-2 rounded-full bg-(--soft) py-1 pr-3.5 pl-1.5 text-sm font-medium text-(--soft-on) transition-[filter] hover:brightness-95">
        <span className="flex -space-x-2">{all.slice(0, 3).map((t) => <Avatar key={t.id} name={t.name} className={cx("size-7 text-[0.65rem] ring-2 transition-shadow", t.speaking ? "z-1 ring-[#4db6ac]" : "ring-(--under)")} />)}</span>
        <span className="num">{tiles.length} here</span>
      </button>
      {open && <section data-keep aria-label="Everyone here" className="absolute top-full right-3 z-30 mt-1 flex max-h-[min(30rem,60dvh)] w-80 max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-2xl sm:right-4">
        <header className="flex items-center gap-2 py-2.5 pr-2.5 pl-5"><h2 className="flex-1 text-base!">Everyone here</h2><Badge tone="brand"><span className="num">{tiles.length}</span></Badge><button type="button" title="Close" onClick={() => setOpen(false)} className={cx(small, "text-muted")}><X aria-hidden /><span className="sr-only">Close</span></button></header>
        <ul className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-3">{all.map((t) => (
          <li key={t.id} className={cx("flex min-h-13 items-center gap-3 rounded-2xl px-2.5", t.hand > 0 && "bg-warn-soft")}>
            <Avatar name={t.name} className={cx("size-9 text-sm ring-2 transition-shadow", t.speaking ? "ring-brand" : "ring-transparent")} />
            <span className="min-w-0 flex-1 truncate font-medium">{t.name}{t.me && <span className="font-normal text-muted"> (you)</span>}</span>
            {t.teacher && <Badge tone="brand">Teacher</Badge>}
            {t.hand > 0 && (canTeach ? <button type="button" title={`Lower ${t.name}’s hand`} onClick={() => lower(t.id)} className={cx(small, "text-warn")}><Hand aria-hidden /><span className="sr-only">Lower {t.name}’s hand</span></button> : <Hand className="size-4.5 shrink-0 text-warn" aria-label="Hand is up" />)}
            {t.speaking && <><Voice className="text-brand" /><span className="sr-only">Speaking</span></>}
            {canTeach && !t.me && !t.teacher && <button type="button" title={`Call ${t.name}`} onClick={() => summon(t)} className={cx(small, "text-muted hover:text-brand")}><Bell aria-hidden /><span className="sr-only">Call {t.name}</span></button>}
            {t.mic ? canTeach && !t.me && !t.teacher ? <button type="button" title={`Mute ${t.name}`} onClick={() => mute(t.id)} className={cx(small, "text-brand")}><Mic aria-hidden /><span className="sr-only">Mute {t.name}</span></button> : <Mic className="size-4.5 shrink-0 text-brand" aria-label="Microphone on" /> : <MicOff className="size-4.5 shrink-0 text-muted/70" aria-label="Muted" />}
          </li>))}
        </ul>
        {tiles.length === 1 && <p className="px-5 pb-5 text-sm text-muted">Only you so far. Everyone shows up here as they join.</p>}
      </section>}
    </div>
  );
}
