import type { ReactNode } from "react";
import { Head, type Items, Svg, Txt } from "./art-kit";
import { cx } from "./ui";

/** The drawings made for the machine learning notes. Wherever a picture shows a result, such as a fitted line or the nearest points, it works that out from its own dots, so it can't be wrong. */
type P = [x: number, y: number];
type Tone = "brand" | "gold" | "green" | "danger" | "quiet";
const LINE: Record<Tone, string> = { brand: "stroke-brand", gold: "stroke-gold-mark", green: "stroke-[#0f9f6e]", danger: "stroke-danger", quiet: "stroke-line-strong" };
const WORD: Record<Tone, string> = { brand: "fill-brand-strong", gold: "fill-gold", green: "fill-[#0b7a55] dark:fill-[#5eead4]", danger: "fill-danger", quiet: "fill-muted" };
const WASH: Record<Tone, string> = { brand: "fill-brand", gold: "fill-gold-mark", green: "fill-[#0f9f6e]", danger: "fill-danger", quiet: "fill-line-strong" };
const GROUP: Tone[] = ["brand", "gold", "green", "quiet"];
const Go = ({ d, tone = "brand", dash }: { d: string; tone?: Tone; dash?: boolean }) => <path d={d} fill="none" className={LINE[tone]} strokeWidth={1.7} strokeDasharray={dash ? "5 4" : undefined} markerEnd="url(#to)" />;
const far = (a: readonly (number | undefined)[], b: readonly (number | undefined)[]) => (a[0]! - b[0]!) ** 2 + (a[1]! - b[1]!) ** 2;
const nearest = (p: number[], list: number[][]) => list.reduce((best, c, i) => (far(p, c) < far(p, list[best]!) ? i : best), 0);
/** Each group has its own shape as well as its own colour, for readers who can't tell the colours apart. */
const Dot = ({ x, y, g = 0, r = 5.5, pale }: { x: number; y: number; g?: number; r?: number; pale?: boolean }) => { const look = WASH[GROUP[g] ?? "brand"], o = pale ? 0.35 : 1; return g === 1 ? <path d={`M${x} ${y - r * 1.2}L${x + r * 1.15} ${y + r * 0.8}H${x - r * 1.15}Z`} className={look} opacity={o} /> : g === 2 ? <rect x={x - r * 0.9} y={y - r * 0.9} width={r * 1.8} height={r * 1.8} rx={1.5} className={look} opacity={o} /> : <circle cx={x} cy={y} r={r} className={look} opacity={o} />; };

