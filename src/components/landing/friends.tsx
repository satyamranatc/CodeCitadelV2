"use client";
import { useState } from "react";
import type { ArtName } from "@/lib/roadmaps";
import { RoadArt } from "../roadmap-art";
import { cx, LinkButton } from "../ui";
import { Look } from "./pointer";

export interface Friend { slug: string; name: string; art: ArtName; plain: string; chapters: number; minutes: number }

/** The subjects whose notes are written, as characters. They watch the pointer, and whoever is poked hops and introduces itself. */
export function Friends({ items }: { items: Friend[] }) {
  const [on, setOn] = useState(0), [hops, setHops] = useState(0), f = items[on]!;
  const poke = (i: number) => { setOn(i); setHops((n) => n + 1); };
  return (
    <Look className="relative isolate overflow-hidden rounded-[2rem] bg-brand-soft px-4 pt-6 sm:px-10 sm:pt-10">
      <span aria-hidden className="dots -z-1" /><span aria-hidden className="dots-lit -z-1" />
      <div className="relative mx-auto max-w-5xl rounded-3xl bg-surface p-5 sm:p-7" aria-live="polite">
        <div key={f.slug} className={cx("flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-10", hops > 0 && "animate-[pop_320ms_ease-out]")}>
          <div className="sm:min-h-24"><h3 className="text-2xl">{f.name}</h3><p className="mt-1.5 max-w-[46ch] text-lg text-muted max-sm:min-h-14">{f.plain}</p></div>
          <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-end sm:gap-2"><LinkButton href={`/notes/${f.slug}`}>Read the notes</LinkButton><p className="num text-muted">{f.chapters} chapters, {f.minutes} min</p></div>
        </div>
        <span aria-hidden className="absolute -bottom-2.5 size-6 -translate-x-1/2 rotate-45 rounded-sm bg-surface transition-[left] duration-500 ease-[cubic-bezier(0.2,0.9,0.2,1.1)] max-md:hidden" style={{ left: `${((on + 0.5) / items.length) * 100}%` }} />
      </div>
      <div role="group" aria-label="Pick a subject" className="mx-auto mt-5 flex max-w-5xl flex-wrap justify-center pb-5 sm:mt-7 sm:pb-8 md:flex-nowrap">
        {items.map((x, i) => (
          <button key={x.slug} type="button" aria-pressed={i === on} onClick={() => poke(i)} className="group w-1/4 min-w-0 rounded-2xl px-0.5 pb-2 md:w-auto md:flex-1">
            <span key={i === on ? hops : 0} data-look style={{ "--blink": `${i * 0.7}s` } as React.CSSProperties} className={cx("block", i === on && hops > 0 && "hop")}>
              <RoadArt name={x.art} className={cx("mx-auto w-full max-w-32 transition-transform duration-300 ease-out group-hover:-translate-y-1.5", i === on ? "" : "scale-90")} />
            </span>
            <span className={cx("mt-1 block text-center text-sm leading-tight transition-colors sm:text-base", i === on ? "font-semibold" : "text-muted group-hover:text-ink")}>{x.name.replace(/ for .*/, "").replace("Generative AI", "Gen AI")}</span>
          </button>
        ))}
      </div>
    </Look>
  );
}
