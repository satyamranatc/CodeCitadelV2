"use client";
import { useEffect, useState, type ReactNode } from "react";
import { colorLines, type Kind } from "@/lib/code-color";
import { FILTERS, fitCurve, gradient, inside, lesson, LOOKS, missBy, mse, PICTURE, round, run, SEEN, show, slide, softmax, SQUASH, UNSEEN, valley, WORDS, X, Y, type Move, type Runner, type SquashName } from "@/lib/path/maths";
import type { Stage } from "@/lib/path/types";
import { ArrowLeft, ArrowRight, Check, Play, RefreshCw } from "../icons";
import { CopyCode } from "../notes-progress";
import { cx } from "../ui";
import { Rich } from "./world";

/** The parts of the AI course that can be touched. The sums are in lib/path/maths.ts. */
type Of<V extends Stage["v"]> = Omit<Extract<Stage, { v: V }>, "v">;
const GREEN = "bg-[#dcf5ea] text-[#0e6b47] dark:bg-[#0a2c20] dark:text-[#6fdcae]";
const Slide = ({ name, value, text, min, max, step, set }: { name: string; value: number; text?: string; min: number; max: number; step: number; set: (n: number) => void }) => <label className="block"><span className="flex justify-between gap-3"><span className="font-medium">{name}</span><span className="num font-semibold text-brand-strong">{text ?? show(value)}</span></span><input type="range" min={min} max={max} step={step} value={value} aria-valuetext={text ?? show(value)} onChange={(e) => set(Number(e.target.value))} className="mt-1 h-11 w-full accent-[var(--brand)]" /></label>;
const Tool = ({ children, onClick, plain, disabled, label }: { children: ReactNode; onClick: () => void; plain?: boolean; disabled?: boolean; label?: string }) => <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className={cx("inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-medium transition-colors disabled:opacity-50", plain ? "border border-line-strong bg-surface hover:border-brand" : "bg-brand text-on-brand hover:bg-brand-strong")}>{children}</button>;
const Choose = <T extends string>({ name, list, value, set }: { name: string; list: readonly T[]; value: T; set: (t: T) => void }) => <div role="group" aria-label={name} className="flex flex-wrap justify-center gap-2">{list.map((x) => <button key={x} type="button" aria-pressed={x === value} onClick={() => set(x)} className={cx("min-h-11 rounded-full px-4 font-semibold transition-colors", x === value ? "bg-brand text-on-brand" : "bg-sunken hover:bg-brand-soft")}>{x}</button>)}</div>;
const Fact = ({ name, children, tone }: { name: string; children: ReactNode; tone?: string }) => <div className={cx("min-w-0 rounded-2xl px-3 py-2.5 text-center", tone ?? "bg-sunken")}><p className="text-sm opacity-80">{name}</p><p className="num text-lg font-semibold break-words">{children}</p></div>;

const W = 360, H = 254, L = 34, B = 32, R = 10, T = 10;
interface Frame { x: [number, number]; y: [number, number] }
const scale = ({ x, y }: Frame) => ({ sx: (v: number) => L + ((v - x[0]) / (x[1] - x[0])) * (W - L - R), sy: (v: number) => H - B - ((v - y[0]) / (y[1] - y[0])) * (H - T - B) });
/** A sheet with two axes. What is drawn on it can't leave it. */
function Sheet({ frame, xs, ys, xName, yName, label, id, children }: { frame: Frame; xs: number[]; ys: number[]; xName?: string; yName?: string; label: string; id: string; children: ReactNode }) {
  const { sx, sy } = scale(frame), small = "fill-muted text-[12px]";
  return <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="num w-full">
    <clipPath id={id}><rect x={L} y={T - 6} width={W - L - R + 6} height={H - T - B + 6} /></clipPath>
    {xs.map((v) => <g key={v}><path d={`M${sx(v)} ${T}V${H - B}`} className="stroke-line" /><text x={sx(v)} y={H - B + 15} textAnchor="middle" className={small}>{show(v)}</text></g>)}
    {ys.map((v) => <g key={v}><path d={`M${L} ${sy(v)}H${W - R}`} className="stroke-line" /><text x={L - 5} y={sy(v) + 4} textAnchor="end" className={small}>{show(v)}</text></g>)}
    <g clipPath={`url(#${id})`}>{children}</g>
    {xName && <text x={W - R} y={H - 4} textAnchor="end" className={cx(small, "font-medium")}>{xName}</text>}{yName && <text x={L + 5} y={T + 8} strokeWidth={4} paintOrder="stroke" className={cx(small, "stroke-surface font-medium")}>{yName}</text>}</svg>;
}
const trace = (f: (x: number) => number, frame: Frame, n = 80) => { const { sx, sy } = scale(frame); return Array.from({ length: n + 1 }, (_, i) => { const x = frame.x[0] + ((frame.x[1] - frame.x[0]) * i) / n; return `${i ? "L" : "M"}${sx(x).toFixed(1)} ${sy(f(x)).toFixed(1)}`; }).join(""); };
const ticks = (max: number, n: number) => { const raw = max / n, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw)!; return Array.from({ length: Math.floor(max / s) + 1 }, (_, i) => round(i * s)); };