interface Panel {
  title?: string; say?: string; points?: [x: number, y: number, group?: number][]; lines?: { pts: P[]; tone?: Tone; dash?: boolean; wide?: boolean }[]; areas?: { pts: P[]; tone: Tone }[]; rings?: [x: number, y: number, r: number][];
  /** Draws the best straight line through the points. `gaps` also draws how far each point is from it. */ fit?: boolean; gaps?: boolean;
  /** A new point, and how many neighbours to join it to. */ ask?: P; near?: number;
  /** Middles of groups. Every point takes the group of the middle closest to it. */ centers?: P[]; words?: [x: number, y: number, text: string, tone?: Tone][];
}
/** Dots on paper. Everything is 0 to 100 both ways, with 0,0 at the bottom left. */
function Paper({ p, x, y, small }: { p: Panel; x?: string; y?: string; small?: boolean }) {
  const W = small ? 240 : 360, H = small ? 180 : 236, L = y ? 30 : 12, B = x ? H - 28 : H - 12, X = (n: number) => L + (n / 100) * (W - L - 12), Y = (n: number) => B - (n / 100) * (B - 12), pts = p.points ?? [], n = pts.length;
  const mx = pts.reduce((a, q) => a + q[0], 0) / n, my = pts.reduce((a, q) => a + q[1], 0) / n, slope = pts.reduce((a, q) => a + (q[0] - mx) * (q[1] - my), 0) / pts.reduce((a, q) => a + (q[0] - mx) ** 2, 0), on = (v: number) => my + slope * (v - mx);
  const shape = (l: P[]) => l.map(([a, b], i) => `${i ? "L" : "M"}${X(a).toFixed(1)} ${Y(b).toFixed(1)}`).join(""), close = p.ask && p.near ? pts.map((q, i) => [far(q, p.ask!), i]).sort((a, b) => a[0]! - b[0]!).slice(0, p.near).map((q) => q[1]!) : [];
  return <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${p.title ? `${p.title}. ` : ""}${n} dots on a chart${x && y ? ` of ${y} against ${x}` : ""}${p.fit ? ", with the best straight line through them" : ""}${p.near ? `, and a new one joined to its ${p.near} nearest` : ""}${p.centers ? `, in ${p.centers.length} groups` : ""}.`} className={cx("mx-auto block w-full", !small && "max-w-[34rem]")}>
    {p.areas?.map((a, i) => <path key={i} d={`${shape(a.pts)}Z`} className={WASH[a.tone]} opacity={0.13} />)}
    <path d={`M${L} 8V${B}H${W - 8}`} fill="none" className="stroke-line-strong" strokeWidth={1.3} />
    {p.gaps && pts.map(([a, b], i) => <path key={i} d={`M${X(a)} ${Y(b)}V${Y(on(a))}`} className="stroke-danger" strokeWidth={1.8} />)}
    {p.fit && <path d={shape([[2, on(2)], [98, on(98)]])} className="stroke-brand" strokeWidth={2.6} strokeLinecap="round" />}
    {p.lines?.map((l, i) => <path key={i} d={shape(l.pts)} fill="none" className={LINE[l.tone ?? "brand"]} strokeWidth={l.wide ? 3.4 : 2.3} strokeDasharray={l.dash ? "5 5" : undefined} strokeLinecap="round" strokeLinejoin="round" />)}
    {p.rings?.map(([a, b, r], i) => <circle key={i} cx={X(a)} cy={Y(b)} r={r} fill="none" className="stroke-danger" strokeWidth={1.8} strokeDasharray="4 3" />)}
    {close.map((i) => <path key={i} d={`M${X(p.ask![0])} ${Y(p.ask![1])}L${X(pts[i]![0])} ${Y(pts[i]![1])}`} className="stroke-ink" strokeWidth={1.4} strokeDasharray="3 3" />)}
    {pts.map(([a, b, g], i) => <Dot key={i} x={X(a)} y={Y(b)} g={p.centers ? nearest([a, b], p.centers) : g} r={small ? 4.8 : 5.5} />)}
    {p.centers?.map(([a, b], i) => <g key={i}><circle cx={X(a)} cy={Y(b)} r={10} className={cx("fill-surface", LINE[GROUP[i]!])} strokeWidth={3} /><path d={`M${X(a) - 4} ${Y(b)}h8M${X(a)} ${Y(b) - 4}v8`} className={LINE[GROUP[i]!]} strokeWidth={2.4} /></g>)}
    {p.ask && <g><circle cx={X(p.ask[0])} cy={Y(p.ask[1])} r={10} className="fill-surface stroke-ink" strokeWidth={2} /><Txt x={X(p.ask[0])} y={Y(p.ask[1]) + 4.6} middle bold size={13}>?</Txt></g>}
    {p.words?.map(([a, b, t, tone]) => <Txt key={t} x={X(a)} y={Y(b)} middle bold size={12} className={WORD[tone ?? "quiet"]}>{t}</Txt>)}
    {x && <Txt x={(L + W) / 2} y={H - 8} middle size={12} className="fill-muted">{x}</Txt>}{y && <text x={-(B + 8) / 2} y={17} transform="rotate(-90)" textAnchor="middle" fontSize={12} className="fill-muted">{y}</text>}
  </svg>;
}
const Plot = ({ panels, x, y, ...one }: Panel & { panels?: Panel[]; x?: string; y?: string }) => panels ? <ul className={cx("mx-auto grid max-w-3xl grid-cols-2 gap-x-4 gap-y-6", panels.length === 3 && "sm:grid-cols-3")}>{panels.map((p, i) => <li key={i}><p className="mb-1 text-base font-semibold">{p.title}</p><Paper p={p} x={x} y={y} small />{p.say && <p className="mt-1 text-base leading-snug text-muted">{p.say}</p>}</li>)}</ul> : <Paper p={one} x={x} y={y} />;

/** Walking down a valley. The steps are really worked out: new place = old place minus rate times slope. */
const Hill = ({ items }: Items<[name: string, start: number, rate: number, steps: number, say: string][]>) => <ul className={cx("mx-auto grid max-w-3xl gap-x-4 gap-y-6", items.length > 1 ? "grid-cols-2 sm:grid-cols-3" : "max-w-md")}>{items.map(([name, start, rate, steps, say]) => {
  const X = (w: number) => 12 + (w / 8) * 216, Y = (w: number) => 156 - ((w - 4) ** 2 / 16) * 140, at = [start]; for (let i = 0; i < steps; i++) { const w = at.at(-1)!, n = w - rate * 2 * (w - 4); if (n < -0.2 || n > 8.2) break; at.push(n); }
  return <li key={name}><p className="mb-1 text-base font-semibold">{name}</p><svg viewBox="0 0 240 176" role="img" aria-label={`${name}: ${at.length - 1} steps in a valley, from ${start} to ${at.at(-1)!.toFixed(1)}. The bottom is at 4. ${say}`} className="block w-full">
    <path d={Array.from({ length: 41 }, (_, i) => `${i ? "L" : "M"}${X(i / 5).toFixed(1)} ${Y(i / 5).toFixed(1)}`).join("")} fill="none" className="stroke-line-strong" strokeWidth={3} strokeLinecap="round" />
    <path d={at.map((w, i) => `${i ? "L" : "M"}${X(w).toFixed(1)} ${Y(w).toFixed(1)}`).join("")} fill="none" className="stroke-brand" strokeWidth={1.6} strokeDasharray="4 3" />
    {at.map((w, i) => <circle key={i} cx={X(w)} cy={Y(w)} r={i === at.length - 1 ? 7 : 4.6} className={i === 0 ? "fill-gold-mark" : "fill-brand"} />)}<Txt x={120} y={173} middle size={12} className="fill-muted">lowest loss</Txt>
  </svg><p className="mt-1 text-base leading-snug text-muted">{say}</p></li>;
})}</ul>;

const ACT = { none: (v: number) => v, sigmoid: (v: number) => 1 / (1 + Math.exp(-v)), relu: (v: number) => Math.max(0, v) };
const short = (n: number) => String(Math.round(n * 100) / 100).replace("-", "−");
/** One neuron, with its sum written out and worked out. */
function Neuron({ inputs, bias, act = "sigmoid", out }: { inputs: [name: string, value: number, weight: number][]; bias: number; act?: keyof typeof ACT; out: string }) {
  const n = inputs.length, h = Math.max(150, n * 52 + 26), y = (i: number) => (h - 26) * ((i + 0.5) / n), c = (h - 26) / 2, sum = inputs.reduce((a, [, v, w]) => a + v * w, bias), end = ACT[act](sum);
  return <Svg h={h} label={`${inputs.map(([t, v, w]) => `${t} ${v} times ${w}`).join(", ")}, plus ${bias}, makes ${short(sum)}. After ${act} it is ${short(end)}: ${out}.`}><Head />
    {inputs.map(([t, v, w], i) => <g key={t}><path d={`M92 ${y(i)}L170 ${c}`} className={w < 0 ? "stroke-danger" : "stroke-brand"} strokeWidth={1 + Math.min(4, Math.abs(w) * 1.6)} /><rect x={2} y={y(i) - 19} width={92} height={38} rx={10} className="fill-brand-soft" /><Txt x={48} y={y(i) - 3} middle size={11.5} className="fill-muted">{t}</Txt><Txt x={48} y={y(i) + 12} middle bold size={12.5}>{v}</Txt><rect x={112} y={(y(i) * 0.62 + c * 0.38) - 9} width={34} height={18} rx={9} className="fill-surface" /><Txt x={129} y={(y(i) * 0.62 + c * 0.38) + 4} middle bold size={11.5} className={w < 0 ? "fill-danger" : "fill-brand-strong"}>{`×${short(w)}`}</Txt></g>)}
    <circle cx={192} cy={c} r={31} className="fill-brand" /><Txt x={192} y={c - 4} middle size={11} className="fill-on-brand">add up</Txt><Txt x={192} y={c + 13} middle bold size={14} className="fill-on-brand">{short(sum)}</Txt>
    <Go d={`M224 ${c}H242`} /><rect x={246} y={c - 22} width={112} height={44} rx={12} className="fill-gold-soft stroke-gold-mark" strokeWidth={1.2} /><Txt x={302} y={c - 4} middle size={11.5} className="fill-muted">{act === "none" ? "answer" : act}</Txt><Txt x={302} y={c + 13} middle bold size={13}>{`${short(end)} ${out}`}</Txt>
    <Txt x={192} y={h - 8} middle size={11.5} className="fill-muted">{`start value (bias) ${short(bias)}`}</Txt>
  </Svg>;
}

/** Columns of neurons, every one wired to every one in the next column. `off` are switched off, as column and row. */
function Layers({ sizes, names, off = [] }: { sizes: number[]; names: string[]; off?: [number, number][] }) {
  const most = Math.max(...sizes), h = most * 34 + 44, x = (i: number) => 34 + (i * 292) / (sizes.length - 1), y = (i: number, j: number) => (most * 34) / 2 + (j - (sizes[i]! - 1) / 2) * 34 + 4, gone = (i: number, j: number) => off.some(([a, b]) => a === i && b === j);
  return <Svg h={h} label={`A network: ${sizes.map((n, i) => `${names[i]} with ${n}`).join(", then ")}.${off.length ? ` ${off.length} are switched off.` : ""}`}>
    {sizes.slice(1).flatMap((n, i) => Array.from({ length: sizes[i]! }, (_, a) => Array.from({ length: n }, (_, b) => !gone(i, a) && !gone(i + 1, b) && <path key={`${i}${a}${b}`} d={`M${x(i)} ${y(i, a)}L${x(i + 1)} ${y(i + 1, b)}`} className="stroke-brand-mid" strokeOpacity={0.45} strokeWidth={1.1} />)))}
    {sizes.map((n, i) => <g key={i}>{Array.from({ length: n }, (_, j) => <circle key={j} cx={x(i)} cy={y(i, j)} r={11.5} className={gone(i, j) ? "fill-surface stroke-line-strong" : i === 0 ? "fill-brand-soft stroke-brand" : i === sizes.length - 1 ? "fill-gold-mark stroke-gold-mark" : "fill-brand stroke-brand"} strokeWidth={1.4} strokeDasharray={gone(i, j) ? "3 3" : undefined} />)}<Txt x={Math.min(322, Math.max(36, x(i)))} y={h - 8} middle size={11.5} className="fill-muted">{names[i]}</Txt></g>)}
  </Svg>;
}

type Ask = { q: string; yes: Ask; no: Ask } | { a: string; g?: number };
const isLeaf = (t: Ask): t is { a: string; g?: number } => "a" in t;
/** A decision tree: questions, with yes to the left and no to the right. A | starts a new line. */
function Questions({ root }: { root: Ask }) {
  const leaves = (t: Ask): number => (isLeaf(t) ? 1 : leaves(t.yes) + leaves(t.no)), deep = (t: Ask): number => (isLeaf(t) ? 1 : 1 + Math.max(deep(t.yes), deep(t.no))), w = 356 / leaves(root), shapes: ReactNode[] = [], wires: ReactNode[] = [], said: string[] = [];
  const put = (t: Ask, from: number, row: number): number => {
    const l = (isLeaf(t) ? t.a : t.q).split("|"), y = 6 + row * 82, bw = Math.min(isLeaf(t) ? w - 6 : 176, Math.max(...l.map((s) => s.length)) * 7 + 18), bh = l.length * 15 + 15;
    let x = from + w / 2;
    if (!isLeaf(t)) { const a = put(t.yes, from, row + 1), b = put(t.no, from + leaves(t.yes) * w, row + 1); x = (a + b) / 2; x = Math.max(bw / 2 + 2, Math.min(358 - bw / 2, x)); for (const [cx2, text] of [[a, "yes"], [b, "no"]] as const) wires.push(<g key={`${x}${cx2}${row}`}><path d={`M${x} ${y + bh}L${cx2} ${y + 82}`} className="stroke-line-strong" strokeWidth={1.6} /><rect x={(x + cx2) / 2 - 14} y={y + (bh + 82) / 2 - 8} width={28} height={16} rx={8} className="fill-surface" /><Txt x={(x + cx2) / 2} y={y + (bh + 82) / 2 + 4} middle size={11.5} bold className={text === "yes" ? "fill-brand-strong" : "fill-muted"}>{text}</Txt></g>); said.push(l.join(" ")); }
    shapes.push(<g key={`${from}-${row}`}><rect x={x - bw / 2} y={y} width={bw} height={bh} rx={10} className={isLeaf(t) ? (t.g ? "fill-gold-soft stroke-gold-mark" : "fill-brand-soft stroke-brand") : "fill-brand"} strokeWidth={1.2} />{l.map((s, i) => <Txt key={i} x={x} y={y + 19 + i * 15} middle bold size={12} className={isLeaf(t) ? "fill-ink" : "fill-on-brand"}>{s}</Txt>)}</g>);
    return x;
  };
  put(root, 2, 0);
  return <Svg h={deep(root) * 82 - 28} label={`A tree of questions: ${said.reverse().join(" Then: ")}`}>{wires}{shapes}</Svg>;
}

/** What was true against what the model said. */
const Confusion = ({ yes, no, tp, fn, fp, tn, says = [] }: { yes: string; no: string; tp: number; fn: number; fp: number; tn: number; says?: [string, string, string, string] | [] }) => { const cell = (n: number, t: string, say: string | undefined, good: boolean) => <td className={cx("rounded-2xl px-3 py-4 text-center align-top sm:px-5", good ? "bg-brand-soft" : "bg-danger-soft")}><span className="num block text-3xl font-semibold [font-stretch:114%]">{n}</span><span className="block text-base font-medium">{t}</span>{say && <span className="mt-1 block text-sm leading-snug text-muted sm:text-base">{say}</span>}</td>; return <table className="mx-auto w-full max-w-xl table-fixed border-separate border-spacing-1.5"><thead><tr><td className="w-[4.75rem] sm:w-28" /><th scope="col" className="pb-1 text-center text-base font-medium">Model says<br />{yes}</th><th scope="col" className="pb-1 text-center text-base font-medium">Model says<br />{no}</th></tr></thead><tbody><tr><th scope="row" className="pr-1 text-left text-base font-medium">Really {yes}</th>{cell(tp, "True positive", says[0], true)}{cell(fn, "False negative", says[1], false)}</tr><tr><th scope="row" className="pr-1 text-left text-base font-medium">Really {no}</th>{cell(fp, "False positive", says[2], false)}{cell(tn, "True negative", says[3], true)}</tr></tbody></table>; };

/** The same rows, cut in a different way each round. `walk` only ever tests on what comes later. */
const Folds = ({ k, scores, walk }: { k: number; scores?: string[]; walk?: boolean }) => <ol className="mx-auto max-w-xl space-y-2">{Array.from({ length: k }, (_, i) => <li key={i} className="flex items-center gap-2 sm:gap-3"><span className="w-16 shrink-0 text-base text-muted">Round {i + 1}</span><span className="flex min-w-0 flex-1 gap-1">{Array.from({ length: walk ? k + 1 : k }, (_, j) => { const test = walk ? j === i + 1 : j === i, unused = walk && j > i + 1; return <span key={j} className={cx("flex h-9 min-w-0 flex-1 items-center justify-center rounded-lg text-sm font-medium", test ? "bg-gold-mark text-[#1e1b4b]" : unused ? "border border-dashed border-line-strong" : "bg-brand-soft text-brand-strong")}>{test ? "test" : unused ? "" : "learn"}</span>; })}</span>{scores && <span className="num w-11 shrink-0 text-right font-semibold">{scores[i]}</span>}</li>)}</ol>;

/** A small window that slides over a picture. Every number on the right is really worked out. */
function Slide({ image, kernel, at }: { image: number[][]; kernel: number[][]; at: [number, number] }) {
  const k = kernel.length, n = image.length - k + 1, m = image[0]!.length - k + 1, out = Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => kernel.reduce((s, r, a) => s + r.reduce((t, v, b) => t + v * image[i + a]![j + b]!, 0), 0))), most = Math.max(...out.flat().map(Math.abs), 1), c = 22;
  const grid = (g: number[][], x: number, y: number, paint: (v: number, i: number, j: number) => [string, number, string]) => g.flatMap((r, i) => r.map((v, j) => { const [look, o, word] = paint(v, i, j); return <g key={`${x}${i}${j}`}><rect x={x + j * c} y={y + i * c} width={c - 1.5} height={c - 1.5} rx={3} className="fill-sunken" /><rect x={x + j * c} y={y + i * c} width={c - 1.5} height={c - 1.5} rx={3} className={look} opacity={o} /><Txt x={x + j * c + c / 2 - 0.7} y={y + i * c + 14.5} middle size={11} className={word}>{short(v)}</Txt></g>; }));
  const h = image.length * c + 48, w1 = image[0]!.length * c, x2 = w1 + 22, x3 = x2 + k * c + 24, yk = 26 + ((image.length - k) * c) / 2, yo = 26 + ((image.length - n) * c) / 2;
  return <Svg h={h} label={`A ${k} by ${k} window slides over a ${image.length} by ${image[0]!.length} picture. At row ${at[0] + 1}, column ${at[1] + 1} the answer is ${out[at[0]]![at[1]]}.`}>
    <Txt x={w1 / 2 + 4} y={14} middle bold>picture</Txt>{grid(image, 4, 26, (v) => ["fill-brand", v ? 0.75 : 0, v ? "fill-on-brand" : "fill-muted"])}
    <rect x={4 + at[1] * c - 2} y={26 + at[0] * c - 2} width={k * c + 2.5} height={k * c + 2.5} rx={5} fill="none" className="stroke-gold-mark" strokeWidth={3} />
    <Txt x={x2 + (k * c) / 2} y={yk - 8} middle bold>window</Txt>{grid(kernel, x2, yk, () => ["fill-gold-mark", 0.28, "fill-ink"])}
    <Txt x={x3 - 12.5} y={26 + (image.length * c) / 2 + 5} middle bold size={15} className="fill-brand">=</Txt>
    <Txt x={x3 + (m * c) / 2} y={yo - 8} middle bold>result</Txt>{grid(out, x3, yo, (v) => ["fill-brand", (Math.abs(v) / most) * 0.8, Math.abs(v) / most > 0.6 ? "fill-on-brand" : "fill-ink"])}
    <rect x={x3 + at[1] * c - 2} y={yo + at[0] * c - 2} width={c + 2.5} height={c + 2.5} rx={5} fill="none" className="stroke-gold-mark" strokeWidth={3} />
    <Txt x={180} y={h - 6} middle size={11.5} className="fill-muted">Multiply what lies on top of each other, then add it all up.</Txt>
  </Svg>;
}

/** A picture the way the computer has it. 0 is dark and `top` is the brightest. */
const Pixels = ({ rows, top, name }: { rows: number[][]; top: number; name: string }) => { const c = 340 / (rows[0]!.length * 2 + 1), s = rows.length * c; return <Svg h={s + 26} label={`The same small picture twice: as shades, and as ${rows.length} by ${rows[0]!.length} numbers.`}>{rows.flatMap((r, i) => r.map((v, j) => <g key={`${i}${j}`}><rect x={10 + j * c} y={4 + i * c} width={c + 0.3} height={c + 0.3} className="fill-brand-soft" /><rect x={10 + j * c} y={4 + i * c} width={c + 0.3} height={c + 0.3} className="fill-brand" opacity={v / top} /><rect x={10 + (j + r.length + 1) * c} y={4 + i * c} width={c - 1} height={c - 1} rx={2} className="fill-sunken" /><Txt x={10 + (j + r.length + 1.5) * c} y={4 + i * c + c / 2 + 4} middle size={11} bold={v > 0} className={v ? "fill-ink" : "fill-muted"}>{v}</Txt></g>))}<Txt x={10 + s / 2} y={s + 21} middle size={12} className="fill-muted">{name}</Txt><Txt x={350 - s / 2} y={s + 21} middle size={12} className="fill-muted">what the computer has</Txt></Svg>; };

/** The same small machine, used once for each word, handing its memory to the next. */
const Unroll = ({ words, memory, out }: { words: string[]; memory: string[]; out: string }) => { const n = words.length, w = 356 / n; return <Svg h={172} label={`${words.join(", ")} go in one after another. The memory is handed from step to step and ends in: ${out}.`}><Head />{words.map((t, i) => { const x = 2 + i * w + w / 2; return <g key={i}><rect x={x - w / 2 + 5} y={58} width={w - 22} height={46} rx={12} className={i === n - 1 ? "fill-brand" : "fill-brand-soft stroke-brand"} strokeWidth={1.2} /><Txt x={x - 6} y={78} middle size={11} className={i === n - 1 ? "fill-on-brand" : "fill-muted"}>memory</Txt><Txt x={x - 6} y={94} middle bold size={11.5} className={i === n - 1 ? "fill-on-brand" : "fill-ink"}>{memory[i]}</Txt><Go d={`M${x - 6} 128V109`} /><rect x={x - w / 2 + 5} y={131} width={w - 22} height={28} rx={8} className="fill-gold-soft" /><Txt x={x - 6} y={149.5} middle bold size={12}>{t}</Txt>{i < n - 1 && <Go d={`M${x + w / 2 - 16} 81H${x + w / 2 + 1}`} />}</g>; })}<Go d={`M${358 - w / 2 - 6} 58V36`} /><Txt x={Math.min(356 - out.length * 3.4, 358 - w / 2 - 6)} y={24} middle bold size={13} className="fill-brand-strong">{out}</Txt></Svg>; };

/** Many small trees, and what each one votes for. */
const Votes = ({ items, yes, no }: Items<boolean[]> & { yes: string; no: string }) => { const up = items.filter(Boolean).length; return <div className="mx-auto max-w-xl"><ul className="flex flex-wrap justify-center gap-x-4 gap-y-4">{items.map((v, i) => <li key={i} className="w-16 text-center"><svg viewBox="0 0 60 48" aria-hidden className="mx-auto w-14"><path d="M30 8 14 26M30 8 46 26M14 26 7 42M14 26 21 42M46 26 39 42M46 26 53 42" className="stroke-line-strong" strokeWidth={2} />{([[30, 8], [14, 26], [46, 26]] as const).map(([x, y]) => <circle key={x} cx={x} cy={y} r={5.5} className="fill-brand" />)}{[7, 21, 39, 53].map((x, k) => <rect key={x} x={x - 4.5} y={38} width={9} height={9} rx={2.5} className={(k + i) % 4 === 0 ? (v ? "fill-brand-mid" : "fill-gold-mark") : "fill-line"} />)}</svg><span className={cx("mt-1 block rounded-full text-sm font-semibold", v ? "bg-brand-soft text-brand-strong" : "bg-gold-soft text-gold")}>{v ? yes : no}</span></li>)}</ul><p className="mx-auto mt-5 w-fit rounded-2xl bg-brand px-5 py-2.5 text-center font-semibold text-on-brand">{up} to {items.length - up}: the forest says {up * 2 > items.length ? yes : no}</p></div>; };

/** Things joined two by two until all are one. A line across it decides how many groups there are. */
function Joins({ leaves, merges, cut }: { leaves: string[]; merges: [a: number, b: number, height: number][]; cut: number }) {
  const n = leaves.length, Y = (v: number) => 176 - v * 1.6, spot: [number, number][] = leaves.map((_, i) => [22 + (i * 316) / (n - 1), 0]), paths = merges.map(([a, b, h]) => { const [x1, y1] = spot[a]!, [x2, y2] = spot[b]!; spot.push([(x1 + x2) / 2, h]); return `M${x1} ${Y(y1)}V${Y(h)}H${x2}V${Y(y2)}`; }), groups = n - merges.filter((m) => m[2] < cut).length;
  return <Svg h={206} label={`${leaves.join(", ")} joined step by step. Cut at the dashed line there are ${groups} groups.`}>{paths.map((d, i) => <path key={i} d={d} fill="none" className={merges[i]![2] < cut ? "stroke-brand" : "stroke-line-strong"} strokeWidth={2.2} strokeLinejoin="round" />)}<path d={`M4 ${Y(cut)}H356`} className="stroke-gold-mark" strokeWidth={2} strokeDasharray="6 5" /><Txt x={356 - 60} y={Y(cut) - 7} middle bold size={12} className="fill-gold">{`cut: ${groups} groups`}</Txt>{leaves.map((t, i) => <Txt key={t} x={spot[i]![0]} y={196} middle size={12}>{t}</Txt>)}</Svg>;
}

/** Keeping only the strongest number of every 2 by 2 square. */
const Pool = ({ rows }: { rows: number[][] }) => { const n = rows.length, c = 34, h = n * c + 12, small = Array.from({ length: n / 2 }, (_, i) => Array.from({ length: n / 2 }, (_, j) => Math.max(rows[i * 2]![j * 2]!, rows[i * 2]![j * 2 + 1]!, rows[i * 2 + 1]![j * 2]!, rows[i * 2 + 1]![j * 2 + 1]!))), look = (i: number, j: number) => ["fill-brand-soft", "fill-gold-soft", "fill-[#dcf5ea] dark:fill-[#0a2c20]", "fill-danger-soft"][(i % 2) * 2 + (j % 2)]!, x2 = 24 + n * c + 56; return <Svg h={h} label={`A ${n} by ${n} grid becomes ${n / 2} by ${n / 2}: only the largest number of every small square is kept.`}><Head />{rows.flatMap((r, i) => r.map((v, j) => { const top = v === small[i >> 1]![j >> 1]; return <g key={`${i}${j}`}><rect x={24 + j * c} y={6 + i * c} width={c - 2} height={c - 2} rx={6} className={look(i >> 1, j >> 1)} /><Txt x={23 + j * c + c / 2} y={6 + i * c + 20.5} middle size={14} bold={top} className={top ? "fill-ink" : "fill-muted"}>{v}</Txt></g>; }))}<Go d={`M${34 + n * c} ${h / 2}H${14 + n * c + 34}`} />{small.flatMap((r, i) => r.map((v, j) => <g key={`s${i}${j}`}><rect x={x2 + j * 48} y={h / 2 - (n / 2) * 24 + i * 48} width={45} height={45} rx={9} className={look(i, j)} /><Txt x={x2 + j * 48 + 22.5} y={h / 2 - (n / 2) * 24 + i * 48 + 28.5} middle bold size={17}>{v}</Txt></g>))}</Svg>; };

export const ML_ART = { plot: Plot, hill: Hill, neuron: Neuron, layers: Layers, questions: Questions, confusion: Confusion, folds: Folds, slide: Slide, pixels: Pixels, unroll: Unroll, votes: Votes, joins: Joins, pool: Pool } as unknown as Record<string, (p: object) => ReactNode>;
