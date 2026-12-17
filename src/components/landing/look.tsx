"use client";
import { useEffect, useRef, type ComponentProps } from "react";
import "./landing.css";

/**
 * Everything marked data-look inside it looks at the pointer.
 * It only listens while it is on screen, and does its sums once a frame at most.
 */
export function Look({ children, className, ...p }: ComponentProps<"div">) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0, x = 0, y = 0;
    const look = () => {
      frame = 0;
      // Read every place first and write afterwards, so the browser lays the page out once.
      const all = [...el.querySelectorAll<HTMLElement>("[data-look]")], at = all.map((a) => a.getBoundingClientRect());
      all.forEach((a, i) => {
        const r = at[i]!, dx = x - (r.left + r.width / 2), dy = y - (r.top + r.height / 2), far = Math.hypot(dx, dy) || 1, pull = Math.min(1, far / 90);
        a.style.setProperty("--ex", ((dx / far) * pull).toFixed(2)); a.style.setProperty("--ey", ((dy / far) * pull).toFixed(2));
      });
    };
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; frame ||= requestAnimationFrame(look); };
    const listen = (on: boolean) => { for (const t of ["pointermove", "pointerdown"] as const) (on ? addEventListener : removeEventListener)(t, move as EventListener, { passive: true }); };
    const seen = new IntersectionObserver(([e]) => listen(e!.isIntersecting));
    seen.observe(el);
    return () => { seen.disconnect(); listen(false); cancelAnimationFrame(frame); };
  }, []);
  return <div ref={root} className={className} {...p}>{children}</div>;
}
