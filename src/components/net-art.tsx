"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { loadTime, subnet } from "@/lib/subnet";
import { type Items, Svg, TONE, Txt } from "./art-kit";
import { ArrowLeft, ArrowRight, Play, RefreshCw } from "./icons";
import { cx } from "./ui";

/** The moving drawings of the Networking notes. Everything is there before anything moves, so they can be read without JavaScript or motion. */
const ICON: Record<string, string> = {
  laptop: "M5 5h14v10H5zM2 19h20", phone: "M7 2.500h10v19H7zM11 18.500h2", server: "M4 4h16v7H4zM4 13h16v7H4zM7.5 7.500h.01M7.5 16.500h.01M11 7.500h5M11 16.500h5", database: "M4 6c0-4 16-4 16 0v12c0 4-16 4-16 0zM4 6c0 4 16 4 16 0M4 12c0 4 16 4 16 0",
  router: "M3 13h18v7H3zM7 16.500h.01M11 16.500h.01M8 13V8M16 13V8M5 6c2-3 4-3 6 0M13 6c2-3 4-3 6 0", switch: "M2 8h20v9H2zM6 12.500h1.500M10 12.500h1.500M14 12.500h1.500M18 12.500h.5M7 5h10M15 3l2 2-2 2", hub: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 9V3M14.6 13.500l5 3M9.4 13.500l-5 3", modem: "M4 12h16v8H4zM7.5 16h.01M11 16h.01M12 12V8M8 6c2.5-3 5.5-3 8 0",
  cloud: "M7 19h10.500a4 4 0 0 0 .5-8 6 6 0 0 0-11.5-1.500A4.8 4.8 0 0 0 7 19z", globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18", book: "M5 4h13v16H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11M9 8h5", shield: "M12 3l8 3v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6z", lock: "M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3M12 15v2", key: "M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12l8-8M16 7l3 3",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-8 16-8 16 0", browser: "M3 4h18v16H3zM3 9h18M6.5 6.500h.01M9.5 6.500h.01", app: "M9 7l-5 5 5 5M15 7l5 5-5 5", office: "M5 21V4h9v17M14 10h5v11M3 21h18M8.5 8h2M8.5 12h2M8.5 16h2", store: "M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5", bad: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 10h.01M15.5 10h.01M8 16.500c2-2.5 6-2.5 8 0",
};
const Glyph = ({ name, x, y, size = 20, className }: { name: string; x: number; y: number; size?: number; className?: string }) => <svg x={x - size / 2} y={y - size / 2} width={size} height={size} viewBox="0 0 24 24" aria-hidden><path d={ICON[name] ?? ICON.server} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" className={cx("transition-colors duration-300", className)} /></svg>;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Plays a list of steps. It starts by itself the first time it is fully in view, unless the reader asked for less motion. */
function usePlay(texts: string[]) {
  const [at, setAt] = useState(-1), [on, setOn] = useState(false), box = useRef<HTMLDivElement>(null), n = texts.length;
  useEffect(() => { if (!on) return; const t = setTimeout(() => { if (at >= n - 1) setOn(false); else setAt(at + 1); }, at < 0 ? 300 : 1500 + texts[at]!.length * 42); return () => clearTimeout(t); }, [on, at, n, texts]);
  useEffect(() => { const el = box.current; if (!el || calm()) return; const see = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { see.disconnect(); setOn(true); } }, { threshold: 0.85 }); see.observe(el); return () => see.disconnect(); }, []);
  const go = (i: number) => { setOn(false); setAt(Math.max(-1, Math.min(n - 1, i))); };
  return [box, { at, on, go, toggle: () => { if (!on && at >= n - 1) setAt(-1); setOn(!on); } }] as const;
}
const Round = ({ label, off, onClick, children }: { label: string; off?: boolean; onClick: () => void; children: ReactNode }) => <button type="button" aria-label={label} title={label} disabled={off} onClick={onClick} className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-brand-strong shadow-sm transition-opacity disabled:opacity-35">{children}</button>;
const Pause = () => <svg viewBox="0 0 24 24" aria-hidden className="size-5"><path d="M8 5v14M16 5v14" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" /></svg>;
/** What happens in this step, with the buttons. All the texts lie on top of each other, so the height never jumps. */
function Player({ texts, p, first = "Press play, or go through it step by step." }: { texts: string[]; p: ReturnType<typeof usePlay>[1]; first?: string }) {
  const n = texts.length, Line = ({ i, children }: { i: number; children: ReactNode }) => <p className={cx("[grid-area:1/1] transition-opacity duration-300", p.at === i ? "opacity-100" : "invisible opacity-0")}>{children}</p>;
  return <div className="mx-auto mt-5 max-w-[34rem] rounded-2xl bg-brand-soft p-3 sm:p-4">
    <div className="flex items-center gap-2"><Round label="One step back" off={p.at < 0} onClick={() => p.go(p.at - 1)}><ArrowLeft className="size-5" /></Round>
      <button type="button" onClick={p.toggle} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 font-medium text-on-brand transition-colors hover:bg-brand-strong">{p.on ? <><Pause />Pause</> : p.at >= n - 1 ? <><RefreshCw className="size-5" />Again</> : <><Play className="size-5" />Play</>}</button>
      <Round label="Next step" off={p.at >= n - 1} onClick={() => p.go(p.at + 1)}><ArrowRight className="size-5" /></Round>
      <span className="num ml-auto pr-1 text-sm text-muted">{p.at < 0 ? `${n} steps` : `${p.at + 1} of ${n}`}</span></div>
    <div aria-live={p.on ? "off" : "polite"} className="mt-3 grid px-1 text-base">{Line({ i: -1, children: first })}{texts.map((t, i) => <Line key={i} i={i}>{t}</Line>)}</div></div>;
}
/** A dot that travels along some points, a few times. */
function Dot({ points, className, times = 3, ms }: { points: [number, number][]; className: string; times?: number; ms?: number }) {
  const ref = useRef<SVGGElement>(null), way = JSON.stringify(points);
  useEffect(() => {
    const p = JSON.parse(way) as [number, number][], el = ref.current; if (!el?.animate || calm()) return;
    const far = p.map((q, i) => (i ? Math.hypot(q[0] - p[i - 1]![0], q[1] - p[i - 1]![1]) : 0)), all = far.reduce((a, b) => a + b, 0) || 1; let so = 0;
    const a = el.animate([...p.map(([x, y], i) => { so += far[i]!; return { transform: `translate(${x}px,${y}px)`, offset: (so / all) * 0.86 }; }), { transform: `translate(${p.at(-1)![0]}px,${p.at(-1)![1]}px)`, offset: 1 }], { duration: ms ?? Math.max(1000, all * 7), iterations: times, easing: "linear", fill: "forwards" });
    return () => a.cancel();
  }, [way, times, ms]);
  const end = points.at(-1)!;
  return <g ref={ref} style={{ transform: `translate(${end[0]}px,${end[1]}px)` }}><circle r={9} className={cx(className, "opacity-25")} /><circle r={5} className={className} /></g>;
}

