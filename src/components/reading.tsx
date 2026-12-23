"use client";
import { useEffect } from "react";

const KEY = "cc-in", IDLE_MS = 90_000, REPORT_S = 30;
/** Public pages are built ahead of time, so this browser remembers whether someone is signed in, and whether they teach. It only chooses what to show, never what is allowed. */
export function RememberMe({ staff }: { staff: boolean }) { useEffect(() => { try { localStorage.setItem(KEY, staff ? "staff" : "1"); } catch { /* private window */ } }, [staff]); return null; }
/** Who used this browser last: "staff", "1" for anyone else signed in, or nothing for a visitor. */
export const readMe = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const forgetMe = () => { try { localStorage.removeItem(KEY); } catch { /* private window */ } };

/** Counts the time someone really spends reading, for their report card. It stops when they stop scrolling or leave the tab, and sends nothing for visitors. */
export function ReadingTime({ page }: { page: string }) {
  useEffect(() => {
    try { if (!localStorage.getItem(KEY)) return; } catch { return; }
    let seconds = 0, last = Date.now();
    const alive = () => { last = Date.now(); }, send = () => {
      if (!seconds) return; const n = Math.min(120, seconds); seconds = 0;
      void fetch("/api/notes/time", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ page, seconds: n }) }).then((r) => { if (r.status === 401) forgetMe(); }).catch(() => { seconds += n; });
    };
    const tick = setInterval(() => { if (document.visibilityState === "visible" && Date.now() - last < IDLE_MS) seconds++; if (seconds >= REPORT_S) send(); }, 1000), leave = () => { if (document.visibilityState === "hidden") send(); };
    const events = ["scroll", "pointermove", "pointerdown", "keydown"] as const;
    for (const e of events) window.addEventListener(e, alive, { passive: true }); document.addEventListener("visibilitychange", leave); window.addEventListener("pagehide", send);
    return () => { clearInterval(tick); for (const e of events) window.removeEventListener(e, alive); document.removeEventListener("visibilitychange", leave); window.removeEventListener("pagehide", send); send(); };
  }, [page]);
  return null;
}
