"use client";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { Suggestion } from "@/lib/suggest";
import { cx } from "./ui";

export interface Offer { from: number; items: Suggestion[]; on: number; /** How many letters of it are typed already. */ typed: number; left: number; top: number; /** Where the line begins, for when the list has to open upwards. */ line: number }
const WIDE = 340, TALL = 264;

/** The list under the cursor. It floats above everything, so a small notebook cell can't cut it off. */
export function SuggestBox({ offer, id, onPick, onClose }: { offer: Offer; id: string; onPick: (i: number) => void; onClose: () => void }) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { list.current?.children[offer.on]?.scrollIntoView({ block: "nearest" }); }, [offer.on]);
  // Scrolling moves the code away from under the list.
  useEffect(() => {
    const away = (e: Event) => { if (!list.current?.contains(e.target as Node)) onClose(); };
    window.addEventListener("scroll", away, true); window.addEventListener("resize", away);
    return () => { window.removeEventListener("scroll", away, true); window.removeEventListener("resize", away); };
  }, [onClose]);
  const { typed } = offer, wide = Math.min(WIDE, window.innerWidth - 16), up = offer.top + TALL > window.innerHeight && offer.line > TALL;
  return createPortal(
    <ul ref={list} id={id} role="listbox" aria-label="Suggestions" style={{ left: Math.max(8, Math.min(offer.left, window.innerWidth - wide - 8)), width: wide, maxHeight: TALL, ...(up ? { bottom: window.innerHeight - offer.line + 4 } : { top: offer.top + 4 }) }} className="fixed z-50 overflow-y-auto overscroll-contain rounded-xl border border-line-strong bg-surface p-1 shadow-lg">
      {offer.items.map((s, i) => (
        // The editor keeps the cursor, also when an item is tapped.
        <li key={s.label} id={`${id}-${i}`} role="option" aria-selected={i === offer.on} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(i)} className={cx("flex min-h-9 cursor-pointer items-baseline gap-3 rounded-lg px-2.5 py-1.5 pointer-coarse:min-h-11 pointer-coarse:items-center", i === offer.on ? "bg-brand-soft" : "hover:bg-sunken")}>
          <span className="shrink-0 font-mono text-[0.8125rem] text-ink">{s.label.toLowerCase().startsWith(s.label.slice(0, typed).toLowerCase()) && typed ? <><b className="font-semibold text-brand-strong">{s.label.slice(0, typed)}</b>{s.label.slice(typed)}</> : s.label}</span>
          <span className="min-w-0 flex-1 truncate text-right text-sm text-muted">{s.about}</span>
        </li>))}
    </ul>, document.body);
}