/** Who says what to whom, from top to bottom. A step from someone to themselves is something they do on their own. */
type Step = [from: number, to: number, label: string, say: string, how?: "lost" | "lock"];
export function Wire({ actors, steps }: { actors: [string, string][]; steps: Step[] }) {
  const [texts] = useState(() => steps.map((s) => s[3])), [box, p] = usePlay(texts), x = (i: number) => 44 + (i * 272) / (actors.length - 1), y = (i: number) => 96 + i * 40, h = y(steps.length - 1) + 22;
  return <div ref={box}><Svg h={h} label={steps.map(([a, b, l, , how]) => `${actors[a]![0]}${a === b ? "" : ` to ${actors[b]![0]}`}: ${l}${how === "lost" ? ", lost on the way" : ""}`).join(". ")}>
    {actors.map(([name, icon], i) => { const s = steps[p.at], busy = s && (s[0] === i || s[1] === i); return <g key={name}><path d={`M${x(i)} 60V${h - 4}`} className="stroke-line-strong" strokeWidth={1.2} strokeDasharray="2 5" /><rect x={x(i) - 20} y={4} width={40} height={40} rx={13} className={cx("transition-colors duration-300", busy ? "fill-brand" : "fill-brand-soft")} /><Glyph name={icon} x={x(i)} y={24} size={22} className={busy ? "text-on-brand" : "text-brand-strong"} /><Txt x={x(i)} y={57} middle bold size={12}>{name}</Txt></g>; })}
    {steps.map(([a, b, label, , how], i) => {
      const now = i === p.at, off = p.at >= 0 && i > p.at, lost = how === "lost", back = b < a, x1 = x(a), x2 = lost ? x1 + (x(b) - x1) * 0.6 : x(b) - Math.sign(x(b) - x1) * 5, yy = y(i), line = lost ? "stroke-danger" : back ? "stroke-gold-mark" : "stroke-brand", d = Math.sign(x(b) - x1);
      if (a === b) { const w = label.length * 6.3 + 20, left = Math.max(3, Math.min(357 - w, x1 - w / 2)); return <g key={i} className="transition-opacity duration-300" opacity={off ? 0.14 : 1}><rect x={left} y={yy - 19} width={w} height={25} rx={12.5} className={now ? "fill-brand" : "fill-sunken stroke-line-strong"} /><Txt x={left + w / 2} y={yy - 2.5} middle size={11.5} bold={now} className={now ? "fill-on-brand" : "fill-ink"}>{label}</Txt></g>; }
      return <g key={i} className="transition-opacity duration-300" opacity={off ? 0.14 : 1}>
        <path d={`M${x1} ${yy}H${x2}`} className={line} strokeWidth={now ? 2.6 : 1.7} />{lost ? <path d={`M${x2 - 5} ${yy - 5}l10 10m0-10-10 10`} className="stroke-danger" strokeWidth={2.4} strokeLinecap="round" /> : <path d={`M${x2 - d * 6} ${yy - 4.5}L${x2} ${yy}L${x2 - d * 6} ${yy + 4.5}`} fill="none" className={line} strokeWidth={now ? 2.6 : 1.7} strokeLinecap="round" strokeLinejoin="round" />}
        <text x={(x1 + x(b)) / 2} y={yy - 7} fontSize={11.8} fontWeight={now ? 700 : 500} textAnchor="middle" className="fill-ink stroke-surface" strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">{label}</text>{how === "lock" && <Glyph name="lock" x={(x1 + x(b)) / 2 - label.length * 3.1 - 10} y={yy - 11} size={12} className="text-brand-strong" />}
        {now && <Dot key={p.at} points={[[x1, yy], [x2, yy]]} className={lost ? "fill-danger" : back ? "fill-gold-mark" : "fill-brand"} />}
      </g>;
    })}
  </Svg><Player texts={texts} p={p} /></div>;
}

