/**
 * Seasonal atmosphere preference shared across the Landing Page and Dashboard Hero.
 * Defaults to "winter" during Indian winter months (November–February) and "sakura" otherwise,
 * while letting any visitor switch freely between Winter Snow and Cherry Blossom.
 */

export type SeasonVibe = "winter" | "sakura";

const STORAGE_KEY = "cc_season_vibe";
const listeners = new Set<() => void>();

/** Returns "winter" during Indian winter months (Nov, Dec, Jan, Feb), "sakura" otherwise. */
export function defaultSeason(date: Date = new Date()): SeasonVibe {
  const month = date.getMonth(); // 0 = Jan .. 11 = Dec
  return month === 10 || month === 11 || month === 0 || month === 1 ? "winter" : "sakura";
}

export function getSeason(): SeasonVibe {
  if (typeof window === "undefined") return defaultSeason();
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "winter" || saved === "sakura") return saved;
  } catch {
    // Private browsing or blocked storage: fall back to calendar default.
  }
  return defaultSeason();
}

export function setSeason(next: SeasonVibe): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage quota / privacy errors.
  }
  for (const fn of listeners) fn();
}

export function toggleSeason(): SeasonVibe {
  const next: SeasonVibe = getSeason() === "winter" ? "sakura" : "winter";
  setSeason(next);
  return next;
}

export function watchSeason(cb: () => void): () => void {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) cb();
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}
