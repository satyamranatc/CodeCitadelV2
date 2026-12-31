"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { aethriaCheerLine, praiseFirstName, praiseTimeLeft, type ActivePraiseItem } from "@/lib/praise";
import { AethriaBody, type Mood } from "./aethria-mascot";
import { openWardrobe } from "./aethria-wardrobe";
import { Sparkle } from "./icons";
import Link from "./link";
import { Avatar, cx } from "./ui";
import "./praise-spotlight.css";

const HAPPY_MOODS: readonly Mood[] = ["cheer", "love", "star", "hop", "dance"];

const BURST_POINTS = [
  [-28, -20, "#f59e0b"],
  [0, -32, "#8b5cf6"],
  [28, -18, "#ec4899"],
  [30, 12, "#14b8a6"],
  [-26, 14, "#fbbf24"],
  [12, -26, "#6366f1"],
] as const;

const FLOATING_STARS: readonly { top?: string; right?: string; left?: string; bottom?: string; size: number; color: string; delay: string }[] = [
  { top: "10%", right: "10%", size: 12, color: "#f59e0b", delay: "0ms" },
  { top: "24%", right: "30%", size: 9, color: "#8b5cf6", delay: "650ms" },
  { top: "14%", left: "12%", size: 10, color: "#ec4899", delay: "1300ms" },
  { bottom: "22%", right: "8%", size: 11, color: "#14b8a6", delay: "1900ms" },
];

/**
 * Top-right Home screen celebration card showing students praised by teachers in the last 24 hours,
 * complete with optional comment, gentle celebratory animation, and a cheering Aethria mascot.
 */
