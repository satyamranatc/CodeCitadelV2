"use client";
import { useId, useState, useSyncExternalStore } from "react";
import { AnimatePresence, LayoutGroup } from "motion/react";
import * as m from "motion/react-m";
import type { RoadmapTrack } from "@/lib/roadmaps";
import { ArrowRight, Check, Clock, Sparkle } from "./icons";
import Link from "./link";
import { Badge, cx, Meter, Panel } from "./ui";

const STORAGE_KEY = "codecitadel:roadmap:done";
const EMPTY_DONE = "{}";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === STORAGE_KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
};
const readRaw = () => { try { return localStorage.getItem(STORAGE_KEY) ?? EMPTY_DONE; } catch { return EMPTY_DONE; } };

export function RoadmapView({ tracks }: { tracks: RoadmapTrack[] }) {
  const [trackId, setTrackId] = useState(tracks[0]!.id);
  const rawDone = useSyncExternalStore(subscribe, readRaw, () => EMPTY_DONE);
  const done: Record<string, boolean> = (() => { try { return JSON.parse(rawDone) as Record<string, boolean>; } catch { return {}; } })();
  const [openStep, setOpenStep] = useState<string | null>(tracks[0]!.steps[0]!.id);
  const tabGroup = useId();

  const toggleDone = (stepId: string) => {
    const next = { ...done, [stepId]: !done[stepId] };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
    listeners.forEach((cb) => cb());
  };

  const track = tracks.find((t) => t.id === trackId) ?? tracks[0]!;
  const completedCount = track.steps.filter((s) => done[s.id]).length;
  const pct = Math.round((completedCount / track.steps.length) * 100);

  const selectTrack = (t: RoadmapTrack) => {
    setTrackId(t.id);
    const firstTodo = t.steps.find((s) => !done[s.id]) ?? t.steps[0]!;
    setOpenStep(firstTodo.id);
  };

  return (
    <div className="space-y-8">
      {/* Track selector tabs with animated spring pill */}
      <LayoutGroup id={tabGroup}>
        <div role="tablist" aria-label="Choose a course roadmap" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {tracks.map((t) => {
            const on = t.id === track.id;
            const tDone = t.steps.filter((s) => done[s.id]).length;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => selectTrack(t)}
                className={cx(
                  "relative isolate flex min-h-12 shrink-0 items-center gap-2.5 rounded-2xl border px-4 py-2 text-left font-medium transition-colors",
                  on ? "border-transparent text-on-brand" : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink",
                )}
              >
                {on && (
                  <m.span
                    layoutId="roadmap-pill"
                    aria-hidden
                    className="absolute inset-0 -z-10 rounded-2xl bg-brand"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="whitespace-nowrap">{t.name}</span>
                {tDone > 0 && (
                  <span className={cx("num rounded-full px-2 py-0.5 text-xs font-semibold", on ? "bg-white/20 text-white" : "bg-brand-soft text-brand-strong")}>
                    {tDone}/{t.steps.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Animated Track Banner & Progress */}
      <AnimatePresence mode="wait">
        <m.div
          key={track.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
          className="space-y-8"
        >
          <Panel className="overflow-hidden">
            <div className="p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">{track.short}</Badge>
                    <span className="inline-flex items-center gap-1.5 text-sm text-muted"><Clock className="size-4" aria-hidden />About {track.totalTime}</span>
                  </div>
                  <h2 className="mt-3 text-2xl sm:text-3xl">{track.name}</h2>
                  <p className="mt-2 text-lg text-ink/90">{track.tagline}</p>
                  <p className="mt-1.5 text-muted">{track.forWho}</p>
                </div>
                <div className="rounded-2xl bg-sunken px-5 py-3.5 text-right max-sm:w-full max-sm:text-left">
                  <p className="text-sm text-muted">Your progress</p>
                  <p className="num mt-0.5 text-2xl font-semibold">
                    {completedCount} <span className="text-base font-normal text-muted">of {track.steps.length} steps</span>
                  </p>
                </div>
              </div>
            </div>
            <Meter value={pct} label={`${completedCount} of ${track.steps.length} steps finished`} />
          </Panel>

          {/* Animated Step-by-Step Journey Spine */}
          <div className="relative pl-12 sm:pl-14">
            {/* Vertical journey line centered behind milestone circles */}
            <div aria-hidden className="absolute top-6 bottom-6 left-[1.125rem] w-0.5 rounded-full bg-line sm:left-[1.25rem]" />
            <m.div
              aria-hidden
              className="absolute top-6 left-[1.125rem] w-0.5 origin-top rounded-full bg-brand sm:left-[1.25rem]"
              initial={{ scaleY: 0 }}
              animate={{ scaleY: Math.max(0.08, pct / 100) }}
              transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
              style={{ height: "calc(100% - 3rem)" }}
            />

            <ol className="space-y-4">
              {track.steps.map((step, index) => {
                const isDone = Boolean(done[step.id]);
                const isOpen = openStep === step.id;
                return (
                  <m.li
                    key={step.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.28, delay: index * 0.05, ease: [0.2, 0.8, 0.2, 1] }}
                    className="relative"
                  >
                    {/* Animated milestone node on the spine (clear gap from the card on mobile & desktop) */}
                    <button
                      type="button"
                      onClick={() => toggleDone(step.id)}
                      aria-pressed={isDone}
                      aria-label={isDone ? `Mark step ${index + 1} not done` : `Mark step ${index + 1} done`}
                      title={isDone ? "Completed — click to undo" : "Click to mark step complete"}
                      className={cx(
                        "num absolute -left-12 top-5 grid size-9 place-items-center rounded-full border-2 text-sm font-semibold transition-all duration-200 hover:scale-110 active:scale-95 sm:-left-14 sm:size-10",
                        isDone
                          ? "border-brand bg-brand text-on-brand shadow-sm"
                          : isOpen
                            ? "border-brand bg-brand-soft text-brand-strong"
                            : "border-line-strong bg-surface text-muted hover:border-brand",
                      )}
                    >
                      {isDone ? <Check className="size-5" aria-hidden /> : index + 1}
                    </button>

                    <Panel className={cx("overflow-hidden transition-colors", isOpen && "border-brand/60", isDone && "bg-surface/80")}>
                      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5">
                        <button
                          type="button"
                          onClick={() => setOpenStep(isOpen ? null : step.id)}
                          aria-expanded={isOpen}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
                            <span className="font-medium text-brand-strong">Step {index + 1}</span>
                            <span aria-hidden>·</span>
                            <span>{step.weeks}</span>
                            {isDone && <Badge tone="brand">Done</Badge>}
                          </div>
                          <h3 className={cx("mt-1 text-lg sm:text-xl", isDone && "text-muted line-through decoration-line-strong")}>{step.title}</h3>
                          <p className="mt-1 max-w-[64ch] text-muted">{step.summary}</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleDone(step.id)}
                          className={cx(
                            "min-h-9 w-fit shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                            isDone
                              ? "border-brand/30 bg-brand-soft text-brand-strong"
                              : "border-line text-muted hover:border-brand hover:text-brand-strong",
                          )}
                        >
                          {isDone ? "Completed" : "Mark done"}
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <m.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                            className="overflow-hidden border-t border-line bg-sunken/40"
                          >
                            <div className="space-y-4 p-4 sm:p-5">
                              <div>
                                <p className="text-sm font-semibold text-ink">What you learn here</p>
                                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                                  {step.topics.map((topic) => (
                                    <li key={topic} className="flex items-start gap-2 text-sm text-muted">
                                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                                      <span>{topic}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <div className="flex items-start gap-2.5 rounded-xl bg-brand-soft/70 px-3.5 py-2.5 text-sm">
                                <Sparkle className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-hidden />
                                <p><strong className="font-semibold text-brand-strong">Goal:</strong> {step.outcome}</p>
                              </div>

                              <div className="flex flex-wrap gap-2 pt-1">
                                {step.links.map((l) => (
                                  <Link
                                    key={l.href + l.label}
                                    href={l.href}
                                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-surface border border-line px-3.5 text-sm font-medium text-ink transition-colors hover:border-brand hover:text-brand-strong"
                                  >
                                    {l.label}
                                    <ArrowRight className="size-3.5" aria-hidden />
                                  </Link>
                                ))}
                              </div>
                            </div>
                          </m.div>
                        )}
                      </AnimatePresence>
                    </Panel>
                  </m.li>
                );
              })}
            </ol>
          </div>
        </m.div>
      </AnimatePresence>
    </div>
  );
}
