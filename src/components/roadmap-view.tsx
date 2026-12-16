"use client";
import { useId, useState, useSyncExternalStore } from "react";
import { AnimatePresence, LayoutGroup } from "motion/react";
import * as m from "motion/react-m";
import type { RoadmapStep, RoadmapTrack } from "@/lib/roadmaps";
import { Buddy } from "./exam-report";
import { ArrowRight, Check, ChevronRight, Clock } from "./icons";
import Link from "./link";
import { RoadArt } from "./roadmap-art";
import { cx, Panel } from "./ui";

const STORAGE_KEY = "codecitadel:roadmap:done", EMPTY_DONE = "{}";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
};
const readRaw = () => { try { return localStorage.getItem(STORAGE_KEY) ?? EMPTY_DONE; } catch { return EMPTY_DONE; } };
const EASE = [0.2, 0.8, 0.2, 1] as const;

export function RoadmapView({ tracks }: { tracks: RoadmapTrack[] }) {
  const [trackId, setTrackId] = useState(tracks[0]!.id), [open, setOpen] = useState<string | null>(null), tabs = useId();
  const raw = useSyncExternalStore(subscribe, readRaw, () => EMPTY_DONE);
  const done: Record<string, boolean> = (() => { try { return (JSON.parse(raw) as Record<string, boolean> | null) ?? {}; } catch { return {}; } })();
  const toggle = (id: string) => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...done, [id]: !done[id] })); } catch {}
    listeners.forEach((cb) => cb());
  };
  const track = tracks.find((t) => t.id === trackId) ?? tracks[0]!, steps = track.steps, count = steps.filter((s) => done[s.id]).length;
  const here = steps.findIndex((s) => !done[s.id]), finished = here < 0;

  return (
    <div>
      <LayoutGroup id={tabs}>
        <div role="group" aria-label="Choose a path" className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">{tracks.map((t) => {
          const on = t.id === track.id, n = t.steps.filter((s) => done[s.id]).length;
          return <button key={t.id} type="button" aria-pressed={on} onClick={() => { setTrackId(t.id); setOpen(null); }} className={cx("relative isolate flex min-h-12 shrink-0 items-center gap-2.5 rounded-2xl border px-4 font-medium whitespace-nowrap transition-colors", on ? "border-transparent text-on-brand" : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink")}>
            {on && <m.span layoutId="roadmap-pill" aria-hidden className="absolute inset-0 -z-10 rounded-2xl bg-brand" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}{t.name}{n > 0 && <span className={cx("num text-sm", on ? "" : "text-brand-strong")}>{n}/{t.steps.length}</span>}
          </button>;
        })}</div>
      </LayoutGroup>

      <AnimatePresence mode="wait">
        <m.div key={track.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease: EASE }}>
          <section className="rounded-3xl bg-brand-soft p-5 sm:p-8">
            <h2 className="text-2xl sm:text-3xl">{track.name}</h2>
            <p className="mt-2 max-w-[60ch] text-lg">{track.tagline}</p>
            <p className="mt-1.5 max-w-[68ch] text-muted">{track.forWho}</p>
            <p className="mt-3 flex items-center gap-2 text-muted"><Clock className="size-4.5" aria-hidden />About {track.totalTime}, at your own speed</p>
            <Trail steps={steps} done={done} here={here} />
            <p className="mt-4 font-medium" aria-live="polite">{finished ? "You walked the whole road!" : count ? `${count} of ${steps.length} stops done. Next: ${steps[here]!.title}` : "Your little citadel is ready when you are."}</p>
          </section>

          <ol className="mt-4">{steps.map((s, i) => <Stop key={s.id} step={s} index={i} first={i === 0} done={Boolean(done[s.id])} passed={i > 0 && Boolean(done[steps[i - 1]!.id])} here={i === here} open={open === s.id} onOpen={() => setOpen(open === s.id ? null : s.id)} onDone={() => toggle(s.id)} />)}</ol>

          <div className="relative grid grid-cols-[3.5rem_minmax(0,1fr)] md:grid-cols-1">
            <span className="relative h-full md:mx-auto md:h-16 md:w-28"><Road half="top" side={steps.length % 2 ? 1 : -1} passed={finished} /></span>
            <div className={cx("my-4 flex flex-col items-center rounded-3xl border-2 border-dashed px-6 py-8 text-center transition-colors md:mx-auto md:mt-0 md:w-full md:max-w-xl", finished ? "border-brand bg-brand-soft" : "border-line bg-surface")}><Buddy mood={finished ? "great" : "good"} className="size-28" /><h3 className="mt-3 text-xl">{finished ? "You made it. The citadel is yours." : "The citadel waits here"}</h3><p className="mt-1 max-w-[44ch] text-muted">{finished ? "Pick another path, or go and show someone what you built." : "Nobody runs this road. One small stop at a time gets you here."}</p></div>
          </div>
          <p className="mt-2 text-sm text-muted">Your stops are remembered on this device.</p>
        </m.div>
      </AnimatePresence>
    </div>
  );
}

/** The whole road in one line, with the little citadel standing where you are. */
function Trail({ steps, done, here }: { steps: RoadmapStep[]; done: Record<string, boolean>; here: number }) {
  const at = here < 0 ? steps.length : here, total = steps.length;
  return (
    <div aria-hidden className="relative mx-4 mt-4 h-20 max-w-2xl">
      <span className="absolute inset-x-0 bottom-3 h-2 rounded-full bg-surface" /><m.span className="absolute bottom-3 left-0 h-2 rounded-full bg-brand" initial={false} animate={{ width: `${(at / total) * 100}%` }} transition={{ duration: 0.6, ease: EASE }} />
      {[...steps, null].map((s, i) => <span key={i} className={cx("absolute bottom-1.5 size-5 -translate-x-1/2 rounded-full border-4", s && done[s.id] ? "border-brand bg-brand" : s ? "border-surface bg-brand-pale" : "border-surface bg-gold-mark")} style={{ left: `${(i / total) * 100}%` }} />)}
      <m.span className="absolute bottom-4.5 -ml-7 block size-14" initial={false} animate={{ left: `${(at / total) * 100}%` }} transition={{ type: "spring", stiffness: 90, damping: 14 }}><Buddy mood={here < 0 ? "great" : "good"} className="size-14" /></m.span>
    </div>
  );
}