/** Turn the two knobs until the line fits, or let the machine turn them. */
function Fit({ points, x, y, start, w: ws, b: bs, goal }: Of<"fit">) {
  const [w, setW] = useState(start[0]), [b, setB] = useState(start[1]), [auto, setAuto] = useState(0), maxX = Math.max(...points.map((p) => p[0])) * 1.15, maxY = Math.max(...points.map((p) => p[1])) * 1.2, frame: Frame = { x: [0, maxX], y: [0, maxY] }, { sx, sy } = scale(frame), loss = mse(points, w, b), done = loss <= goal;
  // A safe step for any data: a little less than one over the biggest bend of the bowl.
  const rate = 0.45 / (points.reduce((s, p) => s + p[0] ** 2 + 1, 0) / points.length);
  useEffect(() => { if (!auto) return; const t = setTimeout(() => { let a = w, c = b; for (let i = 0; i < 3; i++) { const g = gradient(points, a, c); a -= rate * g.w; c -= rate * g.b; } setW(a); setB(c); setAuto(auto - 1); }, 60); return () => clearTimeout(t); }, [auto, w, b, points, rate]);
  return <div className="mx-auto max-w-xl">
    <Sheet id="fit" frame={frame} xs={ticks(maxX, 4)} ys={ticks(maxY, 4)} xName={x} yName={y} label={`${points.length} points and a line with weight ${show(w, 2)} and bias ${show(b, 2)}. The loss is ${show(loss, 1)}.`}>
      {points.map(([px, py]) => <path key={px} d={`M${sx(px)} ${sy(py)}V${sy(w * px + b)}`} strokeWidth={2.5} strokeDasharray="4 3" className="stroke-danger" />)}
      <path d={`M${sx(0)} ${sy(b)}L${sx(maxX)} ${sy(w * maxX + b)}`} strokeWidth={3.5} strokeLinecap="round" className="stroke-brand" />
      {points.map(([px, py]) => <circle key={px} cx={sx(px)} cy={sy(py)} r={6} strokeWidth={2} className="fill-gold-mark stroke-surface" />)}</Sheet>
    <div className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2"><Slide name="Weight w" value={w} text={show(w, 2)} min={ws[0]} max={ws[1]} step={ws[2]} set={(n) => { setAuto(0); setW(n); }} /><Slide name="Bias b" value={b} text={show(b, 2)} min={bs[0]} max={bs[1]} step={bs[2]} set={(n) => { setAuto(0); setB(n); }} /></div>
    <div className="mt-2 flex flex-wrap items-center gap-3"><div className={cx("num flex-1 rounded-2xl px-4 py-2.5", done ? GREEN : "bg-sunken")} aria-live="polite"><span className="text-sm">Loss (mean squared error)</span><span className="ml-2 text-lg font-semibold">{show(loss, loss < 10 ? 2 : 1)}</span>{done && <span className="ml-2 font-medium">That fits.</span>}</div><Tool onClick={() => setAuto(120)} disabled={auto > 0}><Play aria-hidden className="size-4" />Let it learn</Tool><Tool plain label="Start again" onClick={() => { setAuto(0); setW(start[0]); setB(start[1]); }}><RefreshCw aria-hidden className="size-4.5" /></Tool></div></div>;
}

/** The slope between two points, until the two are one. */
function Slope() {
  const [x, setX] = useState(1), [h, setH] = useState(2), f = (v: number) => v * v, frame: Frame = { x: [-3, 4], y: [-2, 12] }, { sx, sy } = scale(frame), k = (f(x + h) - f(x)) / h, line = (v: number) => f(x) + k * (v - x);
  return <div className="mx-auto max-w-xl"><Sheet id="slope" frame={frame} xs={[-2, 0, 2, 4]} ys={[0, 4, 8, 12]} label={`The curve x squared. Between ${show(x, 2)} and ${show(x + h, 3)} the slope is ${show(k, 3)}.`}>
    <path d={trace(f, frame)} fill="none" strokeWidth={3} className="stroke-ink" /><path d={`M${sx(-3)} ${sy(line(-3))}L${sx(4)} ${sy(line(4))}`} strokeWidth={3} className="stroke-brand" />
    <path d={`M${sx(x)} ${sy(f(x))}H${sx(x + h)}V${sy(f(x + h))}`} fill="none" strokeWidth={2} strokeDasharray="4 3" className="stroke-gold-mark" /><circle cx={sx(x + h)} cy={sy(f(x + h))} r={6} className="fill-gold-mark" /><circle cx={sx(x)} cy={sy(f(x))} r={7} strokeWidth={2} className="fill-brand stroke-surface" /></Sheet>
    <div className="mt-3 grid grid-cols-1 gap-x-6 sm:grid-cols-2"><Slide name="The point x" value={x} min={-2} max={2} step={0.5} set={setX} /><Slide name="The gap h" value={Math.log10(h)} text={show(h, 3)} min={-3} max={Math.log10(2)} step={(3 + Math.log10(2)) / 40} set={(n) => setH(10 ** n)} /></div>
    <div className="mt-2 grid grid-cols-3 gap-2" aria-live="polite"><Fact name="Rise">{show(f(x + h) - f(x), 4)}</Fact><Fact name="Run">{show(h, 3)}</Fact><Fact name="Slope" tone={h < 0.01 ? GREEN : "bg-brand-soft text-brand-strong"}>{show(k, 3)}</Fact></div><p className="mt-3 text-center text-muted">Make the gap tiny. The slope settles at {show(2 * x)}, which is 2 times x.</p></div>;
}

