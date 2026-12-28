import type { CSSProperties } from "react";
import { cx } from "./ui";

/** Six sparks that fly off something that was just pressed or finished. It stands in the middle of a `relative` box and takes no room. A new `key` lights them again. */
export const Sparks = ({ size = "size-12!", late = 0 }: { /** How far they reach. The default suits an icon that stands free. */ size?: `size-${number}!`; /** Milliseconds to wait first. */ late?: number }) => (
  <svg viewBox="0 0 48 48" aria-hidden className={cx("sparks pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible", size)} style={{ "--late": `${late}ms` } as CSSProperties}>
    {[0, 60, 120, 180, 240, 300].map((turn, i) => <g key={turn} transform={`rotate(${turn} 24 24)`}><path d="M24 9.500V5" fill="none" strokeWidth={size === "size-36!" ? 1.6 : 2.6} strokeLinecap="round" className={i % 2 ? "stroke-gold-mark" : "stroke-brand"} /></g>)}
  </svg>
);