/** Half of the way between two stops. Both halves meet at the same side, running straight down, so the bend has no corner in it. */
function Road({ half, side, passed }: { half: "top" | "bottom"; side: 1 | -1; passed: boolean }) {
  const x = 50 + 26 * side, d = half === "top" ? `M${x} 0 C ${x} 60, 50 40, 50 100` : `M50 0 C 50 60, ${x} 40, ${x} 100`;
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full"><path d={d} fill="none" strokeWidth="18" vectorEffect="non-scaling-stroke" className={cx("transition-colors duration-500", passed ? "stroke-brand" : "stroke-line")} /><path d={d} fill="none" strokeWidth="2" strokeDasharray="8 9" vectorEffect="non-scaling-stroke" className={passed ? "stroke-on-brand" : "stroke-surface"} /></svg>;
}

function Stop({ step, index, first, done, passed, here, open, onOpen, onDone }: { step: RoadmapStep; index: number; first: boolean; done: boolean; passed: boolean; here: boolean; open: boolean; onOpen: () => void; onDone: () => void }) {
  const right = index % 2 === 1, id = `stop-${step.id}`;
  const art = <m.span className="block" initial={{ scale: 0.7, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true, margin: "-40px" }} transition={{ type: "spring", stiffness: 260, damping: 16 }}><RoadArt name={step.art} className="size-full" /></m.span>;
  return (
    <li className="grid grid-cols-[3.5rem_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_7rem_minmax(0,1fr)]">
      <div aria-hidden className={cx("hidden items-center justify-center py-6 md:flex", right ? "order-1" : "order-3")}><span className="block size-40 lg:size-48">{art}</span></div>
      <div className="relative order-1 flex flex-col md:order-2">
        <span className="relative h-12 md:h-auto md:flex-1">{!first && <Road half="top" side={right ? 1 : -1} passed={passed} />}</span>
        <m.span aria-hidden animate={done ? { scale: [1, 1.25, 1] } : { scale: 1 }} transition={{ duration: 0.4 }} className={cx("num relative z-10 mx-auto grid size-12 shrink-0 place-items-center rounded-full border-4 text-lg font-semibold transition-colors md:size-14", done ? "border-brand bg-brand text-on-brand" : here ? "border-brand bg-surface text-brand-strong ring-8 ring-brand-soft" : "border-line bg-surface text-muted")}>{done ? <Check className="size-6" /> : index + 1}</m.span>
        <span className="relative flex-1"><Road half="bottom" side={right ? -1 : 1} passed={done} /></span>
      </div>
      <div className={cx("order-2 self-center py-3 md:py-6", right ? "md:order-3" : "md:order-1")}>
        <Panel aria-labelledby={id} className={cx("overflow-hidden", here && "border-brand/50 shadow-[0_10px_40px_-18px_var(--brand)]")}>
          <div className="p-5 sm:p-6">
            <div className="flex items-start gap-4"><div className="min-w-0 flex-1"><p className="text-sm text-muted">{here && <span className="font-semibold text-brand-strong">You are here, </span>}{here ? step.weeks : `Stop ${index + 1}, ${step.weeks}`}</p><h3 id={id} className="mt-1 text-xl">{step.title}</h3></div><span aria-hidden className="-mt-1 block size-20 shrink-0 md:hidden">{art}</span></div>
            <p className="mt-3">{step.plain}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button type="button" onClick={onOpen} aria-expanded={open} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-brand-soft px-4 font-medium text-brand-strong transition-colors hover:bg-brand-pale">What you&apos;ll learn<span className="sr-only">: {step.title}</span><ChevronRight aria-hidden className={cx("size-4 transition-transform", open ? "-rotate-90" : "rotate-90")} /></button>
              <button type="button" onClick={onDone} aria-pressed={done} className={cx("inline-flex min-h-11 items-center gap-2 rounded-lg px-4 font-medium transition-colors", done ? "text-brand-strong" : "text-muted hover:bg-sunken hover:text-ink")}><span aria-hidden className={cx("grid size-5 place-items-center rounded-md border-2", done ? "border-brand bg-brand text-on-brand" : "border-line-strong")}>{done && <Check className="size-3.5" />}</span>{done ? "Done" : "I finished this"}<span className="sr-only">: {step.title}</span></button>
            </div>
          </div>
          <AnimatePresence initial={false}>{open && <m.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: EASE }} className="overflow-hidden">
            <div className="border-t border-line p-5 sm:p-6">
              <ul className="space-y-5">{step.topics.map((t) => <li key={t.name}><p className="font-semibold">{t.name}</p><p className="mt-0.5 text-muted">{t.plain}</p></li>)}</ul>
              <p className="mt-6 rounded-xl bg-gold-soft px-4 py-3"><span className="font-semibold">By the end you can: </span>{step.outcome}</p>
              <div className="mt-5 flex flex-wrap gap-2">{step.links.map((l) => <Link key={l.href + l.label} href={l.href} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 font-medium transition-colors hover:border-brand hover:text-brand-strong">{l.label}<ArrowRight className="size-4" aria-hidden /></Link>)}</div>
            </div>
          </m.div>}</AnimatePresence>
        </Panel>
      </div>
    </li>
  );
}