/** A ball on the loss curve (w − 3)², and steps of different sizes. */
function Descent({ rates }: Of<"descent">) {
  const [rate, setRate] = useState(rates[0]!), [path, setPath] = useState([-1]), w = path.at(-1)!, f = (v: number) => (v - 3) ** 2, g = 2 * (w - 3), frame: Frame = { x: [-3, 9], y: [0, 36] }, { sx, sy } = scale(frame), next = w - rate * g, out = Math.abs(w - 3) > 6.2, done = f(w) < 0.001;
  return <div className="mx-auto max-w-xl"><Choose name="Learning rate" list={rates.map(String)} value={String(rate)} set={(r) => { setRate(Number(r)); setPath([-1]); }} />
    <div className="mt-4"><Sheet id="descent" frame={frame} xs={[-3, 0, 3, 6, 9]} ys={[0, 10, 20, 30]} xName="weight w" yName="loss" label={`The loss curve with its lowest point at 3. After ${path.length - 1} steps the weight is ${show(w)}.`}>
      <path d={trace(f, frame)} fill="none" strokeWidth={3} className="stroke-ink" /><path d={path.map((p, i) => `${i ? "L" : "M"}${sx(p)} ${sy(f(p))}`).join("")} fill="none" strokeWidth={2} strokeDasharray="4 3" className="stroke-gold-mark" />
      {path.slice(0, -1).map((p, i) => <circle key={i} cx={sx(p)} cy={sy(f(p))} r={4} className="fill-gold-mark" />)}{!out && <path d={`M${sx(w - 1.6)} ${sy(f(w) - 1.6 * g)}L${sx(w + 1.6)} ${sy(f(w) + 1.6 * g)}`} strokeWidth={2.5} className="stroke-brand-mid" />}
      <circle r={8} strokeWidth={2} className="fill-brand stroke-surface transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translate(${sx(w)}px, ${sy(f(w))}px)` }} /></Sheet></div>
    <div className="mt-3 grid grid-cols-3 gap-2" aria-live="polite"><Fact name="Weight">{show(w)}</Fact><Fact name="Slope">{show(g)}</Fact><Fact name="Loss" tone={done ? GREEN : undefined}>{show(f(w))}</Fact></div>
    <p className="num mt-3 min-h-12 text-center font-mono text-[0.9375rem]">{out ? "It jumped over the valley, higher each time. This rate is too large." : done ? "At the bottom. The slope is almost 0, so the steps stop by themselves." : `${show(w)} − ${rate} × ${g < 0 ? `(${show(g)})` : show(g)} = ${show(next)}`}</p>
    <div className="mt-2 flex justify-center gap-2"><Tool disabled={out || done} onClick={() => setPath([...path, next])}>Take a step<ArrowRight aria-hidden className="size-4.5" /></Tool><Tool plain onClick={() => setPath([-1])}><RefreshCw aria-hidden className="size-4.5" />Again</Tool></div></div>;
}

