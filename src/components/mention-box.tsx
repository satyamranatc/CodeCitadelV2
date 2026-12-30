"use client";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type RefObject } from "react";
import { addName, aethriaTyped, callsAethria, cutAt, putName, typedAt, type Mention, type Suggestion } from "@/lib/mentions";
import { hears, unheard } from "./aethria-call";
import { BookOpen, Briefcase, Dumbbell, Globe, Play, type Icon } from "./icons";
import { Avatar, cx } from "./ui";

const SIGN: Record<Exclude<Suggestion["what"], "Person">, Icon> = { Course: Play, Notes: BookOpen, Practice: Dumbbell, Career: Briefcase, Page: Globe };
/** What was found before, so going back a letter asks nothing. */
const known = new Map<string, Suggestion[]>(), TALL = 300, NONE: Mention[] = [];
async function find(words: string, inClass: string | undefined, signal: AbortSignal) {
  const key = `${inClass ?? ""}|${words.trim().toLowerCase()}`, had = known.get(key); if (had) return had;
  const r = await fetch(`/api/mentions?${new URLSearchParams({ q: words.trim(), ...(inClass && { in: inClass }) })}`, { signal, cache: "no-store" }), found = r.ok ? ((await r.json()) as { found: Suggestion[] }).found : [];
  if (known.size > 200) known.clear(); if (r.ok) known.set(key, found);
  return found;
}

let inset: number | null = null;
/** Older Safari on an iPhone keeps 3 pixels free on both sides inside every textarea, and says so nowhere. Two letters in a box they only just fit in give it away: there they need a second line. */
function insetOf() {
  if (inset !== null) return inset;
  if (!CSS.supports("-webkit-touch-callout", "none")) return (inset = 0);
  const look = "position:fixed;top:0;left:0;visibility:hidden;margin:0;padding:0;border:0;font:16px/20px monospace;", word = document.createElement("span"), t = document.createElement("textarea");
  word.style.cssText = look; word.textContent = t.value = "MM"; document.body.append(word, t);
  t.style.cssText = `${look}width:${word.getBoundingClientRect().width + 2}px;height:0;min-height:0;overflow:hidden;white-space:pre-wrap;word-break:break-all`;
  inset = t.scrollHeight > 30 ? 3 : 0; word.remove(); t.remove(); return inset;
}

/**
 * A box to write in where an @ names somebody or something. A list opens under it with people, courses, notes and pages. What is
 * picked goes into the text as plain words, and `onName` tells the page its link. The page keeps those and sends the ones still in the text.
 *
 * A textarea has one colour for all its words. So once somebody is named, the same words are drawn right behind it with the names as tags,
 * and its own letters turn clear. The cursor, the selection and the keyboard stay the real ones.
 */
export function MentionBox({ value, onText, onName, names = NONE, inClass, quiet, wrap, className, onKeyDown, onBlur, ref, ...rest }: Omit<ComponentProps<"textarea">, "value" | "onChange" | "ref"> & {
  ref?: RefObject<HTMLTextAreaElement | null>; value: string; onText: (text: string) => void; onName: (m: Mention) => void; /** Named before, in words that were put back. */ names?: Mention[];
  /** Written in this class, so its people are offered. */ inClass?: string; /** Aethria reads this anyway, so her name brings nobody out. */ quiet?: boolean; /** For the box around the box. */ wrap?: string;
}) {
  const own = useRef<HTMLTextAreaElement>(null), box = ref ?? own, id = useId(), list = useRef<HTMLUListElement>(null), drawn = useRef<HTMLDivElement>(null), [picked, setPicked] = useState<Mention[]>([]);
  const [typed, setTyped] = useState<{ at: number; words: string; cursor: number; up: boolean; /** How tall the list may be, in pixels. */ most: number } | null>(null), [found, setFound] = useState<Suggestion[]>([]), [on, setOn] = useState(-1);
  const done = names.length ? [...names, ...picked] : picked, her = quiet ? null : aethriaTyped(value), parts = cutAt(value, her ? addName(done, { name: her, href: "" }) : done), tagged = parts.some((p) => typeof p !== "string");
  /** Keeps the drawn words on top of the written ones: as far scrolled, and as narrow when a scrollbar takes some room. */
  const follow = () => { const el = box.current, d = drawn.current; if (el && d) { d.style.transform = `translateY(${-el.scrollTop}px)`; d.style.marginRight = `${el.offsetWidth - el.clientWidth - 2 * el.clientLeft}px`; d.style.paddingInline = `${insetOf()}px`; } };
  useLayoutEffect(follow);
  const words = typed?.words, open = typed !== null && found.length > 0;
  useEffect(() => {
    if (words === undefined) return;
    const stop = new AbortController(), timer = setTimeout(() => find(words, inClass, stop.signal).then((f) => { if (stop.signal.aborted) return; setFound(f); setOn(words.trim() ? 0 : -1); }, () => {}), 120);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [words, inClass]);
  useEffect(() => { list.current?.querySelector("[aria-selected='true']")?.scrollIntoView({ block: "nearest" }); }, [on]);

  const close = () => { setTyped(null); setFound([]); };
  function look(el: HTMLTextAreaElement) {
    const now = el.selectionStart === el.selectionEnd ? typedAt(el.value, el.selectionStart, done) : null;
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
    const m = { name: s.name, href: s.href }; setPicked(addName(picked, m)); onName(m);
    write(next.text); close();
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(next.cursor, next.cursor); });
  }
  return (
    <div className={cx("relative min-w-0 flex-1", wrap)}>
      {tagged && <div data-mirror aria-hidden className={cx("w-full", className, "pointer-events-none absolute! inset-0 overflow-hidden! break-words whitespace-pre-wrap")}>
        <div ref={drawn}>{parts.map((p, i) => (typeof p === "string" ? p : <span key={i} className="name-tag">@{p.name}</span>))}{"\u200b"}</div>
      </div>}
      <textarea data-writes {...rest} ref={box} className={cx("relative block w-full", className, tagged && "bg-transparent! text-transparent! caret-ink")} value={value} onScroll={follow} aria-autocomplete="list" aria-controls={open ? id : undefined} aria-activedescendant={open && on >= 0 ? `${id}-${on}` : undefined}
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
