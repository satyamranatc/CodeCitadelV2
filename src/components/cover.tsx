import type { CSSProperties, ReactNode } from "react";
import { cx } from "./ui";

/** Each class keeps its own colour everywhere, so students find it by colour as well as name. White text passes AA on all six. */
const COVERS = ["#4338ca", "#0369a1", "#b45309", "#047857", "#be185d", "#7e22ce"];
const seedOf = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
export const colorOf = (id: string) => COVERS[parseInt(id.slice(-4), 16) % COVERS.length] ?? COVERS[0]!;

/** A citadel wall climbing to the right. The towers differ for every class, and rise when its card is pointed at. */
export function Rampart({ id, className, fill = "#fff", strong = 1 }: { id: string; className?: string; fill?: string; strong?: number }) {
  const seed = seedOf(id), n = 9;
  return (
    <svg viewBox="0 0 180 100" preserveAspectRatio="xMaxYMax meet" aria-hidden className={cx("absolute inset-y-0 right-0 h-full", className)}>
      {Array.from({ length: n }, (_, i) => {
        const h = 12 + i * 7 + ((seed >> (i * 3)) & 7) * 3, y = 100 - h, x = i * 20;
        // Two battlements on top of every tower, as in the logo.
        return <path key={i} d={`M${x} 130V${y}h6v5h8v-5h6V130z`} fill={fill} fillOpacity={(0.05 + i * 0.012) * strong} className="rampart" style={{ "--i": i } as CSSProperties} />;
      })}
    </svg>
  );
}
export function Cover({ id, className, children }: { id: string; className?: string; children?: ReactNode }) {
  return <div className={cx("relative isolate overflow-hidden text-white", className)} style={{ background: colorOf(id) }}><Rampart id={id} className="-z-10" />{children}</div>;
}
