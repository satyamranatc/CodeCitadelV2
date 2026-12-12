import { column, LOOSE, SIZE } from "./citadel-map";
import { cx } from "./ui";

/**
 * The citadel as plain SVG, drawn on the server. It paints with the page and is all that people
 * without WebGL, or who prefer less motion, ever see. Citadel3D takes over on top of it.
 */
const W = 22, H = 12.5, Z = 21;

const at = (i: number, j: number, z: number) => `${((i - j) * W).toFixed(1)} ${((i + j) * H - z * Z).toFixed(1)}`;
const quad = (...p: string[]) => `M${p.join("L")}Z`;
const leftFace = (i: number, j: number, a: number, b: number) => quad(at(i, j + 1, a), at(i + 1, j + 1, a), at(i + 1, j + 1, b), at(i, j + 1, b));
const rightFace = (i: number, j: number, a: number, b: number) => quad(at(i + 1, j, a), at(i + 1, j + 1, a), at(i + 1, j + 1, b), at(i + 1, j, b));

const cells = Array.from({ length: SIZE * SIZE }, (_, n) => ({ i: Math.floor(n / SIZE), j: n % SIZE }))
  .sort((a, b) => a.i + a.j - b.i - b.j)
  .flatMap(({ i, j }) => {
    const c = column(i, j);
    if (!c) return [];
    const front = { l: column(i, j + 1), r: column(i + 1, j) };
    const faces: { d: string; fill: string }[] = [];
    for (const side of ["l", "r"] as const) {
      const next = front[side], face = side === "l" ? leftFace : rightFace;
      const wall = Math.max(next?.top ?? 0, 0);
      if (c.top > wall) faces.push({ d: face(i, j, c.top, wall), fill: `var(--${c.stair ? "s" : "w"}${side})` });
      const rock = next?.bottom ?? 0;
      if (c.bottom < rock) faces.push({ d: face(i, j, rock, c.bottom), fill: `var(--r${side})` });
    }
    faces.push({ d: quad(at(i, j, c.top), at(i + 1, j, c.top), at(i + 1, j + 1, c.top), at(i, j + 1, c.top)), fill: `var(--${c.stair ? "s" : "w"}t)` });
    // Steps light up from the bottom: they start in the wall's colours and turn to their own.
    return faces.map((f, n) => ({ ...f, key: `${i}-${j}-${n}`, delay: c.stair && f.fill.startsWith("var(--s") ? 300 + (SIZE - j) * 130 : null }));
  });

/** Lit windows on the keep, as [along the wall, height]. */
const windows = [5.35, 7.35].flatMap((x) => [7.4, 8.7].flatMap((z) => [
  quad(at(x, 8, z + 0.7), at(x + 0.3, 8, z + 0.7), at(x + 0.3, 8, z), at(x, 8, z)),
  quad(at(8, x, z + 0.7), at(8, x + 0.3, z + 0.7), at(8, x + 0.3, z), at(8, x, z)),
]));

export function Citadel({ className }: { className?: string }) {
  return (
    <svg viewBox="-290 -172 580 580" className={cx("animate-[drift_9s_ease-in-out_infinite]", className)} role="img" aria-label="A floating citadel with a staircase leading up to its tallest tower">
      <g strokeWidth={0.6} strokeLinejoin="round">
        {cells.map((c) => c.delay === null
          ? <path key={c.key} d={c.d} fill={c.fill} stroke={c.fill} />
          : <path key={c.key} d={c.d} fill={c.fill} className="animate-[light_500ms_ease-out_backwards]" style={{ animationDelay: `${c.delay}ms` }} />)}
      </g>
      <path d={windows.join("")} fill="var(--gold-mark)" className="animate-[light_500ms_1300ms_backwards]" />
      {LOOSE.map((b) => (
        <g key={b.x} transform={`translate(${b.x} ${b.y}) scale(${b.s})`}>
          <path d={quad(at(0, 0, 1.2), at(1, 0, 1.2), at(1, 1, 1.2), at(0, 1, 1.2))} fill="var(--wt)" />
          <path d={leftFace(0, 0, 1.2, 0)} fill="var(--wl)" /><path d={rightFace(0, 0, 1.2, 0)} fill="var(--wr)" />
        </g>
      ))}
    </svg>
  );
}
