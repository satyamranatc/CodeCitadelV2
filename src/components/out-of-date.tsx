"use client";
import { useEffect } from "react";

/** When someone last signed out in this browser. */
export const LEFT = "signed-out-at";
/**
 * Browsers keep a picture of the last pages and show it again when someone presses back, even after signing out.
 * A page opened before the sign-out hides itself and asks the server again, which sends it to the sign-in page.
 */
export function OutOfDate() {
  useEffect(() => {
    const opened = Date.now();
    const look = () => {
      let left = 0; try { left = Number(localStorage.getItem(LEFT)); } catch { return; }
      if (left <= opened || document.hidden) return;
      document.documentElement.style.visibility = "hidden"; window.location.reload();
    };
    const back = (e: PageTransitionEvent) => { if (e.persisted) look(); };
    window.addEventListener("pageshow", back); document.addEventListener("visibilitychange", look);
    return () => { window.removeEventListener("pageshow", back); document.removeEventListener("visibilitychange", look); };
  }, []);
  return null;
}
