import type { CSSProperties } from "react";
import { citadel, FULL, SIZE } from "@/lib/citadel";
import { cx } from "./ui";

const W = 13, D = 7, H = 10; // half a block's width and depth on screen, and its height
const at = (x: number, y: number, z: number) => [(x - y) * W, (x + y) * D - z * H] as const;
const poly = (...p: (readonly [number, number])[]) => p.map(([a, b]) => `${a},${b}`).join(" ");
/** Drawn for the indigo panel it stands on, in both themes. Blocks still to come are faint outlines on the ground. */
export function MyCitadel({ count, className }: { count: number; className?: string }) {
  const blocks = citadel(count).filter((b) => b.built), left = -SIZE * W - 4, done = count >= FULL;
  const [fx, fy] = at(2.5, 2.5, 7);
  return (
    <svg viewBox={`${left} -54 ${-left * 2} ${SIZE * 2 * D + 62}`} className={cx("overflow-visible", className)} role="img" aria-label={`Your citadel, ${Math.min(count, FULL)} of ${FULL} blocks built`}>
      <polygon points={poly(at(-0.35, -0.35, 0), at(SIZE + 0.35, -0.35, 0), at(SIZE + 0.35, SIZE + 0.35, 0), at(-0.35, SIZE + 0.35, 0))} fill="#fff" fillOpacity="0.09" stroke="#fff" strokeOpacity="0.28" strokeWidth="0.7" />
      {Array.from({ length: SIZE - 1 }, (_, i) => i + 1).map((i) => <g key={i} stroke="#fff" strokeOpacity="0.16" strokeWidth="0.5"><path d={`M${at(i, 0, 0)}L${at(i, SIZE, 0)}`} /><path d={`M${at(0, i, 0)}L${at(SIZE, i, 0)}`} /></g>)}
      {blocks.map(({ x, y, z }) => (
        <g key={`${x}${y}${z}`} className="block-in" style={{ "--i": z } as CSSProperties} stroke="#312e81" strokeOpacity="0.22" strokeWidth="0.4" strokeLinejoin="round">
          <polygon points={poly(at(x, y + 1, z + 1), at(x + 1, y + 1, z + 1), at(x + 1, y + 1, z), at(x, y + 1, z))} fill="#a5b4fc" />
          <polygon points={poly(at(x + 1, y, z + 1), at(x + 1, y + 1, z + 1), at(x + 1, y + 1, z), at(x + 1, y, z))} fill="#7c83f5" />
          <polygon points={poly(at(x, y, z + 1), at(x + 1, y, z + 1), at(x + 1, y + 1, z + 1), at(x, y + 1, z + 1))} fill="#eef2ff" />
        </g>
      ))}
      {done && <g className="block-in" style={{ "--i": 8 } as CSSProperties}><path d={`M${fx} ${fy}v-17`} stroke="#eef2ff" strokeWidth="1.4" strokeLinecap="round" /><path d={`M${fx} ${fy - 17}l13 3.6-13 4.4z`} fill="#fbbf24" /></g>}
    </svg>
  );
}