/** Curves of rising freedom through the same eight points. */
function Curve() {
  const [d, setD] = useState(1), f = fitCurve(SEEN, d), frame: Frame = { x: [-0.3, 7.3], y: [0, 11] }, { sx, sy } = scale(frame), seen = missBy(f, SEEN), fresh = missBy(f, UNSEEN), top = Math.max(1, ...[1, 2, 3, 4, 5, 6, 7].map((k) => missBy(fitCurve(SEEN, k), UNSEEN)));
  return <div className="mx-auto max-w-xl"><Sheet id="curve" frame={frame} xs={[0, 2, 4, 6]} ys={[0, 4, 8]} label={`A curve of degree ${d}. It misses the seen points by ${show(seen, 2)} and the new ones by ${show(fresh, 2)}.`}>
    <path d={trace(f, frame, 160)} fill="none" strokeWidth={3} className="stroke-brand" />{SEEN.map(([x, y]) => <circle key={x} cx={sx(x)} cy={sy(y)} r={6} className="fill-gold-mark" />)}{UNSEEN.map(([x, y]) => <circle key={x} cx={sx(x)} cy={sy(y)} r={5} strokeWidth={2.5} className="fill-surface stroke-[#1f9d6b]" />)}</Sheet>
    <p className="mt-1 flex flex-wrap justify-center gap-x-5 text-sm"><span><i aria-hidden className="mr-1.5 inline-block size-3 rounded-full bg-gold-mark" />Seen in training</span><span><i aria-hidden className="mr-1.5 inline-block size-3 rounded-full border-2 border-[#1f9d6b]" />New, for the test</span></p>
    <div className="mt-3"><Slide name="Freedom of the curve (degree)" value={d} min={1} max={7} step={1} set={setD} /></div>
    <div className="mt-2 space-y-2" aria-live="polite">{([["Training loss", seen, "bg-gold-mark"], ["Test loss", fresh, "bg-[#1f9d6b]"]] as const).map(([name, v, tone]) => <div key={name} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3.5rem] items-center gap-3"><span>{name}</span><span className="h-3 overflow-hidden rounded-full bg-sunken"><span className={cx("block h-full rounded-full transition-[width] duration-500", tone)} style={{ width: `${Math.max(1, (v / top) * 100)}%` }} /></span><span className="num text-right font-semibold">{show(v, 2)}</span></div>)}</div>
    <p className="mt-3 min-h-12 text-center text-muted">{d === 1 ? "A straight line misses the bend. It learned too little." : d < 4 ? "It follows the bend and ignores the noise. Both losses are small." : d < 7 ? "The training loss still falls. Look at the test loss." : "It hits every seen point, and swings wildly in between. It learned them by heart."}</p></div>;
}

const TABLES = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], XOR: [0, 1, 1, 0] } as const, CORNERS = [[0, 0], [0, 1], [1, 0], [1, 1]] as const;
/** One neuron draws one straight wall. */
function Wall() {
  const [name, setName] = useState<keyof typeof TABLES>("AND"), [w1, setW1] = useState(1), [w2, setW2] = useState(0), [b, setB] = useState(-0.5), want = TABLES[name], says = CORNERS.map(([x, y]) => Number(w1 * x + w2 * y + b > 0)), right = says.filter((s, i) => s === want[i]).length, frame: Frame = { x: [-0.5, 1.5], y: [-0.5, 1.5] }, { sx, sy } = scale(frame), n = 24;
  return <div className="mx-auto max-w-xl"><Choose name="Rule to learn" list={["AND", "OR", "XOR"] as const} value={name} set={setName} />
    <div className="mt-4"><Sheet id="wall" frame={frame} xs={[0, 1]} ys={[0, 1]} xName="input 1" yName="input 2" label={`${right} of 4 corners are right for ${name}.`}>
      {Array.from({ length: n * n }, (_, i) => { const x = -0.5 + ((i % n) + 0.5) * (2 / n), y = -0.5 + (Math.floor(i / n) + 0.5) * (2 / n); return w1 * x + w2 * y + b > 0 ? <rect key={i} x={sx(x) - (W - L - R) / n / 2 - 0.3} y={sy(y) - (H - T - B) / n / 2 - 0.3} width={(W - L - R) / n + 0.6} height={(H - T - B) / n + 0.6} className="fill-brand-pale" /> : null; })}
      {CORNERS.map(([x, y], i) => <g key={i}><circle cx={sx(x)} cy={sy(y)} r={15} strokeWidth={4} className={cx(want[i] ? "fill-gold-mark" : "fill-surface", says[i] === want[i] ? "stroke-[#1f9d6b]" : "stroke-danger")} /><text x={sx(x)} y={sy(y) + 5} textAnchor="middle" className={cx("text-[14px] font-semibold", want[i] ? "fill-[#2b1a00]" : "fill-ink")}>{want[i]}</text></g>)}</Sheet></div>
    <div className="mt-3 grid grid-cols-1 gap-x-5 sm:grid-cols-3"><Slide name="w₁" value={w1} min={-2} max={2} step={0.5} set={setW1} /><Slide name="w₂" value={w2} min={-2} max={2} step={0.5} set={setW2} /><Slide name="Bias" value={b} min={-2} max={2} step={0.5} set={setB} /></div>
    <p className={cx("num mt-2 rounded-2xl px-4 py-2.5 text-center", right === 4 ? GREEN : "bg-sunken")} aria-live="polite">{right === 4 ? `All four are right. One neuron can do ${name}.` : `${right} of 4 right. The shaded side is where the neuron says 1.`}</p></div>;
}

function Squash() {
  const [name, setName] = useState<SquashName>("sigmoid"), [x, setX] = useState(1), { f, d, say } = SQUASH[name], frame: Frame = { x: [-6, 6], y: name === "ReLU" ? [-1, 6] : [-1.2, 1.4] }, { sx, sy } = scale(frame);
  return <div className="mx-auto max-w-xl"><Choose name="Activation function" list={["sigmoid", "tanh", "ReLU"] as const} value={name} set={setName} />
    <div className="mt-4"><Sheet id="squash" frame={frame} xs={[-6, -3, 0, 3, 6]} ys={name === "ReLU" ? [0, 2, 4, 6] : [-1, 0, 1]} xName="z" label={`${name} of ${show(x)} is ${show(f(x))}, with slope ${show(d(x))}.`}><path d={trace(d, frame, 240)} fill="none" strokeWidth={2.5} strokeDasharray="5 4" className="stroke-gold-mark" /><path d={trace(f, frame, 240)} fill="none" strokeWidth={3.5} className="stroke-brand" /><circle cx={sx(x)} cy={sy(f(x))} r={7} strokeWidth={2} className="fill-brand stroke-surface" /><circle cx={sx(x)} cy={sy(d(x))} r={5} className="fill-gold-mark" /></Sheet></div>
    <div className="mt-2"><Slide name="Input z" value={x} min={-6} max={6} step={0.5} set={setX} /></div>
    <div className="mt-1 grid grid-cols-2 gap-2" aria-live="polite"><Fact name="Output (line)" tone="bg-brand-soft text-brand-strong">{show(f(x))}</Fact><Fact name="Slope (dashes)" tone="bg-gold-soft">{show(d(x))}</Fact></div><p className="mt-3 min-h-18 text-center text-muted">{say}</p></div>;
}

