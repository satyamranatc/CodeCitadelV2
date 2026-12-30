import type { ReactNode } from "react";
import { Down, Head, type Items, Svg, TONE, Txt } from "./art-kit";
import { cx } from "./ui";

/** The drawings made for the Generative AI notes. They only need the data in the notes, so nothing here runs in the browser. */
const BOX = { plain: "fill-sunken stroke-line-strong", brand: "fill-brand-soft stroke-brand", gold: "fill-gold-soft stroke-gold-mark", full: "fill-brand stroke-brand" };
type Tone = keyof typeof BOX;
const Box = ({ x, y, w, h = 40, t, s, tone = "plain", size = 12 }: { x: number; y: number; w: number; h?: number; t: string; s?: string; tone?: Tone; size?: number }) => <g><rect x={x} y={y} width={w} height={h} rx={10} className={BOX[tone]} strokeWidth={1.2} /><Txt x={x + w / 2} y={y + h / 2 + (s ? -2 : size * 0.36)} middle bold size={size} className={tone === "full" ? "fill-on-brand" : "fill-ink"}>{t}</Txt>{s && <Txt x={x + w / 2} y={y + h / 2 + 13} middle size={11} className={tone === "full" ? "fill-on-brand" : "fill-muted"}>{s}</Txt>}</g>;
const Go = ({ d, dash, back }: { d: string; dash?: boolean; back?: boolean }) => <path d={d} fill="none" className={back ? "stroke-gold-mark" : "stroke-brand"} strokeWidth={1.7} strokeDasharray={dash ? "5 4" : undefined} markerEnd="url(#to)" />;
/** Repeats exactly, so the page is the same on every build. */
const grain = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** A sentence cut into pieces, with the number each piece stands for. A dot marks a space that belongs to the piece. */
const Tokens = ({ lines, unit = "token" }: { unit?: string; lines: { name?: string; items: [string, number][] }[] }) => <div className="mx-auto max-w-2xl space-y-6">{lines.map((l, k) => <div key={k}>{l.name && <p className="mb-2 flex justify-between gap-4 text-base"><span className="font-semibold">{l.name}</span><span className="num text-muted">{l.items.length} {l.items.length === 1 ? unit : `${unit}s`}</span></p>}<ul className="flex flex-wrap gap-1.5">{l.items.map(([t, id], i) => <li key={i} className={cx("rounded-xl px-3 py-2 text-center", TONE[i % 3])}><span className="block font-mono text-lg font-medium whitespace-pre">{t.replace(/^ /, "·")}</span><span className="num block text-sm text-muted">{id}</span></li>)}</ul></div>)}</div>;

/** What might come next, and how likely each is. More than one set shows the same choice under different settings. */
const Chances = ({ start, sets }: { start: string; sets: { name?: string; items: [string, number, string?][] }[] }) => <div className="mx-auto max-w-3xl"><p className="mb-5 text-center font-mono text-lg">{start} <span aria-hidden className="inline-block h-5 w-12 translate-y-1 rounded-md border-2 border-dashed border-brand" /></p><div className={cx("grid gap-x-8 gap-y-7", sets.length > 1 && "sm:grid-cols-3")}>{sets.map((s, k) => <div key={k} className={cx(sets.length === 1 && "mx-auto w-full max-w-lg")}>{s.name && <p className="mb-2 font-semibold">{s.name}</p>}<ul className="space-y-2">{s.items.map(([t, n, off]) => <li key={t} className={cx("grid grid-cols-[6.5rem_1fr_2.75rem] items-center gap-2 text-base", sets.length > 1 && "sm:grid-cols-[5.25rem_1fr_2.5rem]", off && "opacity-45")}><span className={cx("truncate font-mono text-[0.9375rem]", off && "line-through")}>{t}</span><span className="h-5 rounded-md bg-sunken"><span className="block h-full min-w-[2px] rounded-md bg-brand" style={{ width: `${n}%` }} /></span><span className="num text-right text-muted">{n}%</span></li>)}</ul></div>)}</div></div>;