/** Machines and the lines between them. Each route is a trip the reader can send a packet on. */
interface Route { name: string; path: string[]; say: string; stop?: boolean; back?: boolean }
export function Net({ nodes, links, zones = [], routes }: { nodes: [id: string, name: string, icon: string, x: number, y: number][]; links: [string, string, string?][]; zones?: [x: number, y: number, w: number, h: number, name: string][]; routes: Route[] }) {
  const [pick, setPick] = useState(0), [go, setGo] = useState(0), box = useRef<HTMLDivElement>(null), r = routes[pick]!, at = new Map(nodes.map((n) => [n[0], n]));
  useEffect(() => { const el = box.current; if (!el || calm()) return; const see = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { see.disconnect(); setGo(1); } }, { threshold: 0.7 }); see.observe(el); return () => see.disconnect(); }, []);
  const on = (a: string, b: string) => r.path.some((s, i) => (s === a && r.path[i + 1] === b) || (s === b && r.path[i + 1] === a)), spot = (id: string): [number, number] => { const n = at.get(id)!; return [n[3], n[4]]; }, way = [...r.path, ...(r.back ? r.path.slice(0, -1).reverse() : [])].map(spot), end = r.path.at(-1)!;
  // A zone is as high as the machines in it, with room for its name, and the map as high as what is on it.
  const areas = zones.map(([x, y, w, z, name]) => { const ys = nodes.filter((n) => n[3] >= x && n[3] <= x + w && n[4] >= y && n[4] <= y + z).map((n) => n[4]), from = Math.min(...ys) - (name ? 47 : 29); return { x, w, name, y: from, h: Math.max(...ys) + 45 - from }; }), top = Math.min(...nodes.map((n) => n[4] - 25), ...areas.map((a) => a.y - 2)), h = Math.max(...nodes.map((n) => n[4] + 40), ...areas.map((a) => a.y + a.h + 2)) - top;
  return <div ref={box}><div role="group" aria-label="Send a packet" className="mb-4 flex flex-wrap justify-center gap-1.5">{routes.map((x, i) => <button key={x.name} type="button" aria-pressed={i === pick} onClick={() => { setPick(i); setGo(go + 1); }} className={cx("inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-base font-medium transition-colors", i === pick ? "bg-brand text-on-brand" : "bg-sunken hover:bg-line")}>{i === pick && <Play aria-hidden className="size-4.5" />}{x.name}</button>)}</div>
    <Svg h={h} label={`${nodes.map((n) => n[1]).join(", ")}. ${routes.map((x) => `${x.name}: ${x.say}`).join(" ")}`}>
      <g transform={`translate(0 ${-top})`}>{areas.map(({ x, y, w, h: z, name }) => <g key={x}><rect x={x} y={y} width={w} height={z} rx={18} className="fill-brand-soft/50 stroke-brand-pale" strokeWidth={1.3} strokeDasharray="5 5" /><Txt x={x + 12} y={y + 17} size={11.5} bold className="fill-brand-strong">{name}</Txt></g>)}
      {links.map(([a, b, t]) => { const [x1, y1] = spot(a), [x2, y2] = spot(b), hot = on(a, b); return <g key={`${a}${b}`}><path d={`M${x1} ${y1}L${x2} ${y2}`} className={cx("transition-colors duration-300", hot ? (r.stop && r.path.slice(-2).includes(a) && r.path.slice(-2).includes(b) ? "stroke-danger" : "stroke-brand") : "stroke-line-strong")} strokeWidth={hot ? 2.6 : 1.4} />{t && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 5} fontSize={11} textAnchor="middle" className="fill-muted stroke-surface" strokeWidth={4} paintOrder="stroke">{t}</text>}</g>; })}
      {go > 0 && <Dot key={`${pick}-${go}`} points={way} times={2} className={r.stop ? "fill-danger" : "fill-gold-mark"} />}
      {nodes.map(([id, name, icon, x, y]) => { const hot = r.path.includes(id), bad = r.stop && id === end; return <g key={id}><rect x={x - 19} y={y - 19} width={38} height={38} rx={12} className={cx("transition-colors duration-300", bad ? "fill-danger-soft stroke-danger" : hot ? "fill-brand stroke-brand" : "fill-surface stroke-line-strong")} strokeWidth={1.4} /><Glyph name={icon} x={x} y={y} size={21} className={bad ? "text-danger" : hot ? "text-on-brand" : "text-muted"} /><text x={x} y={y + 33} fontSize={11.5} fontWeight={600} textAnchor="middle" className="fill-ink stroke-surface" strokeWidth={4} paintOrder="stroke">{name}</text>{bad && <path d={`M${x + 12} ${y - 24}l10 10m0-10-10 10`} className="stroke-danger" strokeWidth={3} strokeLinecap="round" />}</g>; })}</g>
    </Svg>
    <div aria-live="polite" className="mx-auto mt-4 grid max-w-[34rem] rounded-2xl bg-brand-soft px-5 py-3.5 text-base">{routes.map((x, i) => <p key={x.name} className={cx("[grid-area:1/1]", i !== pick && "invisible")}>{x.say}</p>)}</div></div>;
}

