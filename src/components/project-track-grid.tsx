"use client";

import { useMemo, useState } from "react";
import { Check, ChevronRight } from "@/components/icons";
import Link from "@/components/link";
import { Badge, Meter, cx } from "@/components/ui";
import { plural } from "@/lib/format";
import { LEVEL_META } from "@/lib/react-projects-catalog";

export interface TrackProjectItem {
  id: string;
  subject: string;
  title: string;
  summary: string;
  level: 1 | 2 | 3;
  days: number;
  steps: string[];
  skills: string[];
  published: boolean;
  builders: number;
  mine: { steps: number; done: boolean } | null;
}

const LEVELS: readonly (1 | 2 | 3)[] = [1, 2, 3];

/**
 * Rich 3-level tiered grid for curated project tracks (e.g. React: 3 Beginner, 3 Medium, 3 Advanced).
 * Each card displays the full project overview, an inline expandable build process, skills, and progress.
 */
export function ProjectTrackGrid({
  trackName,
  subtitle,
  items,
}: {
  trackName: string;
  subtitle?: string;
  items: TrackProjectItem[];
}) {
  const [levelFilter, setLevelFilter] = useState<0 | 1 | 2 | 3>(0);
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});

  const grouped = useMemo(() => {
    const map: Record<1 | 2 | 3, TrackProjectItem[]> = { 1: [], 2: [], 3: [] };
    for (const item of items) {
      map[item.level].push(item);
    }
    return map;
  }, [items]);

  const activeLevels = useMemo(
    () =>
      LEVELS.filter((lvl) => {
        if (levelFilter !== 0 && levelFilter !== lvl) return false;
        return grouped[lvl].length > 0;
      }),
    [grouped, levelFilter],
  );

  // Assign continuous 01..09 numbering across levels 1 -> 2 -> 3
  const indexById = useMemo(() => {
    const out = new Map<string, number>();
    let n = 1;
    for (const lvl of LEVELS) {
      for (const item of grouped[lvl]) {
        out.set(item.id, n++);
      }
    }
    return out;
  }, [grouped]);

  const levelCount = LEVELS.filter((l) => grouped[l].length > 0).length;

  return (
    <div className="space-y-8">
      {/* Track Summary & Interactive Level Switcher */}
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold tracking-wider text-brand-strong uppercase">
              {trackName} Project Roadmap
            </span>
            <span className="num rounded-full bg-sunken px-2.5 py-0.5 text-xs font-medium text-muted">
              {plural(items.length, "project")} · {plural(levelCount, "level")}
            </span>
          </div>
          {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
        </div>

        <div
          role="group"
          aria-label="Filter projects by level"
          className="flex flex-wrap gap-1.5"
        >
          <button
            type="button"
            onClick={() => setLevelFilter(0)}
            className={cx(
              "min-h-9 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              levelFilter === 0
                ? "border-brand bg-brand-soft text-brand-strong"
                : "border-line bg-surface text-muted hover:text-ink",
            )}
          >
            All ({items.length})
          </button>
          {LEVELS.map((lvl) => {
            const count = grouped[lvl].length;
            if (!count) return null;
            const meta = LEVEL_META[lvl];
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={cx(
                  "min-h-9 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  levelFilter === lvl
                    ? "border-brand bg-brand-soft text-brand-strong"
                    : "border-line bg-surface text-muted hover:text-ink",
                )}
              >
                {meta.badge} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Structured Level Tiers */}
      {activeLevels.map((lvl) => {
        const meta = LEVEL_META[lvl];
        const list = grouped[lvl];

        return (
          <section key={lvl} aria-labelledby={`track-level-${lvl}`} className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-line pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className={cx("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold", meta.accentCls)}>
                    <span className={cx("size-1.5 rounded-full", meta.dotCls)} aria-hidden />
                    {meta.badge}
                  </span>
                  <span className="num text-xs text-muted">{plural(list.length, "project")}</span>
                </div>
                <h2 id={`track-level-${lvl}`} className="mt-1.5 text-xl font-semibold tracking-tight">
                  {meta.title}
                </h2>
                <p className="mt-0.5 text-sm text-muted">{meta.subtitle}</p>
              </div>
            </div>

            <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {list.map((p) => {
                const num = indexById.get(p.id) ?? 1;
                const isExpanded = Boolean(expandedSteps[p.id]);
                const shownSteps = isExpanded ? p.steps : p.steps.slice(0, 3);
                const hiddenCount = Math.max(0, p.steps.length - shownSteps.length);
                const progressPct = p.mine
                  ? Math.round((p.mine.steps / Math.max(1, p.steps.length)) * 100)
                  : 0;

                return (
                  <li
                    key={p.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all hover:border-brand/60 hover:shadow-sm"
                  >
                    <div className="flex flex-1 flex-col p-5">
                      {/* Card Header */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={cx("num inline-grid size-7 place-items-center rounded-lg text-xs font-bold", meta.numCls)}>
                            {String(num).padStart(2, "0")}
                          </span>
                          <span className="num text-xs font-medium text-muted">
                            ~{plural(p.days, "day")} · {p.steps.length} steps
                          </span>
                        </div>
                        {!p.published ? (
                          <Badge tone="warn">Draft</Badge>
                        ) : p.mine?.done ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-strong">
                            <Check filled className="size-3.5" /> Finished
                          </span>
                        ) : p.mine ? (
                          <Badge tone="brand">In progress</Badge>
                        ) : null}
                      </div>

                      {/* Title & Detailed Description */}
                      <Link href={`/projects/${p.id}`} className="mt-3 block">
                        <h3 className="text-lg leading-snug font-semibold text-ink transition-colors group-hover:text-brand-strong">
                          {p.title}
                        </h3>
                      </Link>
                      <p className="mt-2 text-sm leading-relaxed text-muted">{p.summary}</p>

                      {/* Inline Build Process Roadmap */}
                      {p.steps.length > 0 && (
                        <div className="mt-4 rounded-xl border border-line/80 bg-sunken/60 p-3.5">
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
                              Build process
                            </p>
                            {p.steps.length > 3 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedSteps((prev) => ({ ...prev, [p.id]: !prev[p.id] }))
                                }
                                className="text-[11px] font-semibold text-brand-strong hover:underline"
                              >
                                {isExpanded ? "Show less" : `All ${p.steps.length} steps`}
                              </button>
                            )}
                          </div>
                          <ol className="space-y-1.5 text-xs leading-relaxed text-ink">
                            {shownSteps.map((step, idx) => (
                              <li key={`${p.id}-s-${idx}`} className="flex items-start gap-2">
                                <span className="num mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-surface text-[10px] font-semibold text-muted ring-1 ring-line">
                                  {idx + 1}
                                </span>
                                <span className="min-w-0 flex-1">{step}</span>
                              </li>
                            ))}
                          </ol>
                          {!isExpanded && hiddenCount > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSteps((prev) => ({ ...prev, [p.id]: true }))
                              }
                              className="mt-2 text-[11px] font-medium text-muted hover:text-brand-strong"
                            >
                              + {hiddenCount} more {hiddenCount === 1 ? "step" : "steps"} in this build
                            </button>
                          )}
                        </div>
                      )}

                      {/* Skills Practised */}
                      {p.skills.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {p.skills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md bg-sunken px-2 py-0.5 text-[11px] font-medium text-muted"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Progress / Footer CTA */}
                      <div className="mt-auto pt-4">
                        {p.mine && !p.mine.done && (
                          <div className="mb-3 space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-brand-strong">Your progress</span>
                              <span className="num text-muted">
                                {p.mine.steps}/{p.steps.length} steps ({progressPct}%)
                              </span>
                            </div>
                            <Meter value={progressPct} label={`${progressPct}% done`} />
                          </div>
                        )}

                        <div className="flex items-center justify-between border-t border-line pt-3">
                          <span className="num text-xs text-muted">
                            {p.builders > 0
                              ? `${plural(p.builders, "student")} building`
                              : "Ready to start"}
                          </span>
                          <Link
                            href={`/projects/${p.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-strong hover:underline"
                          >
                            {p.mine ? "Continue build" : "Start building"}
                            <ChevronRight className="size-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
