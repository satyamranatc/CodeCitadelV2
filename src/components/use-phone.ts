"use client";
import { useEffect, type RefObject } from "react";

/** Keeps the screen on while somebody talks with their hands free, so that the phone doesn't lock in the middle. */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return; let lock: WakeLockSentinel | null = null, over = false;
    // The browser lets go of it whenever the page is put away, so it is asked for again each time.
    const hold = () => { if (document.hidden) return; navigator.wakeLock.request("screen").then((l) => { if (over) void l.release(); else lock = l; }, () => { /* Low battery. The phone locks as usual. */ }); };
    hold(); document.addEventListener("visibilitychange", hold); return () => { over = true; document.removeEventListener("visibilitychange", hold); void lock?.release().catch(() => {}); };
  }, [on]);
}

/** Tells the layout how much a phone's keyboard covers, as `--keys`. A page that fills the screen isn't made smaller by the keyboard on an iPhone. */
export function useKeys(box: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const seen = window.visualViewport, b = box.current; if (!seen || !b) return;
    const tell = () => { const n = Math.round(innerHeight - seen.height - seen.offsetTop); b.style.setProperty("--keys", `${seen.scale > 1.01 || n < 80 ? 0 : n}px`); };
    tell(); seen.addEventListener("resize", tell); seen.addEventListener("scroll", tell); return () => { seen.removeEventListener("resize", tell); seen.removeEventListener("scroll", tell); };
  }, [box]);
}
