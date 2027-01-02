"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { citadel, FULL, progressOf, SEEN_COOKIE, SIZE, stoodAt, writeSeen } from "@/lib/citadel";
import { cx } from "./ui";

const W = 13, D = 7, H = 10; // half a block's width and depth on screen, and its height
const at = (x: number, y: number, z: number) => [(x - y) * W, (x + y) * D - z * H] as const;
const poly = (...p: (readonly [number, number])[]) => p.map(([a, b]) => `${a},${b}`).join(" ");
/** Walls are a little darker near the ground, as they are in daylight. */
const shade = (top: number, foot: number) => (z: number) => { const t = Math.min(1, z / 5); return `#${[16, 8, 0].map((s) => Math.round(((foot >> s) & 255) * (1 - t) + ((top >> s) & 255) * t).toString(16).padStart(2, "0")).join("")}`; };
const FRONT = shade(0xb4c0fd, 0x8d9af6), SIDE = shade(0x868df7, 0x5d62dc);
const wait = (n: number, more = 0) => ({ "--wait": `${450 + Math.min(n, 8) * 160 + more}ms` }) as CSSProperties;
/** What has already landed since this tab was opened. Coming back to Home shows the page as it was first sent, and a block lands only once. */
let landed = "";

/**
 * Drawn for the indigo panel it stands on, in both themes. Blocks still to come are faint outlines on the ground.
 * What was there last time simply stands. A block earned since then falls into place in gold and cools to the colour of the rest.
 * On a device that hasn't shown it before, the whole citadel settles in once.
 */
export function MyCitadel({ blocks: total, seen, me, late = 0, remember = true, className }: { blocks: number; /** How many blocks this browser has shown before, or null when it hasn't. */ seen: number | null; me: string; /** Milliseconds the new blocks wait for something else first. */ late?: number; /** False when blocks earned earlier are still to land on Home. */ remember?: boolean; className?: string }) {
  const { built } = progressOf(total), mark = writeSeen(me, total), [before] = useState(() => landed), svg = useRef<SVGSVGElement>(null);
  const still = before === mark, first = seen === null && !still, blocks = citadel(built, still ? built : stoodAt(total, seen)).filter((b) => b.built), left = -SIZE * W - 4;
  const fresh = blocks.filter((b) => b.fresh !== null).length, [fx, fy] = at(2.5, 2.5, 7);
  useEffect(() => {
    if (!remember) return;
    // Remembered only when it has really been on the screen, so nobody misses a block that lands further down.
    const look = new IntersectionObserver(([e]) => { if (!e?.isIntersecting) return; look.disconnect(); landed = mark; document.cookie = `${SEEN_COOKIE}=${mark}; path=/; max-age=31536000; samesite=lax`; }, { threshold: 0.3 });
    look.observe(svg.current!);
    return () => look.disconnect();
  }, [mark, remember]);
  /** A tap sends a small wave through the walls, from the back to the front. */
  const wave = () => { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) svg.current?.querySelectorAll<SVGGElement>("[data-turn]").forEach((el) => el.animate?.({ translate: ["0 0", "0 -6px", "0 1px", "0 0"] }, { duration: 480, delay: Number(el.dataset.turn) * 55, easing: "ease-in-out" })); };
  return (
    <svg ref={svg} onPointerDown={wave} viewBox={`${left} -54 ${-left * 2} ${SIZE * 2 * D + 62}`} className={cx("overflow-visible", className)} role="img" aria-label={`Your citadel, ${built} of ${FULL} blocks built`}>
      <defs><radialGradient id="citadel-shadow"><stop offset="0.45" stopColor="#1e1b4b" stopOpacity="0.5" /><stop offset="1" stopColor="#1e1b4b" stopOpacity="0" /></radialGradient></defs>
      <ellipse cx="0" cy={SIZE * D + 9} rx={SIZE * W + 12} ry={SIZE * D + 8} fill="url(#citadel-shadow)" />
      <polygon points={poly(at(-0.35, -0.35, 0), at(SIZE + 0.35, -0.35, 0), at(SIZE + 0.35, SIZE + 0.35, 0), at(-0.35, SIZE + 0.35, 0))} fill="#fff" fillOpacity="0.09" stroke="#fff" strokeOpacity="0.28" strokeWidth="0.7" />
      {Array.from({ length: SIZE - 1 }, (_, i) => i + 1).map((i) => <g key={i} stroke="#fff" strokeOpacity="0.16" strokeWidth="0.5"><path d={`M${at(i, 0, 0)}L${at(i, SIZE, 0)}`} /><path d={`M${at(0, i, 0)}L${at(SIZE, i, 0)}`} /></g>)}
      {blocks.map(({ x, y, z, fresh }) => {
        const top = poly(at(x, y, z + 1), at(x + 1, y, z + 1), at(x + 1, y + 1, z + 1), at(x, y + 1, z + 1));
        return (
          <g key={`${x}${y}${z}`} data-turn={x + y + z / 2} style={fresh !== null ? wait(fresh, late) : undefined}>
            <g className={fresh !== null ? "block-new" : first ? "block-in" : undefined} style={{ "--i": z } as CSSProperties} stroke="#312e81" strokeOpacity="0.22" strokeWidth="0.4" strokeLinejoin="round">
              <polygon points={poly(at(x, y + 1, z + 1), at(x + 1, y + 1, z + 1), at(x + 1, y + 1, z), at(x, y + 1, z))} fill={FRONT(z)} style={{ "--wl": "#fbbf24" } as CSSProperties} />
              <polygon points={poly(at(x + 1, y, z + 1), at(x + 1, y + 1, z + 1), at(x + 1, y + 1, z), at(x + 1, y, z))} fill={SIDE(z)} style={{ "--wl": "#d99a0b" } as CSSProperties} />
              <polygon points={top} fill="#eef2ff" style={{ "--wl": "#fde68a" } as CSSProperties} />
            </g>
            {fresh !== null && <polygon points={top} className="block-glow" fill="none" stroke="#fde68a" strokeWidth="0.9" strokeLinejoin="round" />}
          </g>
        );
      })}
      {built >= FULL && <g data-turn={8} className={first || fresh ? "block-in" : undefined} style={first ? { "--i": 8 } as CSSProperties : fresh ? { animationDelay: `${450 + Math.min(fresh, 9) * 160 + 400}ms` } : undefined}><path d={`M${fx} ${fy}v-17`} stroke="#eef2ff" strokeWidth="1.4" strokeLinecap="round" /><path d={`M${fx} ${fy - 17}l13 3.6-13 4.4z`} fill="#fbbf24" /></g>}
    </svg>
  );
}
