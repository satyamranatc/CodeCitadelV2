"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { plan, type Show } from "@/lib/sheet-show";
import { ChevronLeft, ChevronRight, Pause, Play, Repeat } from "./icons";
import { SheetPicture } from "./sheet-picture";
import { cx } from "./ui";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const round = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border transition-colors disabled:cursor-default disabled:opacity-40 [&_svg]:size-5", plain = "border-line-strong bg-surface text-ink hover:bg-sunken";

/** Plays a moving sheet once when it comes into view. The reader can stop it, go step by step, and see it again. Without motion, each step simply stands there finished. */
export function SheetPlayer(show: Show) {
  const planned = useMemo(() => plan(show), [show]), { beats, all } = planned, [ms, setMs] = useState(0), [on, setOn] = useState(false), box = useRef<HTMLDivElement>(null), seen = useRef(false), clock = useRef(0);
  const step = Math.max(0, beats.findLastIndex((b) => ms >= b.from)), over = ms >= all - 1;
  const go = useCallback((t: number) => { clock.current = Math.min(all - 1, Math.max(0, t)); setMs(clock.current); }, [all]);
  /** One step alone: it plays to its end and waits there. */
  const [until, setUntil] = useState<number | null>(null);
  useEffect(() => {
    if (!on) return; let f = 0, last = 0; const end = until === null ? all - 1 : beats[until]!.from + beats[until]!.all - 1;
    const tick = (now: number) => { if (last) go(Math.min(end, clock.current + Math.min(60, now - last))); last = now; if (clock.current >= end) { setOn(false); return; } f = requestAnimationFrame(tick); };
    f = requestAnimationFrame(tick); return () => cancelAnimationFrame(f);
  }, [on, all, beats, go, until]);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const o = new IntersectionObserver(([e]) => { if (!e) return; if (e.isIntersecting && !seen.current) { seen.current = true; if (still()) go(beats[0]!.all - 1); else setOn(true); } else if (!e.isIntersecting && e.intersectionRatio === 0) setOn(false); }, { threshold: [0, 0.55] });
    o.observe(el); return () => o.disconnect();
  }, [beats, go]);
  const to = (i: number) => { const b = beats[i]!; if (still()) { go(b.from + b.all - 1); return; } go(b.from); setUntil(i); setOn(true); };
  const play = () => { if (on) { setOn(false); return; } if (still()) { to(over ? 0 : Math.min(beats.length - 1, step + 1)); return; } setUntil(null); if (over) go(0); setOn(true); };
  return (
    <div ref={box}>
      <SheetPicture show={show} ms={ms} planned={planned} />
      <div className="mx-auto mt-5 max-w-[38rem]">
        {/* All sentences lie on top of each other, so that the longest one decides the height and nothing jumps. */}
        <ol className="grid">{beats.map((b, i) => <li key={i} aria-hidden={i !== step} className={cx("col-start-1 row-start-1 text-lg leading-snug font-medium text-balance transition-opacity duration-200", i === step ? "opacity-100" : "invisible opacity-0")}>{b.step.say}</li>)}</ol>
        <div className="mt-4 flex items-center gap-2">
          <button type="button" onClick={play} aria-label={on ? "Stop" : over ? "Play again" : "Play"} className={cx(round, "border-brand bg-brand text-on-brand hover:bg-brand-strong")}>{on ? <Pause aria-hidden /> : over ? <Repeat aria-hidden /> : <Play aria-hidden />}</button>
          <button type="button" onClick={() => to(step - 1)} disabled={!step} aria-label="One step back" className={cx(round, plain)}><ChevronLeft aria-hidden /></button>
          <button type="button" onClick={() => to(step + 1)} disabled={step === beats.length - 1} aria-label="One step on" className={cx(round, plain)}><ChevronRight aria-hidden /></button>
          <div aria-hidden className="ml-2 flex h-1.5 min-w-0 flex-1 gap-1">{beats.map((b, i) => <span key={i} className="relative h-full flex-1 overflow-hidden rounded-full bg-line"><span className="absolute inset-0 origin-left bg-brand" style={{ transform: `scaleX(${Math.min(1, Math.max(0, (ms - b.from + 20) / b.all))})` }} /></span>)}</div>
          <p className="num shrink-0 pl-1 text-base text-muted">{step + 1} of {beats.length}</p>
        </div>
      </div>
    </div>
  );
}
