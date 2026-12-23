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
/** Whether the dark theme is on now, for drawings that can't read it from CSS. */
export const useDark = () => useSyncExternalStore(watch, () => document.documentElement.classList.contains("dark"), () => false);