const TURNS = { "Leave it": [1, 0, 0, 1], "Stretch": [2, 0, 0, 1], "Turn": [0, -1, 1, 0], "Lean": [1, 1, 0, 1], "Squash flat": [1, 1, 1, 1] } as const;
/** What a matrix does to a sheet of paper. */
function Matrix() {
  const [m, setM] = useState<readonly number[]>([1, 0, 0, 1]), [a, b, c, d] = m as [number, number, number, number], u = 26, at = (x: number, y: number) => `${(180 + (a * x + b * y) * u).toFixed(1)} ${(130 - (c * x + d * y) * u).toFixed(1)}`, name = (Object.keys(TURNS) as (keyof typeof TURNS)[]).find((k) => TURNS[k].every((v, i) => v === m[i])), v = [2, 1] as const, g = [-3, -2, -1, 0, 1, 2, 3];
  return <div className="mx-auto max-w-xl"><Choose name="Matrix" list={Object.keys(TURNS) as (keyof typeof TURNS)[]} value={name ?? ("" as "Turn")} set={(k) => setM(TURNS[k])} />
    <svg viewBox="0 0 360 260" role="img" aria-label={`The matrix ${m.map((n) => show(n)).join(", ")} moves the arrow 2, 1 to ${show(a * 2 + b)}, ${show(c * 2 + d)}.`} className="mt-4 w-full overflow-hidden rounded-2xl bg-sunken">
      <path d="M0 130H360M180 0V260" className="stroke-line-strong" />{g.map((i) => <g key={i} strokeWidth={1.5} className="stroke-brand-mid"><path d={`M${at(i, -3)}L${at(i, 3)}`} className="transition-[d] duration-700" /><path d={`M${at(-3, i)}L${at(3, i)}`} className="transition-[d] duration-700" /></g>)}
      <path d={`M${at(0, 0)}L${at(1, 0)}L${at(1, 1)}L${at(0, 1)}Z`} className="fill-gold-mark/60 stroke-gold-mark transition-[d] duration-700" strokeWidth={2} /><path d={`M${at(0, 0)}L${at(v[0], v[1])}`} strokeWidth={5} strokeLinecap="round" className="stroke-brand transition-[d] duration-700" /><circle r={7} className="fill-brand transition-transform duration-700" style={{ transform: `translate(${at(v[0], v[1]).split(" ").map((s) => `${s}px`).join(", ")})` }} /></svg>
    <div className="num mt-4 flex flex-wrap items-center justify-center gap-3 font-mono text-lg font-semibold"><span className="grid grid-cols-2 gap-1 border-x-2 border-ink px-2">{m.map((n, i) => <input key={i} type="number" step={0.5} min={-3} max={3} value={n} aria-label={`Row ${i < 2 ? 1 : 2}, column ${(i % 2) + 1}`} onChange={(e) => { const x = Math.max(-3, Math.min(3, Number(e.target.value))); setM(m.map((o, j) => (j === i ? x : o))); }} className="h-11 w-16 rounded-lg bg-sunken text-center" />)}</span><span>×</span><span className="grid border-x-2 border-ink px-3 leading-11"><span>2</span><span>1</span></span><span>=</span><span className="grid border-x-2 border-ink px-3 leading-11 text-brand-strong"><span>{show(a * 2 + b)}</span><span>{show(c * 2 + d)}</span></span></div>
    <p className="num mt-3 text-center font-mono text-[0.9375rem] text-muted">{show(a)}×2 + {inside(b)}×1 = {show(a * 2 + b)}<br />{show(c)}×2 + {inside(d)}×1 = {show(c * 2 + d)}</p></div>;
}

