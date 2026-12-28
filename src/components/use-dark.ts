"use client";
import { useSyncExternalStore } from "react";

const watch = (changed: () => void) => {
  const m = new MutationObserver(changed);
  m.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => m.disconnect();
};
/** Light or dark for the whole site, remembered on this device. */
export function setDark(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  try { localStorage.theme = dark ? "dark" : "light"; } catch { /* A private window forgets it. */ }
  document.querySelector("meta[name=theme-color]")?.setAttribute("content", dark ? "#000000" : "#ffffff");
}
/** The same, seen to spread over the page from the button that was pressed. Older browsers, and people who asked for less motion, get it at once. */
export function spreadDark(dark: boolean, from: Element) {
  const root = document.documentElement;
  if (!document.startViewTransition || "spread" in root.dataset || matchMedia("(prefers-reduced-motion: reduce)").matches) return setDark(dark);
  const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  root.style.setProperty("--sx", `${x}px`); root.style.setProperty("--sy", `${y}px`); root.style.setProperty("--sr", `${Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)))}px`);
  root.dataset.spread = "";
  const done = () => { delete root.dataset.spread; for (const k of ["--sx", "--sy", "--sr"]) root.style.removeProperty(k); }, seen = document.startViewTransition(() => setDark(dark));
  // A hidden tab skips the show and says so by failing. The theme has changed all the same.
  seen.ready.catch(() => {}); seen.finished.then(done, done);
}
/** Whether the dark theme is on now, for drawings that can't read it from CSS. */
export const useDark = () => useSyncExternalStore(watch, () => document.documentElement.classList.contains("dark"), () => false);
