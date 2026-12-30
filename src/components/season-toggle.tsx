"use client";

import { useSyncExternalStore } from "react";
import { defaultSeason, getSeason, toggleSeason, watchSeason, type SeasonVibe } from "@/lib/season";
import { chime } from "./chime";
import { cx } from "./ui";

const SERVER_SEASON: SeasonVibe = defaultSeason();

export function useSeason(): SeasonVibe {
  return useSyncExternalStore(watchSeason, getSeason, () => SERVER_SEASON);
}

function SnowflakeMark({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className={className} aria-hidden>
      <path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5M4.5 9.5 7 12l-2.5 2.5M19.5 9.5 17 12l2.5 2.5" />
    </svg>
  );
}

function BlossomMark({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
      <path d="M12 9.5C10.5 6.8 10.5 3.6 12 2.5c1.5 1.1 1.5 4.3 0 7ZM14.4 11.2c2.8-.9 5.8-.1 6.7 1.4-1.5 1.2-4.6.6-6.7-1.4ZM13.5 14c1.7 2.4 1.9 5.5.6 6.8-1.6-.9-2-3.9-.6-6.8ZM10.5 14c1.4 2.9 1 5.9-.6 6.8-1.3-1.3-1.1-4.4.6-6.8ZM9.6 11.2C7.5 13.2 4.4 13.8 2.9 12.6c.9-1.5 3.9-2.3 6.7-1.4Z" />
    </svg>
  );
}

/**
 * Clean, unobtrusive seasonal atmosphere toggle ("Winter" <-> "Sakura").
 * - `variant="landing"`: floating light/dark frosted pill positioned next to SoundButton on the landing page.
 * - `variant="hero"`: compact translucent pill tucked into the bottom-right corner of the Dashboard Hero card.
 */
export function SeasonToggle({
  variant = "hero",
  className,
}: {
  variant?: "landing" | "hero";
  className?: string;
}) {
  const season = useSeason();
  const isWinter = season === "winter";
  const nextLabel = isWinter ? "Switch to Sakura blossom vibe" : "Switch to Winter snow vibe";
  const onSwitch = () => {
    const next = toggleSeason();
    chime(next === "winter" ? "star" : "arrive");
  };

  if (variant === "landing") {
    return (
      <button
        type="button"
        onClick={onSwitch}
        aria-label={nextLabel}
        title={nextLabel}
        className={cx(
          "fixed right-[calc(max(1rem,env(safe-area-inset-right))+3.35rem)] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface/95 px-3.5 text-sm font-medium text-ink shadow-xs backdrop-blur-sm transition-[background-color,border-color,transform] hover:bg-sunken active:scale-95 print:hidden",
          className,
        )}
      >
        {isWinter ? (
          <>
            <SnowflakeMark className="size-4 text-sky-600 dark:text-sky-300" />
            <span>Winter</span>
          </>
        ) : (
          <>
            <BlossomMark className="size-4 text-brand-strong" />
            <span>Sakura</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onSwitch}
      aria-label={nextLabel}
      title={nextLabel}
      className={cx(
        "absolute right-3.5 bottom-3.5 z-20 after:absolute after:-inset-x-2 after:-inset-y-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/18 px-2.5 py-1 text-xs font-medium text-white/90 backdrop-blur-xs transition-[background-color,transform] hover:bg-black/30 active:scale-95 print:hidden",
        className,
      )}
    >
      {isWinter ? <SnowflakeMark className="size-3.5 text-sky-200" /> : <BlossomMark className="size-3.5 text-violet-200" />}
      <span>{isWinter ? "Winter" : "Sakura"}</span>
    </button>
  );
}