const WRAP: [layer: string, say: string][] = [
  ["Application", "Your browser writes a letter: GET /notes. It doesn’t know anything about cables."],
  ["Transport", "TCP puts it in an envelope with port numbers and a running number. Now it is a segment."],
  ["Internet", "IP puts that in a bigger envelope with two IP addresses: from and to. Now it is a packet."],
  ["Link", "The network card adds the MAC addresses for the next stop and a check at the end. Now it is a frame."],
  ["On the wire", "The frame travels as light, radio waves or electricity. At every router the outer envelope is taken off and a new one put on."],
  ["Link", "It has arrived. The card checks whether something broke on the way, and takes off the frame."],
  ["Internet", "IP sees: yes, this address is mine. It takes off its envelope."],
  ["Transport", "TCP looks at the port, 443, and hands the content to the program that listens there."],
  ["Application", "The web server reads GET /notes, and starts writing its answer. The same thing then happens in the other direction."],
];
/** A request being packed and unpacked. */
export function Envelope() {
  const [texts] = useState(() => WRAP.map((w) => w[1])), [box, p] = usePlay(texts), k = p.at < 0 ? 3 : p.at, deep = k > 4 ? 8 - k : Math.min(3, k), side = k < 4 ? "Your laptop" : k === 4 ? "On the way" : "The server";
  const part = (need: number, name: string, text: string, tone: string) => <div className={cx("overflow-hidden rounded-xl text-center transition-all duration-500", tone, deep >= need ? "max-w-32 flex-1 px-1.5 opacity-100" : "max-w-0 flex-[0] px-0 opacity-0")}><span className="block pt-2 text-sm font-semibold whitespace-nowrap">{name}</span><span className="block pb-2 font-mono text-[0.75rem] whitespace-nowrap">{text}</span></div>;
  return <div ref={box}><div className="mx-auto max-w-[34rem]"><p className="mb-3 flex justify-between text-base"><span className="font-semibold">{side}</span><span className="text-muted">{WRAP[k]![0]}{k !== 4 && " layer"}</span></p>
    <div className="flex items-stretch gap-1">{part(3, "Frame", "MAC", "bg-sunken")}{part(2, "IP", "2 IPs", "bg-gold-soft")}{part(1, "TCP", ":443", TONE[2]!)}<div className="min-w-24 flex-[2] rounded-xl bg-brand px-2 text-center text-on-brand"><span className="block pt-2 text-sm font-semibold">HTTP</span><span className="block pb-2 font-mono text-[0.75rem] whitespace-nowrap">GET /notes</span></div>{part(3, "Check", "FCS", "bg-sunken")}</div>
    <ol className="mt-4 grid grid-cols-4 gap-1.5 text-center text-sm">{["Application", "Transport", "Internet", "Link"].map((t, i) => <li key={t} className={cx("rounded-lg py-1.5 transition-colors duration-300", i === deep ? "bg-brand-soft font-semibold text-brand-strong" : "text-muted")}>{t}</li>)}</ol></div><Player texts={texts} p={p} /></div>;
}

