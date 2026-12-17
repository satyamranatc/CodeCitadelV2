"use client";
import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { cx } from "../ui";
import "./landing.css";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Everything marked data-look inside it looks at the pointer, and --mx and --my say where the pointer is.
 * It only listens while it is on screen, and does its sums once a frame at most.
 */
export function Look({ children, className, ...p }: ComponentProps<"div">) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!;
    if (calm()) return;
    let frame = 0, x = 0, y = 0;
    const look = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${x - box.left}px`); el.style.setProperty("--my", `${y - box.top}px`);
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

/** A card that leans a little towards a mouse. Fingers and people who prefer less motion get a still card. */
export function Lean({ children, className, by = 5 }: { children: ReactNode; className?: string; by?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const set = (x: number, y: number) => { box.current?.style.setProperty("--ry", `${x * by}deg`); box.current?.style.setProperty("--rx", `${-y * by}deg`); };
  return (
    <div onPointerMove={(e) => { if (e.pointerType !== "mouse" || calm()) return; const r = e.currentTarget.getBoundingClientRect(); set(((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2); }} onPointerLeave={() => set(0, 0)}>
      <div ref={box} className={cx("lean", className)}>{children}</div>
    </div>
  );
}