const SPOT = { x1: [44, 62], x2: [44, 178], h1: [180, 62], h2: [180, 178], o: [312, 120] } as const, WIRES = [["w0", "x1", "h1", 0.5, -8], ["w1", "x2", "h1", 0.36, -9], ["w2", "x1", "h2", 0.36, -4], ["w3", "x2", "h2", 0.5, 19], ["v0", "h1", "o", 0.5, -9], ["v1", "h2", "o", 0.5, 19]] as const;
const TINT: Record<Move["part"], string> = { Forward: "bg-brand-soft text-brand-strong", Loss: "bg-danger-soft text-danger", Backward: "bg-gold-soft", Update: "bg-sunken", Again: GREEN };
/** Two inputs, two hidden neurons, one output: one whole round of learning, one sum at a time. */
function Mini() {
  const { moves, before, next, first, then } = lesson(), [at, setAt] = useState(0), s = moves[at]!, late = at >= moves.findIndex((x) => x.part === "Again"), n = late ? next : before, f = late ? then : first, reached = (what: string) => at >= moves.findIndex((x) => x.what === what && x.part === "Forward"), back = s.part === "Backward";
  const label: Record<string, string> = { w0: show(n.w[0]), w1: show(n.w[1]), w2: show(n.w[2]), w3: show(n.w[3]), v0: show(n.v[0]), v1: show(n.v[1]) }, val = { x1: X[0], x2: X[1], h1: reached("h₁ = sigmoid(z₁)") ? show(f.h1) : "h₁", h2: reached("h₂ = sigmoid(z₂)") ? show(f.h2) : "h₂", o: reached("Prediction ŷ") ? show(f.out) : "ŷ" };
  const parts = [...new Set(moves.map((x) => x.part))];
  return <div className="mx-auto max-w-xl">
    <div className="flex flex-wrap justify-center gap-1.5">{parts.map((p) => <button key={p} type="button" aria-pressed={p === s.part} onClick={() => setAt(moves.findIndex((x) => x.part === p))} className={cx("min-h-11 rounded-full px-3.5 text-[0.9375rem] font-semibold transition-colors", p === s.part ? "bg-brand text-on-brand" : "bg-sunken hover:bg-brand-soft")}>{p}</button>)}</div>
    <svg viewBox="0 0 360 240" role="img" aria-label={`A network with two inputs, two hidden neurons and one output. Now: ${s.what}.`} className="num mt-3 w-full">
      {WIRES.map(([id, a, b, t, dy]) => { const p = SPOT[a], q = SPOT[b], on = s.lit.includes(id), x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t + dy; return <g key={id}><path d={`M${p[0]} ${p[1]}L${q[0]} ${q[1]}`} strokeWidth={on ? 5 : 2} className={cx("transition-colors duration-300", on ? (back ? "stroke-gold-mark" : "stroke-brand") : "stroke-line-strong")} /><text x={x} y={y} textAnchor="middle" strokeWidth={4} paintOrder="stroke" className={cx("stroke-surface text-[12.5px]", on ? "fill-ink font-bold" : "fill-muted")}>{label[id]}</text></g>; })}
      {(Object.keys(SPOT) as (keyof typeof SPOT)[]).map((k) => { const [x, y] = SPOT[k], on = s.lit.includes(k); return <g key={k}><circle cx={x} cy={y} r={29} strokeWidth={3} className={cx("transition-colors duration-300", on ? (back ? "fill-gold-soft stroke-gold-mark" : "fill-brand-soft stroke-brand") : "fill-surface stroke-line-strong")} /><text x={x} y={y + 5} textAnchor="middle" className="fill-ink text-[13.5px] font-semibold">{val[k]}</text></g>; })}
      {([["input x₁", 44, 24], ["input x₂", 44, 226], ["hidden 1", 180, 24], ["hidden 2", 180, 226], ["output", 312, 82]] as const).map(([t, x, y]) => <text key={t} x={x} y={y} textAnchor="middle" className="fill-muted text-[12px]">{t}</text>)}<text x={312} y={168} textAnchor="middle" className="fill-muted text-[12px]">should be {Y}</text></svg>
    <div className={cx("mt-2 min-h-44 rounded-2xl p-4", TINT[s.part])} aria-live="polite"><p className="font-semibold">{s.what}</p><p className="num mt-1.5 font-mono text-[0.9375rem] break-words">{s.sum}</p><p className="num mt-1 font-mono text-xl font-semibold">= {s.is}</p><p className="mt-2 text-ink">{s.why}</p></div>
    <div className="mt-3 flex items-center justify-between gap-3"><Tool plain label="One sum back" disabled={!at} onClick={() => setAt(at - 1)}><ArrowLeft aria-hidden className="size-4.5" /></Tool><span className="num text-muted">{at + 1} of {moves.length}</span>{at < moves.length - 1 ? <Tool onClick={() => setAt(at + 1)}>Next sum<ArrowRight aria-hidden className="size-4.5" /></Tool> : <Tool plain onClick={() => setAt(0)}><RefreshCw aria-hidden className="size-4.5" />Again</Tool>}</div></div>;
}

