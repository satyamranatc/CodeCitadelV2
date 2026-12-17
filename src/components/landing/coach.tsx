"use client";
import { useRef, useState } from "react";
import { Bubble, You } from "../hand";
import { RoadArt } from "../roadmap-art";
import { cx } from "../ui";
import { Look } from "./pointer";

const SAID = [
  ["Introducing yourself", "Myself Rahul, I am from Indore.", "I’m Rahul, and I’m from Indore.", "“Myself” isn’t used to introduce yourself."],
  ["Your experience", "I am having two years of experience.", "I have two years of experience.", "With things you have, use “have”, not “having”."],
  ["Asking for help", "Please explain me this error.", "Please explain this error to me.", "After “explain”, first say what, then to whom."],
] as const;
const REST = [0.3, 0.55, 0.8, 0.45, 0.95, 0.6, 0.35, 0.75, 1, 0.5, 0.7, 0.3, 0.85, 0.6, 0.4, 0.9, 0.55, 0.35, 0.65, 0.45, 0.8, 0.5, 0.3];

/** What the speaking coach does, in one sentence at a time. The voice rises under the pointer. */
export function Coach() {
  const [at, setAt] = useState(0), wave = useRef<HTMLDivElement>(null), [, you, better, why] = SAID[at]!;
  const stir = (x: number | null) => { const all = wave.current?.children; if (!all) return; const r = wave.current!.getBoundingClientRect(); [...all].forEach((b, i) => { const c = r.left + ((i + 0.5) / all.length) * r.width, near = x === null ? 0 : Math.exp(-(((c - x) / 46) ** 2)); (b as HTMLElement).style.transform = `scaleY(${Math.min(1, REST[i]! * 0.6 + near * 0.7).toFixed(2)})`; }); };
  return (
    <Look className="rounded-[2rem] bg-sunken p-4 sm:p-8">
      <div role="group" aria-label="Pick a sentence" className="flex flex-wrap gap-2">{SAID.map(([name], i) => <button key={name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={cx("min-h-11 rounded-full px-4 font-medium transition-colors", i === at ? "bg-brand text-on-brand" : "bg-surface hover:bg-brand-soft")}>{name}</button>)}</div>
      <div ref={wave} aria-hidden onPointerMove={(e) => stir(e.clientX)} onPointerLeave={() => stir(null)} className="my-6 flex h-16 items-center gap-1 sm:gap-1.5">{REST.map((h, i) => <span key={i} className="h-full flex-1 rounded-full bg-brand-mid transition-transform duration-200 ease-out" style={{ transform: `scaleY(${h * 0.6})` }} />)}</div>
      <div key={at} aria-live="polite" className="space-y-4">
        <div className="flex items-start gap-3 sm:gap-4"><You className="size-12 shrink-0 sm:size-16" /><Bubble className="animate-[pop_300ms_ease-out]"><span className="sr-only">You say: </span><p className="text-lg">{you}</p></Bubble></div>
        <div className="flex items-start justify-end gap-3 sm:gap-4"><Bubble right tone="bg-brand-soft border-brand-pale" className="animate-[pop_300ms_260ms_ease-out_backwards] motion-reduce:animate-none"><span className="sr-only">The coach answers: </span><p className="text-lg font-semibold">{better}</p><p className="mt-1">{why}</p></Bubble><span data-look className="shrink-0"><RoadArt name="robot" className="size-14 sm:size-20" /></span></div>
      </div>
    </Look>
  );
}
