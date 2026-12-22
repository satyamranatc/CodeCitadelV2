"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Every character on the site looks at the pointer: any drawing with the class `looks`, on any page, without that page
 * doing anything (globals.css moves the `face` inside it). One listener for all of them, and its sums are done once a frame
 * at most. An exam is left still, and so is everything for people who asked for less motion.
 */
export function Eyes() {
  const still = /\/(take|attempt)(\/|$)/.test(usePathname());
  useEffect(() => {
    if (still || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0, x = 0, y = 0;
    const look = () => {
      frame = 0;
      // Read every place first and write afterwards, so the browser lays the page out once. What is scrolled away is left alone.
      const seen = [...document.querySelectorAll<SVGElement>("svg.looks")].map((el) => [el, el.getBoundingClientRect()] as const).filter(([, r]) => r.width && r.bottom > 0 && r.top < innerHeight);
      for (const [el, r] of seen) {
        const dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2), far = Math.hypot(dx, dy) || 1, pull = Math.min(1, far / 90);
        el.style.setProperty("--ex", ((dx / far) * pull).toFixed(2)); el.style.setProperty("--ey", ((dy / far) * pull).toFixed(2));
      }
    };
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; frame ||= requestAnimationFrame(look); };
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", move, { passive: true });
    return () => { removeEventListener("pointermove", move); removeEventListener("pointerdown", move); cancelAnimationFrame(frame); };
  }, [still]);
  return null;
}