/** Words as places. Close together means close in meaning. */
function MeaningMap({ points, ask, near = [], h = 250 }: { points: [string, number, number, number][]; ask?: [string, number, number]; near?: number[]; h?: number }) {
  const DOT = ["fill-brand", "fill-gold-mark", "fill-[#0f9f6e]", "fill-danger"];
  return <Svg h={h} label={`A map of meanings. ${points.map((p) => p[0]).join(", ")}${ask ? `. The question “${ask[0]}” lands near ${near.map((i) => points[i]![0]).join(" and ")}` : ""}.`}>
    {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${8 + i * 49} 8V${h - 8}`} className="stroke-line" strokeWidth={1} />)}{Array.from({ length: Math.floor((h - 16) / 46) + 1 }, (_, i) => <path key={i} d={`M8 ${8 + i * 46}H352`} className="stroke-line" strokeWidth={1} />)}
    {ask && near.map((i) => <path key={i} d={`M${ask[1]} ${ask[2]}L${points[i]![1]} ${points[i]![2]}`} className="stroke-brand" strokeWidth={1.6} strokeDasharray="4 4" />)}
    {points.map(([t, x, y, g]) => <g key={t}><circle cx={x} cy={y} r={6} className={DOT[g]} /><Txt x={x} y={y + 21} middle size={12.5} bold={ask ? near.includes(points.findIndex((p) => p[0] === t)) : undefined}>{t}</Txt></g>)}
    {ask && <g><circle cx={ask[1]} cy={ask[2]} r={9} className="fill-surface stroke-brand" strokeWidth={3} /><rect x={ask[1] - ask[0].length * 3.3 - 9} y={ask[2] - 37} width={ask[0].length * 6.6 + 18} height={23} rx={11.5} className="fill-brand" /><Txt x={ask[1]} y={ask[2] - 21} middle size={12} bold className="fill-on-brand">{ask[0]}</Txt></g>}
  </Svg>;
}

/** One word looking back at the others. The thicker the line, the more it listens. */
function Arcs({ words, from, links }: { words: string[]; from: number; links: [number, number][] }) {
  const raw = words.map((w) => w.length * 7.4 + 15), gap = 5, k = Math.min(1.15, (352 - gap * (words.length - 1)) / raw.reduce((a, b) => a + b, 0)), wide = raw.map((w) => w * k), left = wide.map((_, i) => wide.slice(0, i).reduce((a, b) => a + b + gap, (360 - wide.reduce((a, b) => a + b, 0) - gap * (words.length - 1)) / 2)), mid = (i: number) => left[i]! + wide[i]! / 2, most = Math.max(...links.map((l) => l[1]));
  return <Svg h={158} label={`The word “${words[from]}” listens to ${links.map(([i, n]) => `${words[i]} ${n}%`).join(", ")}.`}><Head />
    {links.map(([i, n]) => { const a = mid(from), b = mid(i), up = 100 - Math.min(88, 24 + Math.abs(a - b) * 0.42); return <g key={i}><path d={`M${a} 102C${a} ${up} ${b} ${up} ${b} 98`} fill="none" className={n === most ? "stroke-brand" : "stroke-brand-mid"} strokeOpacity={n === most ? 1 : 0.6} strokeWidth={1 + n / 16} strokeLinecap="round" /></g>; })}
    {words.map((w, i) => { const l = links.find((x) => x[0] === i); return <g key={i}><rect x={left[i]} y={104} width={wide[i]} height={28} rx={8} className={i === from ? "fill-brand" : l && l[1] === most ? "fill-brand-soft stroke-brand" : "fill-sunken"} /><Txt x={mid(i)} y={122} middle size={12 * Math.min(1, k)} bold={i === from} className={i === from ? "fill-on-brand" : "fill-ink"}>{w}</Txt>{l && <Txt x={mid(i)} y={149} middle size={11.5} bold={l[1] === most} className={l[1] === most ? "fill-brand-strong" : "fill-muted"}>{`${l[1]}%`}</Txt>}</g>; })}
  </Svg>;
}

/** A table of numbers as colour. Empty cells are places nobody may look. */
const Heat = ({ cols, rows, cells, top = 1, side, digits = 2 }: { cols: string[]; rows: string[]; cells: (number | null)[][]; top?: number; side?: string; digits?: number }) => <div className="overflow-x-auto"><table className="mx-auto border-separate border-spacing-1 text-base"><thead><tr><th className="pr-2 text-left text-sm font-medium text-muted">{side}</th>{cols.map((c, i) => <th key={i} scope="col" className="px-1 pb-1 text-center text-sm font-medium sm:text-base">{c}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}><th scope="row" className="pr-2 text-right font-medium whitespace-nowrap">{r}</th>{cells[i]!.map((n, j) => { const v = n === null ? 0 : Math.min(1, Math.abs(n) / top); return <td key={j} className={cx("num h-11 min-w-11 rounded-lg px-1 text-center text-sm sm:h-12 sm:min-w-16 sm:text-base", n === null ? "bg-[repeating-linear-gradient(45deg,var(--line)_0_2px,transparent_2px_7px)] text-transparent" : v > 0.68 ? "text-on-brand" : "text-ink")} style={n === null ? undefined : { backgroundColor: `color-mix(in oklab, var(--${n < 0 ? "gold-mark" : "brand"}) ${Math.round(8 + v * 92)}%, var(--surface))` }}>{n === null ? "no" : digits ? n.toFixed(digits) : n}</td>; })}</tr>)}</tbody></table></div>;

/** One floor of the building that a model repeats many times, with the corridor that goes around each room. */
function Tower({ times }: { times: string }) {
  return <Svg h={366} label={`From the bottom: token numbers become meaning lists, go through attention and then a small network, each with a path around it that adds the old value back. That block repeats ${times}. Then scores for every token come out at the top.`} className="max-w-[27rem]"><Head />
    <Box x={90} y={318} w={180} t="Tokens as meaning lists" tone="gold" /><Go d="M180 318V296" />
    <rect x={40} y={78} width={280} height={216} rx={18} className="fill-none stroke-brand" strokeWidth={1.4} strokeDasharray="6 5" /><Txt x={54} y={99} bold size={12.5} className="fill-brand-strong">One block,</Txt><Txt x={54} y={115} bold size={12.5} className="fill-brand-strong">{times}</Txt>
    <Box x={100} y={236} w={160} t="Attention" s="words share news" tone="brand" /><Go d="M180 236V214" /><Box x={130} y={186} w={100} h={26} t="add + tidy" size={11.5} />
    <Go d="M180 186V168" /><Box x={100} y={126} w={160} t="Small network" s="each word thinks" tone="brand" />
    <path d="M180 290H72V199H126" fill="none" className="stroke-gold-mark" strokeWidth={1.8} strokeDasharray="5 4" /><path d="m121 195 5 4-5 4" fill="none" className="stroke-gold-mark" strokeWidth={1.8} />
    <path d="M180 177H292V112H186" fill="none" className="stroke-gold-mark" strokeWidth={1.8} strokeDasharray="5 4" /><path d="m191 108-5 4 5 4" fill="none" className="stroke-gold-mark" strokeWidth={1.8} />
    <Txt x={50} y={246} size={11} className="fill-gold">skip</Txt><Txt x={297} y={146} size={11} className="fill-gold">skip</Txt>
    <Go d="M180 126V58" /><Box x={70} y={14} w={220} t="A score for every token there is" tone="full" />
  </Svg>;
}

// A small castle, 12 by 12. 0 is sky, 1 wall, 2 window or door, 3 flag.
const PICTURE = ["000003300000", "000003330000", "000003000000", "110111101100", "110111101100", "111111111100", "111111111100", "112111121100", "112111121100", "111112211100", "111122221100", "111122221100"].map((r) => `0${r.slice(0, 11)}`);
const PAINT = ["#e0e7ff", "#4f46e5", "#1e1b4b", "#f59e0b"], mix = (a: string, g: number, n: number) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - n) + g * 255 * n)).join(" ")})`;
const Photo = ({ x, y, size, noise = 0, gap = 0 }: { x: number; y: number; size: number; noise?: number; gap?: number }) => { const c = size / 12; return <g shapeRendering="crispEdges">{PICTURE.flatMap((r, j) => [...r].map((v, i) => <rect key={`${i}-${j}`} x={x + i * c + Math.floor(i / 4) * gap} y={y + j * c + Math.floor(j / 4) * gap} width={c + 0.3} height={c + 0.3} fill={mix(PAINT[Number(v)]!, grain(i * 13 + j * 71 + 5), noise)} />))}</g>; };
/** Noise on the left, a picture on the right. `back` draws the training direction under it. */
const Noise = ({ back }: { back?: boolean }) => <Svg h={back ? 150 : 122} label="Five small pictures. The first is pure static, and each next one is clearer, until a small castle with a flag can be seen."><Head />
  {[1, 0.8, 0.55, 0.28, 0].map((n, i) => <g key={n}><Photo x={4 + i * 73} y={24} size={60} noise={n} />{i < 4 && <Go d={`M${66 + i * 73} 54H${74 + i * 73}`} />}<Txt x={34 + i * 73} y={102} middle size={11} className="fill-muted">{["static", "step 10", "step 20", "step 30", "picture"][i]}</Txt></g>)}
  <Txt x={4} y={14} size={12} bold className="fill-brand-strong">Making a picture: remove a little noise each time</Txt>
  {back && <><Go d="M352 120H12" back dash /><Txt x={180} y={142} middle size={12} bold className="fill-gold">Training: add noise to real photos, and learn to undo it</Txt></>}
</Svg>;
/** A picture cut into squares that are read like words. */
const Patches = () => <Svg h={196} label="A picture of a castle is cut into nine squares. The squares are put in a row and read like nine words."><Head />
  <Photo x={10} y={10} size={108} /><Go d="M126 64H150" /><Photo x={160} y={4} size={108} gap={6} /><Txt x={286} y={60} size={12} className="fill-muted">9 squares,</Txt><Txt x={286} y={76} size={12} className="fill-muted">9 “words”</Txt>
  <Go d="M214 128V142" />{Array.from({ length: 9 }, (_, k) => { const px = k % 3, py = Math.floor(k / 3), s = 32 / 4; return <g key={k}><g shapeRendering="crispEdges">{Array.from({ length: 16 }, (_, m) => <rect key={m} x={12 + k * 38 + (m % 4) * s} y={148 + Math.floor(m / 4) * s} width={s + 0.3} height={s + 0.3} fill={PAINT[Number(PICTURE[py * 4 + Math.floor(m / 4)]![px * 4 + (m % 4)])]} />)}</g><Txt x={28 + k * 38} y={193} middle size={11} className="fill-muted">{k + 1}</Txt></g>; })}
</Svg>;

/** Lines on a chart. Points are 0 to 100 both ways, with 0,0 at the bottom left. */
function Curve({ x, y, lines, marks = [] }: { x: string; y: string; lines: { name: string; points: [number, number][]; tone?: "gold" | "danger" }[]; marks?: [number, string][] }) {
  const X = (n: number) => 34 + n * 3.1, Y = (n: number) => 168 - n * 1.48, COLOR = { gold: ["stroke-gold-mark", "bg-gold-mark"], danger: ["stroke-danger", "bg-danger"], brand: ["stroke-brand", "bg-brand"] };
  // Smooth, and it never bends where the numbers don't.
  const slope = (p: [number, number][], i: number) => (p[i + 1]![1] - p[i]![1]) / (p[i + 1]![0] - p[i]![0]);
  const lean = (p: [number, number][], i: number) => { if (!i) return slope(p, 0); if (i === p.length - 1) return slope(p, i - 1); const a = slope(p, i - 1), b = slope(p, i); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const path = (p: [number, number][]) => p.reduce((d, [a, b], i) => { if (!i) return `M${X(a)} ${Y(b)}`; const [c, e] = p[i - 1]!, t = (a - c) / 3; return `${d}C${X(c + t)} ${Y(e + lean(p, i - 1) * t)} ${X(a - t)} ${Y(b - lean(p, i) * t)} ${X(a)} ${Y(b)}`; }, "");
  return <div><Svg h={200} label={`A chart of ${y} against ${x}, with ${lines.map((l) => l.name).join(" and ")}.`}>
    <path d="M34 14V168H348" fill="none" className="stroke-line-strong" strokeWidth={1.3} />{marks.map(([n, t]) => <g key={t}><path d={`M${X(n)} 24V168`} className="stroke-line-strong" strokeWidth={1.2} strokeDasharray="3 4" /><Txt x={X(n)} y={17} middle size={11.5} bold className="fill-gold">{t}</Txt></g>)}
    {lines.map((l) => <path key={l.name} d={path(l.points)} fill="none" className={COLOR[l.tone ?? "brand"][0]} strokeWidth={2.8} strokeLinecap="round" />)}
    <Txt x={191} y={190} middle size={12} className="fill-muted">{x}</Txt><text x={-91} y={22} transform="rotate(-90)" textAnchor="middle" fontSize={12} className="fill-muted">{y}</text>
  </Svg>{lines.length > 1 && <ul className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-1 text-base">{lines.map((l) => <li key={l.name} className="flex items-center gap-2"><span aria-hidden className={cx("h-1 w-6 rounded-full", COLOR[l.tone ?? "brand"][1])} />{l.name}</li>)}</ul>}</div>;
}

/** One full bar and what fills it. */
const Budget = ({ name, parts }: { name: string; parts: [string, number, string][] }) => { const SHADE = ["bg-brand text-on-brand", "bg-brand-mid", "bg-brand-pale", "bg-gold-mark", "bg-line"]; return <div className="mx-auto max-w-2xl"><p className="mb-2 font-semibold">{name}</p><div aria-hidden className="flex h-14 gap-1 overflow-hidden rounded-2xl">{parts.map(([t, n], i) => <span key={t} className={SHADE[i % 5]} style={{ width: `${n}%` }} />)}</div><ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-2 text-base sm:grid-cols-2">{parts.map(([t, , about], i) => <li key={t} className="flex gap-3"><span aria-hidden className={cx("mt-1 size-4 shrink-0 rounded", SHADE[i % 5])} /><span><strong className="font-semibold">{t}</strong> <span className="text-muted">{about}</span></span></li>)}</ul></div>; };

/** Who says what to whom, from top to bottom. */
function Talk({ who, says }: { who: string[]; says: [number, number, string][] }) {
  const n = who.length, w = Math.min(104, 352 / n - 6), at = (i: number) => (n === 1 ? 180 : 4 + w / 2 + (i * (352 - w)) / (n - 1)), row = 42, h = 54 + says.length * row;
  return <Svg h={h} label={says.map(([a, b, t]) => (a === b ? `${who[a]}: ${t}` : `${who[a]} to ${who[b]}: ${t}`)).join(". ")}><Head />
    {who.map((t, i) => <g key={t}><path d={`M${at(i)} 36V${h - 6}`} className="stroke-line-strong" strokeWidth={1.2} strokeDasharray="3 5" /><rect x={at(i) - w / 2} y={4} width={w} height={32} rx={10} className={i === n - 1 ? "fill-brand" : "fill-brand-soft"} /><Txt x={at(i)} y={24.5} middle bold size={12.5} className={i === n - 1 ? "fill-on-brand" : "fill-ink"}>{t}</Txt></g>)}
    {says.map(([a, b, t], i) => { const y = 70 + i * row, A = at(a), B = at(b), tw = t.length * 5.75 + 12, mid = Math.max(tw / 2 + 2, Math.min(358 - tw / 2, a === b ? A : (A + B) / 2));
      return <g key={i}>{a === b ? <rect x={mid - tw / 2} y={y - 14} width={tw} height={24} rx={8} className="fill-gold-soft" /> : <><Go d={`M${A + (B > A ? 3 : -3)} ${y + 6}H${B + (B > A ? -3 : 3)}`} dash={b < a} /><rect x={mid - tw / 2} y={y - 16} width={tw} height={17} className="fill-surface" /></>}<Txt x={mid} y={a === b ? y + 2 : y - 3} middle size={11.5}>{t}</Txt></g>; })}
  </Svg>;
}

/** One long text and the overlapping pieces cut from it. */
const Chunks = () => <Svg h={186} label="A long page is cut into four pieces. Each piece repeats the last few lines of the one before it."><Txt x={10} y={16} bold size={12.5}>One long page</Txt>
  <rect x={10} y={24} width={340} height={40} rx={8} className="fill-sunken" />{Array.from({ length: 3 }, (_, i) => <path key={i} d={`M20 ${34 + i * 10}H${[338, 322, 334][i]}`} className="stroke-line-strong" strokeWidth={2.5} strokeLinecap="round" strokeDasharray="22 5 34 5 14 5" />)}
  {[0, 1, 2, 3].map((i) => <g key={i}><rect x={10 + i * 80} y={78 + i * 24} width={100} height={20} rx={6} className={i % 2 ? "fill-brand-soft stroke-brand" : "fill-brand"} strokeWidth={1} /><Txt x={60 + i * 80} y={92 + i * 24} middle size={11.5} bold className={i % 2 ? "fill-brand-strong" : "fill-on-brand"}>{`piece ${i + 1}`}</Txt>{i > 0 && <rect x={10 + i * 80} y={66} width={20} height={12 + i * 24} className="fill-gold-mark" fillOpacity={0.35} />}</g>)}
  <Txt x={10} y={150} size={12} className="fill-gold">Gold: the part two</Txt><Txt x={10} y={166} size={12} className="fill-gold">pieces share</Txt>
</Svg>;

/** Searching from far away to close by, like an aeroplane, a train and then a walk. */
function Floors() {
  const pts: [number, number][][] = [[[60, 34], [180, 26], [300, 40]], [[60, 116], [120, 104], [180, 108], [240, 122], [300, 122]], [[36, 206], [60, 198], [92, 214], [120, 186], [150, 206], [180, 190], [212, 212], [240, 204], [262, 188], [300, 204], [326, 190]]];
  const way: [number, number][][] = [[[60, 34], [180, 26]], [[180, 108], [240, 122]], [[240, 204], [262, 188]]];
  return <Svg h={250} label="Three floors of dots. The search starts on the top floor with few dots, jumps to the closest one, drops to the next floor, and ends at the nearest dot on the ground floor, where all dots are."><Head />
    {[8, 88, 168].map((y, i) => <g key={y}><rect x={8} y={y} width={344} height={62} rx={14} className={i === 2 ? "fill-brand-soft" : "fill-sunken"} /></g>)}
    {pts.map((f, k) => f.map(([x, y], i) => <g key={`${k}-${i}`}>{i > 0 && <path d={`M${f[i - 1]![0]} ${f[i - 1]![1]}L${x} ${y}`} className="stroke-line-strong" strokeWidth={1} />}<circle cx={x} cy={y} r={4.5} className="fill-surface stroke-line-strong" strokeWidth={1.4} /></g>))}
    {way.map(([a, b], k) => <g key={k}><Go d={`M${a![0]} ${a![1]}L${b![0] - 6} ${b![1]}`} /><circle cx={b![0]} cy={b![1]} r={5.5} className={k === 2 ? "fill-gold-mark" : "fill-brand"} /></g>)}<circle cx={60} cy={34} r={5.5} className="fill-brand" /><Go d="M180 32V101" dash /><Go d="M240 128V197" dash />
    <Txt x={10} y={244} size={11.5} className="fill-muted">Top: a few far jumps. Ground: every dot, short steps.</Txt>
  </Svg>;
}

/** The big frozen table, and the two thin ones that are trained. */
const Lora = () => <Svg h={186} label="A large grid of 4,096 by 4,096 numbers stays frozen. Two thin strips, 4,096 by 8 and 8 by 4,096, are trained and their product is added."><Head />
  <rect x={10} y={30} width={120} height={120} rx={6} className="fill-sunken stroke-line-strong" />{[1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${10 + i * 20} 30V150M10 ${30 + i * 20}H130`} className="stroke-line-strong" strokeWidth={0.7} />)}<Txt x={70} y={20} middle bold size={12.5}>Frozen</Txt><Txt x={70} y={170} middle size={11.5} className="fill-muted">1,67,77,216 numbers</Txt>
  <Txt x={152} y={96} middle bold size={22} className="fill-brand">+</Txt><rect x={180} y={30} width={16} height={120} rx={4} className="fill-brand" /><Txt x={212} y={95} middle bold size={16} className="fill-brand">×</Txt><rect x={228} y={82} width={120} height={16} rx={4} className="fill-gold-mark" /><Txt x={264} y={20} middle bold size={12.5} className="fill-brand-strong">Trained</Txt><Txt x={264} y={170} middle size={11.5} className="fill-muted">65,536 numbers, 0.4%</Txt>
</Svg>;

/** Cheap steps at the bottom, dear ones at the top. */
const Stairs = ({ items, up, over }: Items<[string, string][]> & { up: string; over: string }) => { const n = items.length, w = 352 / n; return <><Svg h={64 + n * 32} label={`Stairs from ${items[0]![0]} up to ${items.at(-1)![0]}.`}>{items.map(([t], i) => { const h = 36 + i * 32; return <g key={t}><rect x={4 + i * w} y={58 + n * 32 - h - 18} width={w - 4} height={h} rx={8} className={i === 0 ? "fill-brand" : ["fill-brand-mid", "fill-brand-pale", "fill-gold-soft stroke-gold-mark"][Math.min(2, i - 1)]} /><Txt x={2 + i * w + w / 2} y={58 + n * 32 - h + 4} middle bold size={12} className={i === 0 ? "fill-on-brand" : i === 1 ? "fill-[#1e1b4b]" : "fill-ink"}>{t}</Txt></g>; })}<Txt x={6} y={58 + n * 32} size={12} className="fill-brand-strong" bold>{up}</Txt><text x={354} y={58 + n * 32} textAnchor="end" fontSize={12} fontWeight={600} className="fill-gold">{over}</text></Svg><ol className="mx-auto mt-5 grid grid-cols-1 max-w-2xl gap-3 text-base sm:grid-cols-2">{items.map(([t, s], i) => <li key={t}><strong className="font-semibold">{i + 1}. {t}</strong> <span className="text-muted">{s}</span></li>)}</ol></>; };

/** Many go in, few come out. */
const Funnel = ({ items }: Items<[string, string][]>) => <ol className="mx-auto max-w-xl">{items.map(([n, t], i) => <li key={n}>{i > 0 && <Down />}<div className={cx("mx-auto rounded-2xl px-4 py-3 text-center", i === items.length - 1 ? "bg-brand text-on-brand" : i % 2 ? "bg-gold-soft" : "bg-brand-soft")} style={{ width: `${100 - (i * 46) / Math.max(1, items.length - 1)}%` }}><p className="text-xl font-semibold [font-stretch:114%]">{n}</p><p className={cx("text-base", i === items.length - 1 ? "opacity-85" : "text-muted")}>{t}</p></div></li>)}</ol>;

const Years = ({ items }: Items<[string, string, string][]>) => <ol className="mx-auto max-w-2xl">{items.map(([y, t, s], i) => <li key={y + t} className="relative grid grid-cols-[4.5rem_1fr] gap-6 pb-7 last:pb-0 sm:grid-cols-[6rem_1fr] sm:gap-8"><span className="num text-right text-lg font-semibold text-brand-strong">{y}</span><span aria-hidden className={cx("absolute top-2 left-[5.25rem] -ml-[0.3rem] size-3.5 rounded-full sm:left-[7rem]", i === items.length - 1 ? "bg-gold-mark" : "bg-brand")} />{i < items.length - 1 && <span aria-hidden className="absolute top-6 bottom-0 left-[5.25rem] ml-[0.08rem] w-0.5 bg-brand-pale sm:left-[7rem]" />}<span className="pl-2 sm:pl-3"><strong className="block text-lg font-semibold">{t}</strong><span className="text-base text-muted">{s}</span></span></li>)}</ol>;

/** Rings inside rings. The widest comes first. */
const Rings = ({ items }: Items<[string, string][]>) => { const n = items.length, LOOK = ["fill-sunken stroke-line-strong", "fill-brand-soft stroke-brand-pale", "fill-brand-pale stroke-brand-mid", "fill-brand-mid stroke-brand", "fill-brand stroke-brand"]; return <div className="mx-auto grid grid-cols-1 max-w-2xl items-center gap-6 sm:grid-cols-2"><Svg h={300} label={items.map((i) => i[0]).join(", and inside it ")} className="max-w-[22rem]">{items.map(([t], i) => { const r = 146 - i * (116 / (n - 1 || 1)), cy = 296 - r; return <g key={t}><ellipse cx={180} cy={cy} rx={r * 1.18} ry={r} className={i === n - 1 ? LOOK[4] : LOOK[i]} strokeWidth={1.2} /><Txt x={180} y={i === n - 1 ? cy + 4 : cy - r + 20} middle bold size={i === n - 1 ? 11 : 13} className={i === n - 1 ? "fill-on-brand" : i === 3 ? "fill-[#1e1b4b]" : "fill-ink"}>{t}</Txt></g>; })}</Svg><ol className="space-y-3 text-base">{items.map(([t, s]) => <li key={t}><strong className="block font-semibold">{t}</strong><span className="text-muted">{s}</span></li>)}</ol></div>; };

/** Three corners and what is checked on each side. */
const Triad = ({ corners, sides }: { corners: [string, string, string]; sides: [string, string, string] }) => <Svg h={272} label={`A triangle of ${corners.join(", ")}. Between them: ${sides.join(", ")}.`}>
  <path d="M180 36 62 206H298Z" fill="none" className="stroke-brand" strokeWidth={2} strokeLinejoin="round" />
  <Box x={115} y={10} w={130} t={corners[0]} tone="full" /><Box x={4} y={186} w={120} t={corners[1]} tone="brand" /><Box x={236} y={186} w={120} t={corners[2]} tone="brand" />
  {([[84, 116, sides[0]], [180, 244, sides[1]], [276, 116, sides[2]]] as const).map(([x, y, t]) => { const l = t.split("|"); return <g key={t}><rect x={x - 62} y={y - 15} width={124} height={l.length * 15 + 8} rx={10} className="fill-gold-soft" /><text x={x} y={y} textAnchor="middle" fontSize={12} fontWeight={600} className="fill-gold">{l.map((q, i) => <tspan key={q} x={x} dy={i ? 15 : 0}>{q}</tspan>)}</text></g>; })}
</Svg>;

/** A conversation as the list that is really sent. Each column is one request. */
const Turns = ({ sends }: { sends: { name: string; says: [string, string][] }[] }) => { const LOOK: Record<string, string> = { system: "bg-gold-soft", you: "bg-brand-soft", model: "bg-sunken", tool: "bg-[#dcf5ea] dark:bg-[#0a2c20]" }; return <div className={cx("mx-auto grid max-w-3xl gap-5", sends.length > 1 && "sm:grid-cols-3")}>{sends.map((s) => <div key={s.name}><p className="mb-2 font-semibold">{s.name}</p><ol className="space-y-1.5">{s.says.map(([who, t], i) => <li key={i} className={cx("rounded-xl px-3.5 py-2 text-base", LOOK[who] ?? "bg-sunken")}><span className="block text-sm text-muted">{who}</span>{t}</li>)}</ol></div>)}</div>; };

/** Everybody wired to everybody, against one plug in the middle. */
function Wires({ left, right, middle }: { left: string[]; right: string[]; middle?: string }) {
  const n = Math.max(left.length, right.length), h = n * 48 + 4, y = (l: number, i: number) => (h * (i + 0.5)) / l, c = h / 2;
  return <Svg h={h} label={middle ? `${left.join(", ")} on the left and ${right.join(", ")} on the right all meet in one ${middle}.` : `Every one of ${left.join(", ")} has its own wire to every one of ${right.join(", ")}: ${left.length * right.length} wires.`}>
    {middle ? <>{left.map((_, i) => <path key={i} d={`M104 ${y(left.length, i)}C130 ${y(left.length, i)} 120 ${c} 146 ${c}`} fill="none" className="stroke-brand" strokeWidth={2} />)}{right.map((_, i) => <path key={i} d={`M214 ${c}C240 ${c} 230 ${y(right.length, i)} 256 ${y(right.length, i)}`} fill="none" className="stroke-brand" strokeWidth={2} />)}<Box x={142} y={c - 24} w={76} h={48} t={middle} tone="full" size={14} /></> : left.flatMap((_, i) => right.map((_, j) => <path key={`${i}${j}`} d={`M104 ${y(left.length, i)}L256 ${y(right.length, j)}`} className="stroke-danger" strokeOpacity={0.55} strokeWidth={1.5} />))}
    {left.map((t, i) => <Box key={t} x={2} y={y(left.length, i) - 17} w={102} h={34} t={t} tone="brand" />)}{right.map((t, i) => <Box key={t} x={256} y={y(right.length, i) - 17} w={102} h={34} t={t} tone="gold" />)}
  </Svg>;
}

/** One in the middle and its helpers around it. */
function Hub({ middle, items }: Items<[string, string][]> & { middle: string }) {
  const n = items.length, h = 268, cy = 134;
  return <Svg h={h} label={`${middle} in the middle, with ${items.map((i) => `${i[0]} (${i[1]})`).join(", ")} around it.`}>
    {items.map(([t, s], i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n, x = 180 + Math.cos(a) * 122, y = cy + Math.sin(a) * 106; return <g key={t}><path d={`M180 ${cy}L${x} ${y}`} className="stroke-brand" strokeWidth={1.7} /><Box x={x - 55} y={y - 23} w={110} h={46} t={t} s={s} tone={i % 2 ? "gold" : "brand"} /></g>; })}
    <circle cx={180} cy={cy} r={40} className="fill-brand" /><Txt x={180} y={cy + 4.5} middle bold size={13} className="fill-on-brand">{middle}</Txt>
  </Svg>;
}

/** The same word in three dresses: what it looks for, what it offers, what it gives. */
const Keys = () => <div className="mx-auto max-w-2xl space-y-3">{([["Query", "What am I looking for?", "“it” asks: which thing am I?", "bg-brand text-on-brand", "opacity-85"], ["Key", "What do I have to offer?", "“trophy” says: I am a thing that can be big", "bg-brand-soft", "text-muted"], ["Value", "What do I hand over?", "If they match, “trophy” gives its meaning to “it”", "bg-gold-soft", "text-muted"]] as const).map(([t, q, e, look, soft]) => <div key={t} className={cx("grid grid-cols-1 gap-x-6 rounded-2xl px-5 py-4 sm:grid-cols-[7rem_1fr]", look)}><p className="text-xl font-semibold [font-stretch:114%]">{t}</p><p><span className="block font-medium">{q}</span><span className={cx("text-base", soft)}>{e}</span></p></div>)}</div>;

/** Sound cut into short pieces, and the words that come out. */
const Sound = () => <Svg h={140} label="A sound wave is cut into short pieces. The pieces are read together and the words “good morning” come out."><Head />
  {Array.from({ length: 56 }, (_, i) => { const loud = Math.max(0.06, Math.abs(Math.sin(i / 8.2)) * (0.45 + grain(i) * 0.55)) * 24; return <rect key={i} x={9 + i * 6.15} y={34 - loud} width={3.4} height={loud * 2} rx={1.7} className={Math.floor(i / 8) % 2 ? "fill-brand-mid" : "fill-brand"} />; })}
  <Go d="M180 64V80" />{["good", "mor", "ning"].map((t, i) => <Box key={t} x={70 + i * 76} y={86} w={68} h={34} t={t} tone={i ? "brand" : "gold"} />)}<Txt x={180} y={136} middle size={11.5} className="fill-muted">pieces of sound in, pieces of words out</Txt>
</Svg>;

/** The same numbers kept with less and less detail. */
const Rounding = () => <Svg h={172} label="The same wave is drawn three times: smooth with 16 bits, in fine steps with 8 bits, and in a few rough steps with 4 bits.">{([["16 bits", 0, "2 bytes each"], ["8 bits", 9, "1 byte each"], ["4 bits", 4, "half a byte each"]] as const).map(([t, n, s], k) => { const x0 = 8 + k * 118, f = (i: number) => Math.sin(i / 7.4) * 0.62 + Math.sin(i / 3.1) * 0.28, q = (v: number) => (n ? Math.round(v * n) / n : v); return <g key={t}><rect x={x0} y={8} width={108} height={108} rx={12} className="fill-sunken" /><path d={Array.from({ length: 49 }, (_, i) => `${i ? (n ? `H${x0 + 6 + i * 2}V` : `L${x0 + 6 + i * 2} `) : `M${x0 + 6} `}${(62 - q(f(i)) * 44).toFixed(1)}`).join("")} fill="none" className="stroke-brand" strokeWidth={2.2} strokeLinejoin="round" /><Txt x={x0 + 54} y={138} middle bold size={13}>{t}</Txt><Txt x={x0 + 54} y={156} middle size={11.5} className="fill-muted">{s}</Txt></g>; })}</Svg>;

export const GENAI_ART = { tokens: Tokens, chances: Chances, map: MeaningMap, arcs: Arcs, heat: Heat, tower: Tower, noise: Noise, patches: Patches, curve: Curve, budget: Budget, talk: Talk, chunks: Chunks, floors: Floors, lora: Lora, stairs: Stairs, funnel: Funnel, years: Years, rings: Rings, triad: Triad, turns: Turns, wires: Wires, hub: Hub, keys: Keys, sound: Sound, rounding: Rounding } as unknown as Record<string, (p: object) => ReactNode>;
