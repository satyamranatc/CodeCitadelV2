"use client";
import { animate, inView } from "motion";
import { LazyMotion, MotionConfig } from "motion/react";
import { useEffect, type ReactNode } from "react";

const features = () => import("./motion-features").then((m) => m.default);
const EASE = [0.2, 0.8, 0.2, 1] as const;

function enter(el: HTMLElement, delay = 0, distance = 12, axis: "x" | "y" = "y") {
  animate(el, { opacity: [0, 1], [axis]: [distance, 0] }, { duration: axis === "x" ? 0.32 : 0.45, delay, ease: EASE }).then(() => {
    // Leave nothing behind: a leftover transform would trap fixed and sticky children.
    el.style.removeProperty("opacity"); el.style.removeProperty("transform");
  });
}

/**
 * Motion for every page, in one place. When a page's content arrives, including after its loading
 * state, its sections rise in one after another. Parts marked data-reveal wait until scrolled to.
 * What the server sent is never hidden, so pages read normally before, or without, JavaScript.
 * The exam screen is left still on purpose.
 */
export function PageMotion({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stops: (() => void)[] = [];
    const reveal = (root: ParentNode) => root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.style.opacity = "0";
      stops.push(inView(el, () => enter(el, 0, 32), { margin: "0px 0px -12% 0px" }));
    });
    // On a phone, pages slide like an app's: forward from the right, back from the left.
    const phone = matchMedia("(max-width: 1023px)"), depth = () => location.pathname.split("/").length;
    let from = { path: location.pathname, depth: depth() }, side = 0;
    const arrived = (els: HTMLElement[]) => {
      if (location.pathname.endsWith("/take")) return;
      if (from.path !== location.pathname) { side = Math.sign(depth() - from.depth); from = { path: location.pathname, depth: depth() }; }
      els.filter((el) => el.getAttribute("role") !== "status").forEach((el, n) => {
        if (phone.matches && side) enter(el, 0, side * 36, "x");
        else enter(el, Math.min(n, 8) * 0.05);
      });
      els.forEach(reveal);
    };
    reveal(document);
    const watch = new MutationObserver((records) => {
      const added = records.flatMap((r) => [...r.addedNodes]).filter((n): n is HTMLElement => n instanceof HTMLElement && n.isConnected);
      const sections = added.flatMap((el) => {
        if (el.parentElement?.tagName === "MAIN") return [el];
        const main = el.tagName === "MAIN" ? el : el.querySelector("main");
        return main ? ([...main.children] as HTMLElement[]) : [];
      });
      if (sections.length) arrived([...new Set(sections)]);
    });
    watch.observe(document.body, { childList: true, subtree: true });
    return () => { watch.disconnect(); stops.forEach((s) => s()); };
  }, []);
  return <LazyMotion features={features} strict><MotionConfig reducedMotion="user">{children}</MotionConfig></LazyMotion>;
}
