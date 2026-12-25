"use client";
import { useEffect } from "react";

const IDLE_MS = 60_000, REPORT_S = 60;
/**
 * Counts the time someone really works on a question, for their points and their report card, as Labs does for code. It stops a minute after
 * the last key, click or scroll and while the tab is hidden, and the server never accepts more than has really passed.
 */
export function useStudyTime(lang: string) {
  useEffect(() => {
    let seconds = 0, last = 0;
    const alive = () => { last = Date.now(); };
    const send = () => {
      if (!seconds) return;
      const n = seconds; seconds = 0;
      void fetch("/api/labs/time", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang, seconds: n, runs: 0, ok: 0, lines: 0 }) }).then((r) => { if (r.status >= 500) seconds += n; }, () => { seconds += n; });
    };
    const tick = setInterval(() => { if (document.visibilityState === "visible" && Date.now() - last < IDLE_MS) seconds++; if (seconds >= REPORT_S) send(); }, 1000), leave = () => { if (document.visibilityState === "hidden") send(); };
    const events = ["keydown", "pointerdown", "scroll"] as const;
    // Editors and panels scroll inside themselves, and only the first phase hears that.
    for (const e of events) window.addEventListener(e, alive, { passive: true, capture: true });
    document.addEventListener("visibilitychange", leave); window.addEventListener("pagehide", send);
    return () => { clearInterval(tick); for (const e of events) window.removeEventListener(e, alive, { capture: true }); document.removeEventListener("visibilitychange", leave); window.removeEventListener("pagehide", send); send(); };
  }, [lang]);
}
