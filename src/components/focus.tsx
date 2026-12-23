"use client";
import { useEffect, useSyncExternalStore } from "react";
import { Maximize, Minimize } from "./icons";
import { buttonClass } from "./ui";

/** Full screen is a mark on the page itself, so it survives going from one question to the next. CSS does the rest. */
const EVENT = "focus-mode", root = () => document.documentElement, on = () => root().dataset.focus !== undefined;
function turn(next: boolean) {
  if (next === on()) return;
  if (next) { root().dataset.focus = ""; /* iPhones can't give a page the whole screen. There, hiding the menu is all it does. */ root().requestFullscreen?.().catch(() => {}); }
  else { delete root().dataset.focus; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
  window.dispatchEvent(new Event(EVENT));
}
function watch(changed: () => void) {
  // Escape leaves the browser's full screen by itself, and the menu should come back with it.
  const left = () => { if (!document.fullscreenElement) turn(false); };
  window.addEventListener(EVENT, changed); document.addEventListener("fullscreenchange", left);
  return () => { window.removeEventListener(EVENT, changed); document.removeEventListener("fullscreenchange", left); };
}
export const useFocus = () => [useSyncExternalStore(watch, on, () => false), turn] as const;
export function FocusButton({ className }: { className?: string }) {
  const [full] = useFocus(), label = full ? "Leave full screen" : "Full screen";
  useEffect(() => () => void setTimeout(() => { if (!document.querySelector("[data-workspace]")) turn(false); }, 1500), []);
  return <button type="button" onClick={() => turn(!full)} aria-pressed={full} aria-label={label} title={label} className={buttonClass("secondary", "md", `px-3! ${className ?? ""}`)}>{full ? <Minimize /> : <Maximize />}</button>;
}