/** Text as it goes over the line, with what each part means beside it. */
export const Lines = ({ title, rows }: { title?: string; rows: [string, string?][] }) => <div className="mx-auto max-w-3xl">{title && <p className="mb-3 font-semibold">{title}</p>}<ol className="overflow-hidden rounded-2xl border border-line">{rows.map(([code, say], i) => <li key={i} className="grid gap-x-5 border-t border-line px-4 py-2.5 transition-colors first:border-0 hover:bg-brand-soft sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] sm:px-5"><code className="font-mono text-[0.9375rem] font-medium break-words whitespace-pre-wrap text-brand-strong">{code || " "}</code>{say && <span className="text-base text-muted">{say}</span>}</li>)}</ol></div>;

/** Things that take time, under one clock. They grow when they come into view. */
export function Lanes({ max, unit, lanes }: { max: number; unit: string; lanes: { name: string; note?: string; blocks: [string, number, number, number][] }[] }) {
  const [run, setRun] = useState(0), box = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = box.current; if (!el || calm()) return; const see = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { see.disconnect(); setRun(1); } }, { threshold: 0.6 }); see.observe(el); return () => see.disconnect(); }, []);
  useEffect(() => { if (!run || calm()) return; const all = [...box.current!.querySelectorAll<HTMLElement>("[data-from]")].map((el) => el.animate([{ clipPath: "inset(0 100% 0 0 round 8px)" }, { clipPath: "inset(0 0 0 0 round 8px)" }], { delay: (Number(el.dataset.from) / max) * 3600, duration: Math.max(120, (Number(el.dataset.len) / max) * 3600), fill: "backwards", easing: "linear" })); return () => all.forEach((a) => a.cancel()); }, [run, max]);
  return <div ref={box} className="mx-auto max-w-3xl"><div className="space-y-5">{lanes.map((l) => <div key={l.name}><p className="mb-1.5 flex items-baseline justify-between gap-3 text-base"><span className="font-semibold">{l.name}</span>{l.note && <span className="num text-right text-sm text-muted">{l.note}</span>}</p><div className="space-y-1 rounded-xl bg-sunken p-1.5">{rowsOf(l.blocks).map((r, i) => <div key={i} className="relative h-8">{r.map(([t, from, len, tone], j) => <span key={j} data-from={from} data-len={len} className={cx("absolute inset-y-0 grid place-items-center overflow-hidden rounded-lg px-1 text-sm font-medium whitespace-nowrap", !fits(t, len / max, 650) ? "text-transparent!" : !fits(t, len / max, 290) && "max-sm:text-transparent!", tone === 4 ? "bg-brand text-on-brand" : tone === 3 ? "bg-danger-soft text-danger" : tone === 1 ? "bg-gold-soft text-gold" : tone === 2 ? TONE[2] : "bg-brand-pale text-ink")} style={{ left: `${(from / max) * 100}%`, width: `calc(${(len / max) * 100}% - 2px)` }}>{t}</span>)}</div>)}</div>{l.blocks.some(([t, , len]) => !fits(t, len / max, 290)) && <p className="mt-1 text-sm text-muted sm:hidden">{l.blocks.filter((b) => b[0]).map((b) => b[0]).join(", ")}</p>}</div>)}</div>
    <div className="mt-3 flex items-center justify-between text-sm text-muted"><span className="num">0 {unit}</span><button type="button" onClick={() => setRun(run + 1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-medium text-brand-strong hover:bg-brand-soft"><RefreshCw className="size-4.5" />Play again</button><span className="num">{max} {unit}</span></div></div>;
}
/** Whether a block has room for its word. Where it doesn't on a phone, the words stand under the lane. */
const fits = (t: string, share: number, width: number) => t.length * 7.4 + 8 <= share * width;
/** Blocks that overlap in time go under each other. */
const rowsOf = (blocks: [string, number, number, number][]) => { const rows: (typeof blocks)[] = []; for (const b of blocks) { const free = rows.find((r) => { const last = r.at(-1)!; return last[1] + last[2] <= b[1] + 1e-6; }); if (free) free.push(b); else rows.push([b]); } return rows; };

const Slide = ({ name, value, show, min, max, step = 1, set }: { name: string; value: number; show: string; min: number; max: number; step?: number; set: (n: number) => void }) => <label className="block"><span className="flex justify-between text-base"><span className="font-medium">{name}</span><span className="num font-semibold text-brand-strong">{show}</span></span><input type="range" min={min} max={max} step={step} value={value} aria-valuetext={show} onChange={(e) => set(Number(e.target.value))} className="mt-1 h-11 w-full accent-[var(--brand)]" /></label>;
/** Delay against speed: which of the two makes a page slow? */
export function Speed() {
  const [trip, setTrip] = useState(100), [mbps, setMbps] = useState(50), SETS = [["One film, 500 MB", 1, 500_000], ["60 small files, 20 KB each, one by one", 60, 20]] as const, say = (s: number) => (s < 1 ? `${Math.round(s * 1000)} ms` : s < 100 ? `${s.toFixed(1)} s` : `${(s / 60).toFixed(1)} min`);
  return <div className="mx-auto max-w-xl"><div className="grid gap-x-8 gap-y-2 sm:grid-cols-2"><Slide name="Latency, there and back" value={trip} show={`${trip} ms`} min={10} max={400} step={10} set={setTrip} /><Slide name="Bandwidth" value={mbps} show={`${mbps} Mbps`} min={5} max={500} step={5} set={setMbps} /></div>
    <ul className="mt-4 space-y-3">{SETS.map(([name, files, kb]) => { const all = loadTime(files, kb, trip, mbps), wait = (files * trip) / 1000; return <li key={name} className="rounded-2xl bg-sunken p-4"><p className="flex items-baseline justify-between gap-3"><span className="font-medium">{name}</span><span className="num text-xl font-semibold whitespace-nowrap">{say(all)}</span></p><span className="mt-2.5 flex h-4 overflow-hidden rounded-full bg-line"><span className="bg-gold-mark transition-[width] duration-200" style={{ width: `${(wait / all) * 100}%` }} /><span className="flex-1 bg-brand" /></span></li>; })}</ul>
    <p className="mt-3 flex flex-wrap justify-center gap-x-6 text-base"><span className="flex items-center gap-2"><span aria-hidden className="size-3.5 rounded bg-gold-mark" />waiting (latency)</span><span className="flex items-center gap-2"><span aria-hidden className="size-3.5 rounded bg-brand" />carrying (bandwidth)</span></p></div>;
}

/** An address as 32 switches, cut into network and device wherever the reader likes. */
export function Subnet({ ip: first = "192.168.10.37", prefix: start = 24 }: { ip?: string; prefix?: number }) {
  const [ip, setIp] = useState(first), [prefix, setPrefix] = useState(start), s = subnet(ip, prefix);
  return <div className="mx-auto max-w-2xl"><div className="grid gap-x-8 gap-y-3 sm:grid-cols-2"><label className="block"><span className="font-medium">IP address</span><input value={ip} onChange={(e) => setIp(e.target.value)} inputMode="decimal" maxLength={15} aria-invalid={!s} className="field mt-1 font-mono" /></label><Slide name="Network part" value={prefix} show={`/${prefix}`} min={8} max={32} set={setPrefix} /></div>
    {s ? <><div className="mt-5 flex flex-wrap justify-center gap-x-3 gap-y-2" aria-hidden>{[0, 1, 2, 3].map((o) => <div key={o} className="text-center"><div className="flex gap-0.5">{[...s.bits.slice(o * 8, o * 8 + 8)].map((b, i) => <span key={i} className={cx("num grid h-8 w-4 place-items-center rounded-[5px] font-mono text-sm transition-colors duration-300 sm:w-4.5", o * 8 + i < prefix ? "bg-brand text-on-brand" : "bg-gold-soft text-gold")}>{b}</span>)}</div><span className="num mt-1 block font-mono text-sm text-muted">{ip.trim().split(".")[o]}</span></div>)}</div>
      <p className="mt-3 flex flex-wrap justify-center gap-x-6 text-base"><span className="text-brand-strong">{prefix} bits: the network</span><span className="text-gold">{32 - prefix} bits: the device</span></p>
      <dl aria-live="polite" className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">{[["Subnet mask", s.mask], ["Network address", s.network], ["Broadcast", s.broadcast], ["First device", s.from], ["Last device", s.to], ["Devices", s.hosts.toLocaleString("en-IN")]].map(([a, b]) => <div key={a} className="rounded-xl bg-sunken px-3 py-2.5"><dt className="text-sm text-muted">{a}</dt><dd className="num font-mono text-[0.9375rem] font-semibold break-words">{b}</dd></div>)}</dl></> : <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-danger">That is no IPv4 address. It needs four numbers from 0 to 255, such as 192.168.1.10.</p>}</div>;
}

/** Steps in the wrong order, to be tapped in the right one. The shuffle is the same for everyone, so the server can draw it too. */
export function Order({ items }: Items<string[]>) {
  const [done, setDone] = useState(0), [bad, setBad] = useState(-1), n = items.length, jump = [5, 3, 7, 2].find((k) => k < n && gcd(k, n) === 1) ?? 1, mix = items.map((_, i) => (i * jump + 2) % n);
  return <div className="mx-auto max-w-xl"><p className="mb-3 text-base text-muted" aria-live="polite">{done === n ? "All in the right order. Well done!" : bad >= 0 ? "Not yet. What has to happen before that?" : `Tap what happens ${done ? "next" : "first"}.`}</p>
    <ul className="space-y-2">{mix.map((i) => <li key={i}><button type="button" disabled={i < done} onClick={() => { if (i === done) { setDone(done + 1); setBad(-1); } else setBad(i); }} className={cx("flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-base transition-colors", i < done ? "border-brand bg-brand-soft" : i === bad ? "border-danger bg-danger-soft" : "border-line-strong bg-surface hover:border-brand")}><span className={cx("num grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold", i < done ? "bg-brand text-on-brand" : "bg-sunken text-muted")}>{i < done ? i + 1 : "?"}</span>{items[i]}</button></li>)}</ul>
    {done > 0 && <button type="button" onClick={() => { setDone(0); setBad(-1); }} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-medium text-brand-strong hover:bg-brand-soft"><RefreshCw className="size-4.5" />Start again</button>}</div>;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** How many segments TCP dares to send at once, round after round. */
const ROUNDS = [1, 2, 4, 8, 16, 17, 18, 19, 20, 10, 11, 12, 13, 14, 15, 16];
export function Window() {
  const x = (i: number) => 36 + i * 20, y = (n: number) => 170 - n * 7, d = ROUNDS.map((n, i) => `${i ? "L" : "M"}${x(i)} ${y(n)}`).join("");
  return <Svg h={212} label="The number of segments sent at once: 1, 2, 4, 8, 16, then slowly up to 20. There a packet is lost, it falls to 10, and climbs slowly again."><path d="M30 14V170H348" fill="none" className="stroke-line-strong" strokeWidth={1.3} />
    <path d={`${d}L${x(15)} 170L36 170Z`} className="fill-brand-soft" /><path d={d} fill="none" className="stroke-brand" strokeWidth={2.6} strokeLinejoin="round" />{ROUNDS.map((n, i) => <circle key={i} cx={x(i)} cy={y(n)} r={i === 8 ? 5.5 : 3.2} className={i === 8 ? "fill-danger" : "fill-brand"} />)}
    <Dot points={ROUNDS.map((n, i): [number, number] => [x(i), y(n)])} times={4} ms={7000} className="fill-gold-mark" />
    <Txt x={72} y={78} middle size={11.5} bold className="fill-brand-strong">doubling</Txt><Txt x={118} y={36} middle size={11.5} bold>+1 each round</Txt><Txt x={206} y={22} size={11.5} bold className="fill-danger">lost!</Txt><Txt x={274} y={108} middle size={11.5} bold>half, then +1</Txt><Txt x={190} y={194} middle size={11.5} className="fill-muted">round trips</Txt><Txt x={4} y={10} size={11.5} className="fill-muted">segments at once</Txt></Svg>;
}

