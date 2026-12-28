"use client";
import { LazyMotion, MotionConfig } from "motion/react";
import { useEffect, type ReactNode } from "react";
import { hello } from "./tricks";

const features = () => import("./motion-features").then((m) => m.default);
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
/** What fills, counts or lands. Its styles are in globals.css. */
const FILLS = ".grow-x, .grow-y, .ring-fill, .web-fill, .count, .counted, .block-in, .block-new, .block-new polygon, .block-glow, .crowned, .pen, .taped";

function enter(el: HTMLElement, delay = 0, distance = 12, axis: "x" | "y" = "y") {
  // The browser's own animation: nothing to download, and it leaves nothing behind that could trap fixed and sticky children.
  el.animate?.([{ opacity: 0, translate: axis === "x" ? `${distance}px 0` : `0 ${distance}px` }, { opacity: 1, translate: "0 0" }], { duration: axis === "x" ? 320 : 450, delay: delay * 1000, easing: EASE, fill: "backwards" });
}

/**
 * Motion for every page, in one place. When a page's content arrives, including after its loading
 * state, its sections rise in one after another. Parts marked data-reveal wait until scrolled to; a number there is their turn in a row.
 * Bars, rings and their numbers further down also wait, so they fill in front of the reader and not before. On paper they are always full.
 * What the server sent is never hidden, so pages read normally before, or without, JavaScript.
 * The character at the top of a page says hello the first time that page is opened.
 * The exam screen is left still on purpose.
 */
export function PageMotion({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Hidden by an animation that stands still, not by a style: React may still be waking up this part and expects it as the server sent it.
    const hidden = new Map<Element, Animation>();
    // The box is watched, not the bar: a bar that hasn't begun has no width to be seen. Parts that belong together share the box marked data-fills.
    const waiting = new Map<Element, Set<Animation>>();
    const looked = new IntersectionObserver((all) => { for (const { isIntersecting, target } of all) if (isIntersecting && ![...hidden.keys()].some((el) => el.contains(target))) { looked.unobserve(target); waiting.get(target)?.forEach((a) => a.play()); waiting.delete(target); } }, { threshold: 0.3 });
    const hold = (roots: ParentNode[]) => {
      if (location.pathname.endsWith("/take")) return;
      const found = new Set(roots.flatMap((r) => [...(r instanceof Element && r.matches(FILLS) ? [r] : []), ...r.querySelectorAll(FILLS)]));
      const below = [...found].flatMap((el) => { const box = el.closest("[data-fills]") ?? el.closest("svg")?.parentElement ?? el.parentElement; return box && box.getBoundingClientRect().top >= innerHeight ? [{ box, runs: el.getAnimations().filter((a) => "animationName" in a) }] : []; });
      for (const { box, runs } of below) {
        if (!runs.length) continue;
        for (const a of runs) { a.pause(); a.currentTime = 0; }
        waiting.set(box, new Set([...(waiting.get(box) ?? []), ...runs])); looked.observe(box);
      }
    };
    const full = () => { waiting.forEach((runs) => runs.forEach((a) => a.finish())); waiting.clear(); looked.disconnect(); };
    addEventListener("beforeprint", full);
    const seen = new IntersectionObserver((all) => { for (const { isIntersecting, target } of all) if (isIntersecting) { seen.unobserve(target); enter(target as HTMLElement, (Number((target as HTMLElement).dataset.reveal) || 0) * 0.07, 32); hidden.get(target)?.cancel(); hidden.delete(target); waiting.forEach((_, box) => { if (target.contains(box)) { looked.unobserve(box); looked.observe(box); } }); } }, { rootMargin: "0px 0px -12% 0px" });
    const reveal = (root: ParentNode) => root.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      const still = el.animate?.({ opacity: [0, 0] }, { duration: 1, fill: "both" }); if (!still || hidden.has(el)) { still?.cancel(); return; }
      hidden.set(el, still);
      seen.observe(el);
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
      hidden.forEach((still, el) => { if (!el.isConnected) { still.cancel(); seen.unobserve(el); hidden.delete(el); } });
      waiting.forEach((_, box) => { if (!box.isConnected) { looked.unobserve(box); waiting.delete(box); } });
      els.forEach(reveal); els.forEach(hello);
    };
    reveal(document); hold([document]); if (!location.pathname.endsWith("/take")) hello(document);
    const watch = new MutationObserver((records) => {
      const added = records.flatMap((r) => [...r.addedNodes]).filter((n): n is HTMLElement => n instanceof HTMLElement && n.isConnected);
      const sections = added.flatMap((el) => {
        if (el.parentElement?.tagName === "MAIN") return [el];
        const main = el.tagName === "MAIN" ? el : el.querySelector("main");
        return main ? ([...main.children] as HTMLElement[]) : [];
      });
      if (sections.length) arrived([...new Set(sections)]);
      if (added.length) hold(added);
    });
    watch.observe(document.body, { childList: true, subtree: true });
    return () => { watch.disconnect(); seen.disconnect(); hidden.forEach((a) => a.cancel()); removeEventListener("beforeprint", full); full(); };
  }, []);
  return <LazyMotion features={features} strict><MotionConfig reducedMotion="user">{children}</MotionConfig></LazyMotion>;
}