export function PraiseSpotlight({ items, me, className }: { items: ActivePraiseItem[]; me: string; className?: string }) {
  const [index, setIndex] = useState(0);
  const [moodIdx, setMoodIdx] = useState(0);
  const [burst, setBurst] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cheerOverride, setCheerOverride] = useState<Mood | null>(null);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const safeIndex = items.length ? index % items.length : 0;
  const active = items[safeIndex];

  // Load Aethria's cheerful props ("cheer" pom-poms, "dance", etc.) once on mount.
  useEffect(() => {
    openWardrobe();
  }, []);

  // Gentle happy mood cycle for Aethria while visible (pauses when tab is hidden or reduced motion is on).
  useEffect(() => {
    if (!items.length) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (document.hidden || paused) return;
      setMoodIdx((m) => (m + 1) % HAPPY_MOODS.length);
    }, 3800);
    return () => clearInterval(id);
  }, [items.length, paused]);

  // Auto-rotate cleanly when multiple students were praised within 24 hours.
  useEffect(() => {
    if (items.length <= 1) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (document.hidden || paused) return;
      setIndex((i) => (i + 1) % items.length);
    }, 6500);
    return () => clearInterval(id);
  }, [items.length, paused]);

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  if (!active) return null;

  const isMe = active.studentId === me;
  const mood: Mood = cheerOverride ?? HAPPY_MOODS[moodIdx]!;
  const cheerLine = aethriaCheerLine(active.studentName, isMe, safeIndex + burst);
  const remaining = praiseTimeLeft(active.expiresAt);

  const celebrate = () => {
    setBurst((b) => b + 1);
    setCheerOverride(burst % 2 === 0 ? "love" : "gold");
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setCheerOverride(null), 2400);
  };

  return (
    <section
      aria-label="Teacher praise spotlight"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className={cx(
        "praise-card overflow-hidden rounded-2xl border border-amber-300/70 bg-gradient-to-br from-amber-50/90 via-white to-indigo-50/80 shadow-[0_10px_28px_-14px_rgba(245,158,11,0.35)] dark:border-amber-500/35 dark:from-amber-950/35 dark:via-[#11121a] dark:to-indigo-950/40",
        className,
      )}
    >
      {/* Ambient glow + subtle shimmer sweep */}
      <div aria-hidden className="praise-glow pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden className="praise-shimmer pointer-events-none absolute inset-0 -z-10" />

      {/* Soft twinkling celebration stars */}
      {FLOATING_STARS.map((star, i) => (
        <svg
          key={i}
          aria-hidden
          viewBox="0 0 20 20"
          className="praise-sparkle pointer-events-none absolute -z-10"
          style={{
            top: star.top,
            right: star.right,
            left: star.left,
            bottom: star.bottom,
            width: star.size,
            height: star.size,
            color: star.color,
            animationDelay: star.delay,
          }}
        >
          <path d="M10 1l2.2 6.2L18.5 10l-6.3 2.8L10 19l-2.2-6.2L1.5 10l6.3-2.8z" fill="currentColor" />
        </svg>
      ))}

      {/* Top bar: Spotlight badge + remaining 24h countdown */}
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-1">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 px-2.5 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-300/60 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-400/30">
          <Sparkle filled aria-hidden className="size-3.5 text-amber-600 dark:text-amber-300" />
          <span>Teacher&rsquo;s Praise</span>
        </span>
        <span className="text-xs font-medium text-muted">{remaining}</span>
      </div>

      {/* Cheering Aethria + Spotlighted Student */}
      <div key={active.id} className="praise-enter px-4 pt-2 pb-3.5">
        <div className="flex items-center gap-3">
          {/* Interactive happy Aethria mascot cheering for the student */}
          <button
            type="button"
            onClick={celebrate}
            title="Tap Aethria to cheer!"
            aria-label={`Tap Aethria to cheer for ${active.studentName}`}
            className="relative size-17 shrink-0 cursor-pointer rounded-2xl outline-none transition-transform hover:scale-105 active:scale-95 focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <AethriaBody mood={mood} />
            {burst > 0 && (
              <span key={burst} aria-hidden className="pointer-events-none absolute top-1/2 left-1/2">
                {BURST_POINTS.map(([px, py, color], i) => (
                  <span
                    key={i}
                    className="praise-burst-dot absolute size-2 rounded-full"
                    style={{
                      background: color,
                      "--px": `${px}px`,
                      "--py": `${py}px`,
                      animationDelay: `${i * 25}ms`,
                    } as CSSProperties}
                  />
                ))}
              </span>
            )}
          </button>

          <div className="min-w-0 flex-1">
            {/* Aethria's happy cheer speech bubble */}
            <p className="inline-flex max-w-full items-center gap-1 rounded-xl rounded-bl-xs bg-white/90 px-2.5 py-1 text-xs font-semibold text-indigo-700 shadow-xs ring-1 ring-indigo-200/70 dark:bg-indigo-950/70 dark:text-indigo-200 dark:ring-indigo-500/30">
              <span className="truncate">{cheerLine}</span>
            </p>

            {/* Praised student identity */}
            <div className="mt-2 flex items-center gap-2">
              <Link href={`/community/people/${active.studentId}`} tabIndex={-1} aria-hidden className="shrink-0">
                <Avatar name={active.studentName} photo={active.studentPhoto} className="praise-halo size-9 text-xs" />
              </Link>
              <div className="min-w-0 leading-tight">
                <Link
                  href={`/community/people/${active.studentId}`}
                  className="block truncate text-[0.98rem] font-bold text-ink hover:text-brand-strong hover:underline"
                >
                  {active.studentName}
                </Link>
                <span className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-muted">
                  {isMe && (
                    <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/25 dark:text-indigo-200">
                      That&rsquo;s you!
                    </span>
                  )}
                  <span className="truncate">{active.batchName}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Optional teacher comment */}
        {active.comment && (
          <blockquote className="mt-3 rounded-xl border border-amber-200/80 bg-white/85 px-3 py-2 text-sm leading-snug text-ink shadow-2xs dark:border-amber-500/25 dark:bg-white/5">
            &ldquo;{active.comment}&rdquo;
          </blockquote>
        )}

        {/* Attribution footer */}
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="truncate">
            Praised by <span className="font-medium text-ink">{active.teacherName}</span>
          </span>
          {items.length > 1 && (
            <span className="shrink-0 font-medium text-amber-700 dark:text-amber-300">
              {safeIndex + 1}/{items.length}
            </span>
          )}
        </div>
      </div>

      {/* When multiple students are praised in 24h, show all their names as quick-switch pills */}
      {items.length > 1 && (
        <div className="border-t border-amber-200/60 bg-amber-50/50 px-3.5 py-2.5 dark:border-amber-500/20 dark:bg-amber-950/20">
          <div className="flex flex-wrap items-center gap-1.5">
            {items.map((item, i) => {
              const selected = i === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={cx(
                    "inline-flex min-h-7 max-w-full cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-all",
                    selected
                      ? "bg-amber-500 text-white shadow-xs dark:bg-amber-400 dark:text-slate-950"
                      : "bg-white/80 text-ink ring-1 ring-amber-200/80 hover:bg-amber-100/70 dark:bg-white/10 dark:text-slate-200 dark:ring-amber-500/25 dark:hover:bg-white/15",
                  )}
                >
                  <span className="truncate">{praiseFirstName(item.studentName)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
