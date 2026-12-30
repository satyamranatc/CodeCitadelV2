"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { dockSession } from "./live-dock-store";

/**
 * Which page was just asked for. A click shows on screen at once, before the server has answered.
 * If the page still hasn't changed after a while, the browser opens it the ordinary way.
 */
let target = "", timer: ReturnType<typeof setTimeout> | undefined;
const watchers = new Set<() => void>();
const set = (to: string) => { if (to !== target) { target = to; watchers.forEach((f) => f()); } };
const STUCK_MS = 12_000;
/** The path being opened, or "" when nothing is. */
/** For a click that turns out to open something here and not a page. */
export const stay = () => { clearTimeout(timer); set(""); };
export const useGoing = () => useSyncExternalStore((f) => { watchers.add(f); return () => { watchers.delete(f); }; }, () => target, () => "");

function Watch() {
  const path = usePathname(), query = useSearchParams().toString();
  useEffect(() => { clearTimeout(timer); set(""); }, [path, query]);
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      set(url.pathname); clearTimeout(timer);
      // Inside a live class it only waits: opening it the ordinary way would close the video and stop the shared screen.
      timer = setTimeout(() => { if (target !== url.pathname) return; if (dockSession()) toast("That page is slow to open. Your class goes on.", { id: "slow-page" }); else location.assign(url.href); }, STUCK_MS);
    };
    const back = () => { clearTimeout(timer); set(""); };
    document.addEventListener("click", click, true); addEventListener("popstate", back);
    return () => { document.removeEventListener("click", click, true); removeEventListener("popstate", back); clearTimeout(timer); };
  }, []);
  return null;
}
/** A thin line along the top while the next page is on its way. */
export function Going() {
  const on = useGoing();
  return <><Suspense><Watch /></Suspense>{on && <div key={on} role="progressbar" aria-label="Opening the page" className="going fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-brand print:hidden" />}</>;
}
