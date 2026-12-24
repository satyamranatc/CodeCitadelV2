import { column, LOOSE, MID, SIZE } from "./citadel-map";
import { CODE_LOGOS, type CodeLogo } from "./code-logos";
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
    // The castle builds itself as the page opens: the outer ring lands first, the tower last.
    const ring = Math.max(Math.abs(i - MID), Math.abs(j - MID));
    return [{ key: `${i}-${j}`, lands: (MID - ring) * 110 + ((i * 7 + j * 13) % 5) * 32, faces: faces.map((f) => ({ ...f, delay: c.stair && f.fill.startsWith("var(--s") ? 900 + (SIZE - j) * 130 : null })) }];
  });

/** Lit windows on the keep, as [along the wall, height]. */
const windows = [5.35, 7.35].flatMap((x) => [7.4, 8.7].flatMap((z) => [
  quad(at(x, 8, z + 0.7), at(x + 0.3, 8, z + 0.7), at(x + 0.3, 8, z), at(x, 8, z)),
  quad(at(8, x, z + 0.7), at(8, x + 0.3, z + 0.7), at(8, x + 0.3, z), at(8, x, z)),
]));

/** A logo drawn in a 100 by 100 box, the same as the 3D scene paints it. */
function LogoFace({ logo }: { logo: CodeLogo }) {
  const len = logo.label?.length ?? 0, size = logo.corner ? 44 : len > 3 ? 30 : len > 2 ? 36 : 50;
  return (
    <>
      <rect width={100} height={100} fill={logo.bg} />
      {logo.glyph === "atom" ? (
        <g fill="none" stroke={logo.fg} strokeWidth={4.5}>
          {[0, 60, -60].map((a) => <ellipse key={a} cx={50} cy={50} rx={38} ry={14} transform={`rotate(${a} 50 50)`} />)}
          <circle cx={50} cy={50} r={7} fill={logo.fg} stroke="none" />
        </g>
      ) : logo.glyph === "branch" ? (
        <g fill={logo.fg} stroke={logo.fg} strokeWidth={7} strokeLinecap="round">
          <path d="M34 22V78M34 60Q34 40 66 36" fill="none" /><circle cx={34} cy={22} r={9.5} /><circle cx={34} cy={78} r={9.5} /><circle cx={66} cy={36} r={9.5} />
        </g>
      ) : (
        <text x={logo.corner ? 92 : 50} y={logo.corner ? 92 : 53} fill={logo.fg} fontSize={size} fontWeight={800} fontFamily="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Arial, sans-serif"
          textAnchor={logo.corner ? "end" : "middle"} dominantBaseline={logo.corner ? "alphabetic" : "central"}>{logo.label}</text>
      )}
    </>
  );
}

/** Which languages float in the drawing, one per loose block. */
const DRAWN = ["JavaScript", "Python", "React", "Java"].map((name) => CODE_LOGOS.find((l) => l.name === name)!);
const FACE = 1.2 * Z / 100;

function Cube({ logo }: { logo: CodeLogo }) {
  return (
    <>
      <path d={quad(at(0, 0, 1.2), at(1, 0, 1.2), at(1, 1, 1.2), at(0, 1, 1.2))} fill={logo.top} />
      <g transform={`matrix(${W / 100} ${H / 100} 0 ${FACE} ${-W} ${H - 1.2 * Z})`}><LogoFace logo={logo} /></g>
      <g transform={`matrix(${W / 100} ${-H / 100} 0 ${FACE} 0 ${2 * H - 1.2 * Z})`}><LogoFace logo={logo} /><rect width={100} height={100} fill="#000" opacity={0.28} /></g>
    </>
  );
}
/** One language block by itself. */
export function CodeCube({ name, className, style }: { name: string; className?: string; style?: React.CSSProperties }) {
  const logo = CODE_LOGOS.find((l) => l.name === name);
  return logo ? <svg viewBox="-23 -26.5 46 52.5" className={className} style={style} aria-hidden><Cube logo={logo} /></svg> : null;
}

export function Citadel({ className }: { className?: string }) {
  return (
    <svg viewBox="-290 -172 580 580" className={cx("animate-[drift_9s_ease-in-out_infinite]", className)} role="img" aria-label="A floating citadel with a staircase leading up to its tallest tower">
      <g strokeWidth={0.6} strokeLinejoin="round">
        {cells.map((c) => <g key={c.key} className="castle-block" style={{ animationDelay: `${c.lands}ms` }}>{c.faces.map((f) => f.delay === null
          ? <path key={f.d} d={f.d} fill={f.fill} stroke={f.fill} />
          : <path key={f.d} d={f.d} fill={f.fill} className="animate-[light_500ms_ease-out_backwards]" style={{ animationDelay: `${f.delay}ms` }} />)}</g>)}
      </g>
      <path d={windows.join("")} fill="var(--gold-mark)" className="animate-[fade_500ms_1500ms_backwards]" />
      {LOOSE.map((b, n) => {
        const logo = DRAWN[n % DRAWN.length]!;
        return (
          <g key={b.x} transform={`translate(${b.x} ${b.y}) scale(${Math.max(b.s, 0.75) * 1.6})`}><g className="animate-[pop_600ms_ease-out_backwards]" style={{ animationDelay: `${1100 + n * 130}ms` }}><Cube logo={logo} /></g></g>
        );
      })}
    </svg>
  );
}
