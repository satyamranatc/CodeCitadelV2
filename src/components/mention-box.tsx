"use client";
import { useEffect, useId, useRef, useState, type ComponentProps, type RefObject } from "react";
import { addName, callsAethria, putName, typedAt, type Mention, type Suggestion } from "@/lib/mentions";
import { hears, unheard } from "./aethria-call";
import { BookOpen, Briefcase, Dumbbell, Globe, Play, type Icon } from "./icons";
import { Avatar, cx } from "./ui";

const SIGN: Record<Exclude<Suggestion["what"], "Person">, Icon> = { Course: Play, Notes: BookOpen, Practice: Dumbbell, Career: Briefcase, Page: Globe };
/** What was found before, so going back a letter asks nothing. */
const known = new Map<string, Suggestion[]>(), TALL = 300;
async function find(words: string, inClass: string | undefined, signal: AbortSignal) {
  const key = `${inClass ?? ""}|${words.trim().toLowerCase()}`, had = known.get(key); if (had) return had;
  const r = await fetch(`/api/mentions?${new URLSearchParams({ q: words.trim(), ...(inClass && { in: inClass }) })}`, { signal, cache: "no-store" }), found = r.ok ? ((await r.json()) as { found: Suggestion[] }).found : [];
  if (known.size > 200) known.clear(); if (r.ok) known.set(key, found);
  return found;
}

/**
 * A box to write in where an @ names somebody or something. A list opens under it with people, courses, notes and pages. What is
 * picked goes into the text as plain words, and `onName` tells the page its link. The page keeps those and sends the ones still in the text.
 */
export function MentionBox({ value, onText, onName, inClass, quiet, wrap, className, onKeyDown, onBlur, ref, ...rest }: Omit<ComponentProps<"textarea">, "value" | "onChange" | "ref"> & {
  ref?: RefObject<HTMLTextAreaElement | null>; value: string; onText: (text: string) => void; onName: (m: Mention) => void;
  /** Written in this class, so its people are offered. */ inClass?: string; /** Aethria reads this anyway, so her name brings nobody out. */ quiet?: boolean; /** For the box around the box. */ wrap?: string;
}) {
  const own = useRef<HTMLTextAreaElement>(null), box = ref ?? own, id = useId(), list = useRef<HTMLUListElement>(null), picked = useRef<Mention[]>([]);
  const [typed, setTyped] = useState<{ at: number; words: string; cursor: number; up: boolean; /** How tall the list may be, in pixels. */ most: number } | null>(null), [found, setFound] = useState<Suggestion[]>([]), [on, setOn] = useState(-1);
  const words = typed?.words, open = typed !== null && found.length > 0;
  useEffect(() => {
    if (words === undefined) return;
    const stop = new AbortController(), timer = setTimeout(() => find(words, inClass, stop.signal).then((f) => { if (stop.signal.aborted) return; setFound(f); setOn(words.trim() ? 0 : -1); }, () => {}), 120);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [words, inClass]);
  useEffect(() => { list.current?.querySelector("[aria-selected='true']")?.scrollIntoView({ block: "nearest" }); }, [on]);

  const close = () => { setTyped(null); setFound([]); };
  function look(el: HTMLTextAreaElement) {
    const now = el.selectionStart === el.selectionEnd ? typedAt(el.value, el.selectionStart, picked.current) : null;
    if (!now) { if (typed) close(); return; }
    // Above the box when the keyboard or the end of the screen leaves too little room below.
    const r = el.getBoundingClientRect(), seen = window.visualViewport, around = el.closest("[role=dialog]")?.getBoundingClientRect();
    const below = Math.min(seen ? seen.height + seen.offsetTop : window.innerHeight, around?.bottom ?? Infinity) - r.bottom, above = r.top - Math.max(seen?.offsetTop ?? 0, around?.top ?? 0);
    const up = typed?.up ?? (below < TALL && above > below);
    // It never reaches past the window it is in, and always shows two names and a bit of the third.
    setTyped({ ...now, cursor: el.selectionStart, up, most: Math.max(132, Math.min(288, (up ? above : below) - 16)) });
  }
  function write(text: string) {
    onText(text);
    if (quiet || callsAethria(text) === callsAethria(value)) return;
    if (callsAethria(text)) hears(); else unheard();
  }
  function pick(s: Suggestion) {
    const el = box.current; if (!el || !typed) return;
    const next = putName(value, typed.at, typed.cursor, s.name);
    if (el.maxLength > 0 && next.text.length > el.maxLength) return close();
    const m = { name: s.name, href: s.href }; picked.current = addName(picked.current, m); onName(m);
    write(next.text); close();
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(next.cursor, next.cursor); });
  }
  return (
    <div className={cx("relative min-w-0 flex-1", wrap)}>
      <textarea data-writes {...rest} ref={box} className={cx("block w-full", className)} value={value} aria-autocomplete="list" aria-controls={open ? id : undefined} aria-activedescendant={open && on >= 0 ? `${id}-${on}` : undefined}
        onChange={(e) => { write(e.target.value); look(e.target); }} onSelect={(e) => look(e.currentTarget)} onBlur={(e) => { close(); onBlur?.(e); }}
        onKeyDown={(e) => {
          if (open && !e.nativeEvent.isComposing) {
            const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
            if (step) { e.preventDefault(); setOn(on < 0 ? (step > 0 ? 0 : found.length - 1) : (on + step + found.length) % found.length); return; }
            if ((e.key === "Enter" || e.key === "Tab") && !e.shiftKey && found[on]) { e.preventDefault(); e.stopPropagation(); pick(found[on]); return; }
            if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
          }
          onKeyDown?.(e);
        }} />
      <span role="status" className="sr-only">{open ? `${found.length} to choose from. Use the arrow keys, then Enter.` : ""}</span>
      {open && (
        <ul ref={list} id={id} style={{ maxHeight: typed.most }} role="listbox" aria-label="People, courses, notes and pages" data-names className={cx("absolute left-0 z-30 w-full max-w-sm min-w-64 animate-[pop_140ms_ease-out] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-1.5 text-base text-ink shadow-[0_24px_60px_-24px_rgb(15_23_42/0.45)]", typed.up ? "bottom-full mb-2" : "top-full mt-2")}>
          {found.map((s, i) => { const Sign = s.what !== "Person" && SIGN[s.what]; return (
            // The box keeps the cursor, also when a line is tapped.
            <li key={s.href} id={`${id}-${i}`} role="option" aria-selected={i === on} onPointerDown={(e) => { if (e.pointerType === "mouse") e.preventDefault(); }} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(s)} onPointerMove={(e) => { if (e.pointerType === "mouse" && i !== on) setOn(i); }} className={cx("flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2.5 py-1.5", i === on && "bg-brand-soft")}>
              {Sign ? <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-sunken text-muted"><Sign className="size-4.5" /></span> : <Avatar name={s.name} photo={s.photo} className="size-8 text-xs" />}
              <span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-medium">{s.name}</span><span className="block truncate text-sm text-muted">{s.about}</span></span>
            </li>); })}
        </ul>
      )}
    </div>
  );
}