const RUNNERS: [Runner, string, string][] = [["SGD", "Straight down the steepest side, so it zigzags between the two walls.", "stroke-danger"], ["Momentum", "It keeps some of its speed, like a ball. The zigzags cancel, the way forward adds up.", "stroke-brand"], ["RMSprop", "Each knob gets a step of its own: smaller where the slopes were big.", "stroke-gold-mark"], ["Adam", "Momentum and RMSprop together, with a correction for the first steps.", "stroke-[#1f9d6b]"]];
function Race() {
  const [k, setK] = useState<Runner>("SGD"), [n, setN] = useState(40), frame: Frame = { x: [-4.6, 2], y: [-2, 2] }, { sx, sy } = scale(frame), path = run(k).slice(0, n + 1), [, say, tone] = RUNNERS.find((r) => r[0] === k)!, last = path.at(-1)!;
  useEffect(() => { if (n >= 40) return; const t = setTimeout(() => setN(n + 1), 70); return () => clearTimeout(t); }, [n]);
  return <div className="mx-auto max-w-xl"><Choose name="Optimizer" list={RUNNERS.map((r) => r[0])} value={k} set={(r) => { setK(r); setN(0); }} />
    <div className="mt-4"><Sheet id="race" frame={frame} xs={[-4, -2, 0, 2]} ys={[-1, 0, 1]} xName="weight 1" yName="weight 2" label={`${k} after ${n} steps has a loss of ${show(valley(...last), 3)}.`}>{[0.4, 1.5, 3.5, 7, 12, 19].map((c) => <ellipse key={c} cx={sx(0)} cy={sy(0)} rx={sx(Math.sqrt(2 * c)) - sx(0)} ry={sy(0) - sy(Math.sqrt((2 * c) / 12))} fill="none" className="stroke-line-strong" />)}<path d={path.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`).join("")} fill="none" strokeWidth={2.5} strokeLinejoin="round" className={tone} />{path.map((p, i) => <circle key={i} cx={sx(p[0])} cy={sy(p[1])} r={2.4} className="fill-ink" />)}<circle cx={sx(0)} cy={sy(0)} r={5} strokeWidth={2} className="fill-none stroke-ink" /><circle cx={sx(last[0])} cy={sy(last[1])} r={7} strokeWidth={2} className="fill-brand stroke-surface" /></Sheet></div>
    <div className="mt-3 flex items-center gap-3"><div className="grid flex-1 grid-cols-2 gap-2"><Fact name="Step">{n} of 40</Fact><Fact name="Loss">{show(valley(...last), 3)}</Fact></div><Tool onClick={() => setN(0)}><Play aria-hidden className="size-4" />Roll</Tool></div><p className="mt-3 min-h-12 text-center text-muted">{say}</p></div>;
}

/** A small window that slides over a picture. */
function Filter() {
  const names = Object.keys(FILTERS), [name, setName] = useState(names[0]!), [at, setAt] = useState(0), k = FILTERS[name]!, r = Math.floor(at / 3), c = at % 3, sum = slide(PICTURE, k, r, c);
  return <div className="mx-auto max-w-xl"><Choose name="Filter" list={names} value={name} set={setName} />
    <div className="num mt-5 mx-auto grid grid-cols-1 max-w-72 items-center gap-5 sm:max-w-none sm:grid-cols-[5fr_3fr]"><div><p className="mb-1.5 text-sm text-muted">Picture: 0 is dark, 9 is bright</p><div className="grid grid-cols-5 gap-1">{PICTURE.flatMap((row, i) => row.map((v, j) => { const on = i >= r && i < r + 3 && j >= c && j < c + 3; return <span key={`${i}${j}`} className={cx("relative grid aspect-square place-items-center rounded-lg font-semibold transition-shadow", v ? "bg-[#fff3cf] text-[#2b1a00]" : "bg-[#2b2a4a] text-white", on && "ring-3 ring-brand")}>{v}{on && <small className="absolute right-0.5 bottom-0 text-[0.6875rem] opacity-80">×{show(k[i - r]![j - c]!)}</small>}</span>; }))}</div></div>
      <div><p className="mb-1.5 text-sm text-muted">Answer: tap a square</p><div className="grid grid-cols-3 gap-1 max-sm:w-3/5">{Array.from({ length: 9 }, (_, i) => { const v = slide(PICTURE, k, Math.floor(i / 3), i % 3); return <button key={i} type="button" aria-pressed={i === at} aria-label={`Row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}: ${v}`} onClick={() => setAt(i)} className={cx("grid aspect-square min-h-11 place-items-center rounded-lg font-semibold", v > 9 ? "bg-gold-mark text-[#2b1a00]" : v ? "bg-gold-soft" : "bg-sunken text-muted", i === at && "ring-3 ring-brand")}>{v}</button>; })}</div></div></div>
    <p className="num mt-4 rounded-2xl bg-sunken p-3 text-center font-mono text-[0.9375rem] break-words" aria-live="polite">{k.flatMap((row, i) => row.map((v, j) => (v ? `${v < 0 ? "(−1)" : "1"}×${PICTURE[r + i]![c + j]}` : null))).filter(Boolean).join(" + ")} = {show(sum)}</p></div>;
}

/** Tap a word and see which words it listens to. */
function Focus() {
  const [at, setAt] = useState(5), share = softmax(LOOKS[at]!), best = share.indexOf(Math.max(...share));
  return <div className="mx-auto max-w-xl"><p className="text-center text-muted">Tap a word. The darker another word gets, the more it listens to it.</p>
    <div className="mt-4 flex flex-wrap justify-center gap-2">{WORDS.map((w, i) => <button key={w} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={cx("min-h-12 rounded-xl border-2 px-3.5 text-xl font-semibold transition-colors", i === at ? "border-brand" : "border-transparent")} style={{ backgroundColor: `color-mix(in srgb, var(--color-gold-mark) ${Math.round(share[i]! * 100)}%, var(--color-sunken))` }}>{w}</button>)}</div>
    <ul className="num mt-6 space-y-1.5" aria-live="polite">{WORDS.map((w, i) => <li key={w} className="grid grid-cols-[4.5rem_minmax(0,1fr)_3.5rem] items-center gap-3"><span className={cx(i === best && "font-semibold")}>{w}</span><span className="h-3 overflow-hidden rounded-full bg-sunken"><span className="block h-full rounded-full bg-gold-mark transition-[width] duration-500" style={{ width: `${share[i]! * 100}%` }} /></span><span className="text-right">{show(share[i]! * 100, 0)}%</span></li>)}</ul></div>;
}

/** The next word, and how a temperature changes the chances. */
function Heat({ before, words }: Of<"heat">) {
  const [t, setT] = useState(1), p = softmax(words.map((w) => w[1]), t);
  return <div className="mx-auto max-w-xl"><p className="rounded-2xl bg-sunken px-4 py-3 text-xl font-medium">{before} <span aria-hidden className="inline-block w-14 border-b-3 border-brand" /></p>
    <ul className="num mt-5 space-y-2" aria-live="polite">{words.map(([w, s], i) => <li key={w} className="grid grid-cols-[5.5rem_minmax(0,1fr)_3.75rem] items-center gap-3"><span><span className="block font-semibold">{w}</span><span className="block text-sm text-muted">score {show(s)}</span></span><span className="h-4 overflow-hidden rounded-full bg-sunken"><span className="block h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${p[i]! * 100}%` }} /></span><span className="text-right font-semibold">{show(p[i]! * 100, 1)}%</span></li>)}</ul>
    <div className="mt-5"><Slide name="Temperature" value={t} text={show(t, 1)} min={0.2} max={3} step={0.1} set={setT} /></div><p className="text-center text-muted">{t < 0.7 ? "Cold: it nearly always takes the favourite." : t > 1.6 ? "Hot: unlikely words get a real chance. More surprising, more mistakes." : "At 1, the chances are exactly what the model learned."}</p></div>;
}

