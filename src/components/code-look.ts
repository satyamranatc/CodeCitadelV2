"use client";
import { useSyncExternalStore } from "react";

/** Code sits on black in every editor, like VS Code, because students read it better there. Anyone who likes white can switch, and this browser remembers. */
const KEY = "cc-code-white", heard = new Set<() => void>();
let white: boolean | null = null;
const site = () => document.documentElement.classList.contains("dark");
const isWhite = () => { if (white === null) try { white = localStorage.getItem(KEY) === "1"; } catch { white = false; } return white; };
const listen = (f: () => void) => { heard.add(f); const w = new MutationObserver(f); w.observe(document.documentElement, { attributeFilter: ["class"] }); return () => { heard.delete(f); w.disconnect(); }; };
export const flipCodeLook = () => { white = !isWhite(); try { localStorage.setItem(KEY, white ? "1" : "0"); } catch { /* private window */ } for (const f of heard) f(); };
/** For an editor in a frame, which loads again when its look changes: null until the browser has said which look it is. */
export const useFrameLook = () => useSyncExternalStore<boolean | null>(listen, () => site() || !isWhite(), () => null);
/** `fixed` when the whole site is dark, where a white box would only dazzle. */
export function useCodeLook() {
  const fixed = useSyncExternalStore(listen, site, () => false), light = useSyncExternalStore(listen, isWhite, () => false);
  return { dark: fixed || !light, fixed };
}
