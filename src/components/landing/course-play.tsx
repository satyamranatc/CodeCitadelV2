"use client";
import { useEffect, useRef, useState } from "react";
import type { PathId, Stage as Data } from "@/lib/path/types";
import type { ArtName } from "@/lib/roadmaps";
import { Stage } from "../path/stage";
import { WORLD } from "../path/world";
import { RoadArt } from "../roadmap-art";
import { cx } from "../ui";
import { Look } from "./pointer";

export interface CoursePreview { id: PathId; name: string; line: string; art: ArtName; guide: string; levels: string[]; chapters: number; stage: Data; say: string }

/** The three courses, each with a real scene from its first chapters to play with. The scene's code is fetched when somebody is near it. */
export function CoursePlay({ items }: { items: CoursePreview[] }) {
  const [on, setOn] = useState(0), [near, setNear] = useState(false), [cheer, setCheer] = useState(0), box = useRef<HTMLDivElement>(null), c = items[on]!, world = WORLD[c.id];
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { seen.disconnect(); setNear(true); } }, { rootMargin: "500px" });
    seen.observe(box.current!);
    return () => seen.disconnect();
  }, []);
  return (
    <Look className={cx("grid gap-5 rounded-[2rem] p-4 transition-colors duration-500 sm:p-8 lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-10 lg:p-10", world.ground)}>
      <div className="flex min-w-0 flex-col">
        <div role="group" aria-label="Pick a course" className="grid grid-cols-3 gap-2 lg:grid-cols-1">
          {items.map((x, i) => (
            <button key={x.id} type="button" aria-pressed={i === on} onClick={() => { setOn(i); setCheer((n) => n + 1); }} className={cx("flex min-w-0 items-center gap-4 rounded-2xl p-2 text-left transition-colors max-lg:flex-col max-lg:gap-1 max-lg:text-center lg:p-3", i === on ? "bg-surface" : "hover:bg-surface/55")}>
              <span key={i === on ? cheer : 0} data-look className={cx("shrink-0", i === on && cheer > 0 && "hop")}><RoadArt name={x.art} className="size-16 lg:size-20" /></span>
              <span className="min-w-0"><span className="block leading-tight font-semibold lg:text-lg">{x.id === "coa" ? "Computer" : x.name}<span className="sr-only"> course</span></span><span className="mt-0.5 block text-muted max-lg:hidden">{x.line}</span></span>
            </button>
          ))}
        </div>
        <div className="mt-8 max-lg:hidden">
          <p className="num font-semibold">{c.levels.length} levels, {c.chapters} chapters</p>
          <ol className="mt-3 space-y-2.5">{c.levels.map((l, i) => <li key={l} className="flex items-center gap-3"><span aria-hidden className={cx("num grid size-8 place-items-center rounded-full border-2 bg-surface text-sm font-semibold", world.way)}>{i + 1}</span>{l}</li>)}</ol>
        </div>
      </div>
      <div ref={box} className="min-w-0 rounded-3xl bg-surface p-4 sm:p-7">
        <p className="mb-5 max-w-[60ch] text-lg">{c.say}</p>
        <div className="min-h-[26rem]">{near ? <Stage key={c.id} stage={c.stage} onDone={() => setCheer((n) => n + 1)} /> : <div className="h-96 rounded-2xl bg-sunken" />}</div>
      </div>
    </Look>
  );
}