/** A sum on paper. Each line waits for a tap, so there is time to work it out first. */
function Work({ rows }: Of<"work">) {
  const [open, setOpen] = useState(1);
  return <div className="mx-auto max-w-2xl"><ol className="space-y-2.5" aria-live="polite">{rows.slice(0, open).map(([what, sum, is, why], i) => <li key={i} className={cx("animate-[pop_260ms_ease-out] rounded-2xl px-4 py-3 motion-reduce:animate-none", i === rows.length - 1 ? "bg-brand-soft" : "bg-sunken")}><p className="font-medium"><Rich>{what}</Rich></p><p className="num mt-1 font-mono text-[1.0625rem] break-words">{sum && <>{sum} = </>}<strong className="text-brand-strong">{is}</strong></p>{why && <p className="mt-1 text-muted"><Rich className="bg-surface!">{why}</Rich></p>}</li>)}</ol>
    <div className="mt-4 flex items-center justify-center gap-3">{open < rows.length ? <Tool onClick={() => setOpen(open + 1)}>Next line<ArrowRight aria-hidden className="size-4.5" /></Tool> : <p className="flex items-center gap-2 font-medium"><Check aria-hidden className="size-5 text-[#1f9d6b]" />Worked out</p>}<span className="num text-sm text-muted">{open} of {rows.length}</span></div></div>;
}

const COLOR: Record<Kind, string | undefined> = { word: "text-brand-strong", text: "text-[#0b7050] dark:text-[#6ee7b7]", number: "text-warn", note: "text-muted italic", call: "text-[#0369a1] dark:text-[#7dd3fc]", "": undefined };
const Python = ({ code, out }: { code: string; out: string }) => <div className="overflow-hidden rounded-2xl border border-line bg-sunken"><div className="flex items-center justify-between border-b border-line py-1 pr-1.5 pl-4"><span className="text-sm font-medium text-muted">Python</span><CopyCode text={`${code}\n`} /></div><pre tabIndex={0} aria-label="Python code" className="max-h-[26rem] overflow-auto p-4 font-mono text-[0.875rem] leading-[1.7]"><code>{colorLines(code, "python").map((line, i) => <span key={i} className="block min-h-[1.7em]">{line.map(([kind, t], j) => <span key={j} className={COLOR[kind]}>{t}</span>)}</span>)}</code></pre><div className="border-t border-line bg-surface px-4 py-3"><p className="text-sm text-muted">It prints</p><pre className="num mt-1 overflow-x-auto font-mono text-[0.875rem] leading-[1.7]">{out}</pre></div></div>;
/** Code that was really run, with what it prints, and something to try. */
function CodeView({ code, out, task, answer, prints }: Of<"code">) {
  const [open, setOpen] = useState(false);
  return <div className="mx-auto max-w-2xl"><Python code={code} out={out} />{task && <div className="mt-4 rounded-2xl bg-gold-soft p-4"><p className="font-semibold">Your turn</p><p className="mt-1"><Rich className="bg-surface!">{task}</Rich></p>{answer && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-3 min-h-11 rounded-xl border border-line-strong bg-surface px-4 font-medium hover:border-brand">{open ? "Hide our answer" : "I tried it. Show an answer"}</button>}</div>}{open && answer && <div className="mt-3"><Python code={answer} out={prints ?? ""} /></div>}</div>;
}

export type MathsStage = Extract<Stage, { v: "fit" | "slope" | "descent" | "curve" | "wall" | "squash" | "matrix" | "mini" | "race" | "filter" | "focus" | "heat" | "work" | "code" }>;
export function Maths({ stage: s }: { stage: MathsStage }) {
  switch (s.v) { case "fit": return <Fit {...s} />; case "slope": return <Slope />; case "descent": return <Descent {...s} />; case "curve": return <Curve />; case "wall": return <Wall />; case "squash": return <Squash />; case "matrix": return <Matrix />; case "mini": return <Mini />; case "race": return <Race />; case "filter": return <Filter />; case "focus": return <Focus />; case "heat": return <Heat {...s} />; case "work": return <Work {...s} />; case "code": return <CodeView {...s} />; }
}
