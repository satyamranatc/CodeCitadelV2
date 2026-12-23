"use client";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState } from "react";
import { askGuide } from "@/server/actions/path";
import { AETHRIA } from "@/lib/aethria";
import { AethriaMini } from "../aethria-mascot";
import { Send, X } from "../icons";
import { cx } from "../ui";
import { Rich } from "./world";

type Want = "simple" | "example" | "quiz" | "ask";
export interface Talk { id: number; you: string; say: string | null; bad?: boolean }
const CHIPS: [Want, string][] = [["simple", "Explain it more simply"], ["example", "Give me an example"], ["quiz", "Ask me a question"]];

/** What has been said with the guide. It lives in the room, so it's still there after the panel is closed. */
export function useGuide(where: { path: string; key: string }) {
  const [open, setOpen] = useState(false), [talk, setTalk] = useState<Talk[]>([]), [busy, setBusy] = useState(false);
  const ask = async (step: number, want: Want, you: string) => {
    if (busy) return; const id = Date.now(); setOpen(true); setBusy(true); setTalk((t) => [...t, { id, you, say: null }]);
    const r = await askGuide({ ...where, step, want, question: want === "ask" ? you.slice(0, 400) : "" }).catch(() => ({ ok: false as const, message: "I can’t be reached right now. Check your connection." }));
    setTalk((t) => t.map((x) => (x.id === id ? { ...x, say: r.ok ? (r.data ?? "") : r.message, bad: !r.ok } : x))); setBusy(false);
  };
  return { open, setOpen, talk, busy, ask };
}

/** The guide is Aethria in every course, the same one as in Messages and the community: at the side on a computer, from below on a phone. */
export function Guide({ g, step, scene }: { g: ReturnType<typeof useGuide>; step: number; scene: string }) {
  const [text, setText] = useState(""), end = useRef<HTMLDivElement>(null), box = useRef<HTMLElement>(null);
  useEffect(() => { if (g.open) end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [g.open, g.talk]);
  useEffect(() => { if (g.open) box.current?.focus(); }, [g.open]);
  const send = () => { if (text.trim().length < 2 || g.busy) return; void g.ask(step, "ask", text.trim()); setText(""); };
  return <AnimatePresence>{g.open && <m.aside ref={box} tabIndex={-1} aria-label={`${AETHRIA.name}, your guide`} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Escape") g.setOpen(false); }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }} transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }} className="fixed z-40 flex flex-col overflow-hidden border border-line bg-surface shadow-2xl outline-none max-sm:inset-x-0 max-sm:bottom-0 max-sm:h-[72dvh] max-sm:rounded-t-3xl sm:right-5 sm:bottom-24 sm:h-[min(38rem,calc(100dvh-12rem))] sm:w-96 sm:rounded-3xl">
    <header className="flex items-center gap-3 border-b border-line py-2.5 pr-2.5 pl-4"><AethriaMini className="size-12 shrink-0" /><div className="min-w-0 flex-1"><p className="leading-tight font-semibold">{AETHRIA.name}</p><p className="truncate text-sm text-muted">{scene}</p></div><button type="button" aria-label="Close the guide" onClick={() => g.setOpen(false)} className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-sunken"><X className="size-5" /></button></header>
    <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-4" aria-live="polite"><p className="max-w-[90%] rounded-2xl rounded-tl-md bg-sunken px-4 py-3">I know the scene you’re looking at. What would help?</p>
      {g.talk.map((t) => <div key={t.id} className="space-y-2.5"><p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-md bg-brand px-4 py-2.5 break-words text-on-brand">{t.you}</p>{t.say === null ? <p className="flex w-fit gap-1.5 rounded-2xl rounded-tl-md bg-sunken px-4 py-4"><span className="sr-only">Thinking</span>{[0, 1, 2].map((i) => <i key={i} className="size-2 animate-[pulse-dot_1.2s_infinite] rounded-full bg-muted" style={{ animationDelay: `${i * 180}ms` }} />)}</p> : <p className={cx("max-w-[92%] rounded-2xl rounded-tl-md px-4 py-3 break-words whitespace-pre-line", t.bad ? "bg-gold-soft" : "bg-sunken")}><Rich className="bg-surface!">{t.say}</Rich></p>}</div>)}<div ref={end} /></div>
    <div className="border-t border-line p-3"><div className="mb-2.5 flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">{CHIPS.map(([w, label]) => <button key={w} type="button" disabled={g.busy} onClick={() => void g.ask(step, w, label)} className="min-h-10 shrink-0 rounded-full bg-brand-soft px-3.5 text-sm font-medium text-brand-strong hover:bg-brand-pale disabled:opacity-60">{label}</button>)}</div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}><input value={text} maxLength={400} onChange={(e) => setText(e.target.value)} aria-label="Your question" placeholder="Ask anything about this" className="field" /><button type="submit" aria-label="Send" disabled={g.busy || text.trim().length < 2} className="grid size-11 shrink-0 place-items-center rounded-lg bg-brand text-on-brand disabled:opacity-50"><Send className="size-5" /></button></form><p className="mt-2 text-center text-xs text-muted">AI can be wrong. The course itself is checked.</p></div>
  </m.aside>}</AnimatePresence>;
}
