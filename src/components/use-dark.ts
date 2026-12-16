"use client";
import { useSyncExternalStore } from "react";

const watch = (changed: () => void) => {
  const m = new MutationObserver(changed);
  m.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => m.disconnect();
};
/** Whether the dark theme is on now, for drawings that can't read it from CSS. */
export const useDark = () => useSyncExternalStore(watch, () => document.documentElement.classList.contains("dark"), () => false);
