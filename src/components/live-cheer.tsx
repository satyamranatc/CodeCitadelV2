"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { CHEERS, SAYS, type Cheer } from "@/lib/live-direct";
import { ping } from "./ping";
import { cx } from "./ui";

interface Up { id: number; k: Cheer; name: string; x: number }
const LASTS_MS = 3800, MOST = 24;
let flying: Up[] = [], next = 0;
const ears = new Set<() => void>(), tell = () => { for (const f of [...ears]) f(); }, NONE: Up[] = [];
const word = (k: Cheer) => (k in SAYS ? SAYS[k as keyof typeof SAYS] : null);
/** Something someone sent to the class. A teacher may be looking at another window, so words for them also make a sound and stay a little longer. */
export function showCheer(k: Cheer, name: string, teacher: boolean) {
  const up = { id: ++next, k, name: name.split(" ")[0]!, x: 4 + ((next * 37) % 26) };
  flying = [...flying.slice(1 - MOST), up]; tell();
  setTimeout(() => { flying = flying.filter((f) => f !== up); tell(); }, LASTS_MS);
  // A question also raises the hand, which has a message of its own.
  if (teacher && word(k) && k !== "question") { ping(); toast(`${name}: ${word(k)![1]}`, { id: `say:${name}` }); }
}
/** Everything that was just sent, floating up the left side where it covers little of the code. */
export function Cheers({ small }: { small?: boolean }) {
  const all = useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => flying, () => NONE);
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">{all.map((f) => { const w = word(f.k); return (
      <div key={f.id} style={{ left: `${small ? 4 : f.x}%` }} className={cx("cheer absolute flex flex-col items-start gap-1", small ? "bottom-14" : "bottom-28")}>
        {w ? <span className="flex items-center gap-2 rounded-2xl rounded-bl-md bg-white px-3.5 py-2 text-sm font-medium text-[#0f172a] shadow-lg"><span aria-hidden className={small ? "text-lg" : "text-2xl"}>{w[0]}</span><span>{w[1]}<span className="block text-xs font-normal text-[#475569]">{f.name}</span></span></span>
          : <><span role="img" aria-label={f.k} className={small ? "text-3xl" : "text-5xl"}>{CHEERS[f.k as keyof typeof CHEERS]}</span><span className="rounded-full bg-black/55 px-2 py-0.5 text-xs text-white">{f.name}</span></>}
      </div>); })}</div>
  );
}
/** Claps and small words. It stays open, because one clap is rarely enough. */
export function CheerPad({ canTeach, send, ask, close }: { canTeach: boolean; send: (k: Cheer) => void; ask: () => void; close: () => void }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); }, away = (e: PointerEvent) => { if (!box.current?.parentElement?.contains(e.target as Node)) close(); };
    document.addEventListener("keydown", key); document.addEventListener("pointerdown", away);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", away); };
  }, [close]);
  return (
    <section ref={box} data-keep aria-label="React" className="absolute bottom-full left-1/2 z-30 mb-1 w-88 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 animate-[pop_180ms_ease-out] rounded-3xl border border-line bg-surface p-3 text-ink shadow-2xl">
      <div className="grid grid-cols-6">{Object.entries(CHEERS).map(([k, face]) => <button key={k} type="button" aria-label={k} onClick={() => send(k as Cheer)} className="grid h-13 cursor-pointer place-items-center rounded-2xl text-3xl transition-[background-color,scale] hover:scale-115 hover:bg-brand-soft active:scale-90">{face}</button>)}</div>
      {!canTeach && <div className="mt-2 grid grid-cols-2 gap-2">{Object.entries(SAYS).map(([k, [face, text]]) => <button key={k} type="button" onClick={() => { if (k === "question") ask(); else send(k as Cheer); close(); }} className={cx("flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl px-3 text-left text-sm leading-tight font-medium transition-[background-color,scale] active:scale-97", k === "question" ? "bg-brand text-on-brand hover:bg-brand-strong" : "bg-sunken hover:bg-brand-soft")}><span aria-hidden className="text-xl">{face}</span>{text}</button>)}</div>}
    </section>
  );
}
