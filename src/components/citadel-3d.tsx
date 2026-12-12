"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "./ui";

/**
 * Shows the SVG citadel straight away, then swaps in the WebGL one once the page has settled.
 * Three.js is only downloaded at that point, and never for people who prefer less motion,
 * are saving data, or have no WebGL.
 */
export function Citadel3D({ children, className }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    // Phones keep the SVG: no WebGL download or GPU work on the slowest devices.
    if (saving || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(min-width: 1024px)").matches) return;
    let stop: (() => void) | undefined, gone = false;
    // A canvas can't be reused after its context is freed, so each run gets its own.
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 size-full";
    canvas.setAttribute("aria-hidden", "true");
    const load = async () => {
      try {
        const { startCitadel } = await import("./citadel-scene");
        if (gone || !box.current) return;
        box.current.append(canvas);
        stop = startCitadel(canvas, box.current, () => setReady(true), () => { setReady(false); canvas.remove(); });
      } catch {
        canvas.remove(); // No WebGL here: the SVG stays.
      }
    };
    // Wait for the first real interaction (or a quiet 6s) so the 3D bundle never competes with load.
    const events = ["pointermove", "scroll", "keydown", "touchstart"] as const;
    let started = false;
    const go = () => { if (started) return; started = true; cleanup(); if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 2000 }); else setTimeout(load, 200); };
    const cleanup = () => { events.forEach((e) => removeEventListener(e, go)); clearTimeout(timer); };
    events.forEach((e) => addEventListener(e, go, { once: true, passive: true }));
    const timer = setTimeout(go, 6000);
    return () => { gone = true; cleanup(); stop?.(); canvas.remove(); setReady(false); };
  }, []);

  return (
    <div className={cx("relative", className)}>
      <div className={cx("size-full transition-opacity duration-500", ready && "opacity-0")}>{children}</div>
      <div ref={box} className={cx("absolute inset-0 transition-opacity duration-500", !ready && "opacity-0")} />
    </div>
  );
}
