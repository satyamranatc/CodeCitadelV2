"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { branchPath, lookAt, planOfMap, SHEET, showAt, toldBy, type Lesson, type MapNode, type Show, type Stroke } from "@/lib/board";
import type { Box, Classroom } from "@/lib/classroom";
import type { FingerCheck } from "@/lib/companion";
import { RUNS, readGiven, shuffled } from "@/lib/dsa/play";
import type { Given } from "@/lib/dsa/steps";
import { planOfGraph, SIZE, W } from "@/lib/graph-plan";
import { labOf } from "@/lib/lab";
import type { LabModel, LabState } from "./aethria-lab";
import type { Grip, Thing } from "./aethria-reach";
import type { Room } from "./aethria-room";
import type { SightEngine } from "./aethria-sight";
import { CodeView } from "./code-view";
import { FingerCard } from "./companion-play";
import { Picture, roomFor } from "./dsa/picture";
import { ArrowLeft, ArrowRight, RefreshCw, X } from "./icons";
import { Button, cx } from "./ui";

/** The drawings of our notes are many, so they are fetched when the first one is shown. */
const Art = dynamic(() => import("./notes-art").then((m) => m.Art), { ssr: false, loading: () => null });
const CHIP = "pointer-events-auto inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface/95 px-3.5 text-sm font-medium whitespace-nowrap text-ink shadow-sm hover:border-brand [&_svg]:size-4";
type Target = RefObject<(() => { x: number; y: number } | null) | null>;

interface Hold { /** The thing under this place, or null for the empty board. */ find?: (x: number, y: number) => string | null; drag: (what: string | null, dx: number, dy: number) => void; zoom: (by: number, x: number, y: number) => void }
/** Fingers on the glass, the mouse and hands in the air all move things on the board in the same way. `x` and `y` are counted from the corner of `ref`. */
function useHold(ref: RefObject<HTMLElement | SVGSVGElement | null>, room: RefObject<Room | null>, hold: Hold) {
  const call = useRef(hold); useEffect(() => { call.current = hold; });
  useEffect(() => {
    const el = ref.current as HTMLElement | null, stage = room.current?.stage; if (!el) return; const down = new Map<number, { x: number; y: number; what: string | null; moved: number }>(); let apart = 0, dragged = false;
    const at = (x: number, y: number) => { const r = el.getBoundingClientRect(); return { x: x - r.left, y: y - r.top, in: x > r.left && x < r.right && y > r.top && y < r.bottom }; }, gap = () => { const [a, b] = down.values(); return a && b ? { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : null; };
    const start = (id: number, x: number, y: number) => { const p = at(x, y); down.set(id, { x: p.x, y: p.y, what: call.current.find?.(p.x, p.y) ?? null, moved: 0 }); apart = gap()?.d ?? 0; }, go = (id: number, x: number, y: number) => {
      const f = down.get(id); if (!f) return; const p = at(x, y), dx = p.x - f.x, dy = p.y - f.y; f.moved += Math.hypot(dx, dy); if (down.size > 1) { f.x = p.x; f.y = p.y; const g = gap()!; if (apart) call.current.zoom(g.d / apart, g.x, g.y); apart = g.d; dragged = true; return; } if (f.moved < 7) return; dragged = true; f.x = p.x; f.y = p.y; call.current.drag(f.what, dx, dy);
    }, end = (id: number) => { down.delete(id); apart = gap()?.d ?? 0; };
    const pd = (e: PointerEvent) => { if (e.button) return; dragged = false; start(e.pointerId, e.clientX, e.clientY); }, pm = (e: PointerEvent) => { if (!down.has(e.pointerId)) return; go(e.pointerId, e.clientX, e.clientY); if (dragged && !el.hasPointerCapture(e.pointerId)) try { el.setPointerCapture(e.pointerId); } catch { /* It has gone already. */ } }, pu = (e: PointerEvent) => end(e.pointerId), wheel = (e: WheelEvent) => { e.preventDefault(); const p = at(e.clientX, e.clientY); call.current.zoom(Math.exp(-e.deltaY * 0.0014), p.x, p.y); };
    // A drag that ends on a button isn't a press.
    const click = (e: MouseEvent) => { if (dragged && e.isTrusted) { e.stopPropagation(); e.preventDefault(); dragged = false; } };
    el.addEventListener("pointerdown", pd); el.addEventListener("pointermove", pm); el.addEventListener("pointerup", pu); el.addEventListener("pointercancel", pu); el.addEventListener("wheel", wheel, { passive: false }); el.addEventListener("click", click, true);
    const key = (g: Grip) => 100_000 + g.id, thing: Thing = { rank: 1, near: (g) => (!g.touch && at(g.x, g.y).in ? 5 : null), take: (g) => { start(key(g), g.x, g.y); room.current?.stage.chime("pop"); }, move: (g) => go(key(g), g.x, g.y), two: (a, b) => { go(key(a), a.x, a.y); go(key(b), b.x, b.y); }, let: (g) => end(key(g)) }, off = stage?.offer(thing);
    return () => { el.removeEventListener("pointerdown", pd); el.removeEventListener("pointermove", pm); el.removeEventListener("pointerup", pu); el.removeEventListener("pointercancel", pu); el.removeEventListener("wheel", wheel); el.removeEventListener("click", click, true); off?.(); };
  }, [ref, room]);
}

/* ---- A mind map. It grows as it is told, and looks closely at the branch that is talked about. ---- */
const TONES = [["#4f46e5", "#eef0ff", "#312e81"], ["#0e8fc4", "#e3f5fd", "#0b4f6e"], ["#c2410c", "#fff1e6", "#7c2d12"], ["#0f9d76", "#e2f8f0", "#0b5b45"], ["#b8379b", "#fdebf8", "#701f5f"], ["#a16207", "#fdf4d9", "#6b430a"], ["#6d28d9", "#f3ecff", "#4c1d95"], ["#475569", "#eef2f7", "#1e293b"]] as const;
interface MapProps { nodes: MapNode[]; seen: Set<string>; focus?: string; w: number; h: number; room: RefObject<Room | null>; targetRef: Target; pick: (n: MapNode) => void }
function MapShow({ nodes, seen, focus, w, h, room, targetRef, pick }: MapProps) {
  const svg = useRef<SVGSVGElement>(null), plan = useMemo(() => planOfMap(nodes, w < 520 || w < h * 1.25), [nodes, w, h]), [moved, setMoved] = useState(new Map<string, { x: number; y: number }>()), [own, setOwn] = useState<{ x: number; y: number; k: number; for: string } | null>(null);
  const key = `${focus}|${seen.size}|${w}|${h}|${plan.tall}`, eye = own?.for === key ? own : lookAt(plan, moved, focus, seen, w, h), pos = (id: string) => { const b = plan.boxes.find((x) => x.id === id)!; return { ...b, ...(moved.get(id) ?? {}) }; };
  const toMap = (x: number, y: number) => ({ x: (x - w / 2) / eye.k + eye.x, y: (y - h / 2) / eye.k + eye.y });
  useHold(svg, room, {
    find: (x, y) => { const p = toMap(x, y); return plan.boxes.find((b) => { const q = pos(b.id); return seen.has(b.id) && Math.abs(q.x - p.x) < b.w / 2 + 6 && Math.abs(q.y - p.y) < b.h / 2 + 6; })?.id ?? null; },
    // A branch takes along what hangs on it.
    drag: (id, dx, dy) => { if (!id) { setOwn({ x: eye.x - dx / eye.k, y: eye.y - dy / eye.k, k: eye.k, for: key }); return; } if (own?.for !== key) setOwn({ ...eye, for: key }); setMoved((m) => { const next = new Map(m); for (const b of plan.boxes) if (b.id === id || b.to === id) { const q = m.get(b.id) ?? b; next.set(b.id, { x: q.x + dx / eye.k, y: q.y + dy / eye.k }); } return next; }); },
    zoom: (by, x, y) => { const k = Math.min(2.4, Math.max(0.25, eye.k * by)), p = toMap(x, y); setOwn({ k, x: p.x - (x - w / 2) / k, y: p.y - (y - h / 2) / k, for: key }); },
  });
  useEffect(() => { targetRef.current = () => { const r = svg.current?.getBoundingClientRect(), id = focus && focus !== "all" ? focus : plan.boxes[0]!.id; if (!r) return null; const b = pos(id); return { x: r.left + w / 2 + (b.x - eye.x) * eye.k, y: r.top + h / 2 + (b.y - eye.y) * eye.k }; }; return () => { targetRef.current = null; }; });
  const order = plan.boxes.filter((b) => seen.has(b.id)), calm = own?.for === key;
  return (
    <svg ref={svg} width={w} height={h} role="group" aria-label={`Mind map of ${nodes[0]?.label}`} className="block touch-none cursor-grab active:cursor-grabbing">
      <g style={{ transform: `translate(${w / 2}px, ${h / 2}px) scale(${eye.k}) translate(${-eye.x}px, ${-eye.y}px)`, transition: calm ? undefined : "transform 900ms cubic-bezier(0.3, 0.7, 0.2, 1)" }}>
        {order.filter((b) => b.to).map((b, i) => { const a = pos(b.to!), z = pos(b.id); return <path key={b.id} d={branchPath(a, z, plan.tall)} fill="none" stroke={TONES[b.branch % 8]![0]} strokeWidth={b.level === 1 ? 3.4 : 2} strokeLinecap="round" pathLength={1} strokeDasharray="1" opacity={0.75} style={{ animationDelay: `${Math.min(8, i) * 90}ms` }} className="animate-[ink_600ms_ease-out_backwards]" />; })}
        {order.map((b, i) => {
          const p = pos(b.id), [line, soft, ink] = TONES[b.branch % 8]!, on = b.id === focus, top = b.level === 0, lh = b.size * 1.25, node = nodes.find((n) => n.id === b.id)!;
          return <g key={b.id} style={{ transform: `translate(${p.x}px, ${p.y}px)` }}><g data-air role="button" tabIndex={0} aria-label={node.label} onClick={() => pick(node)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(node); } }} style={{ animationDelay: `${Math.min(8, i) * 90 + 160}ms` }} className="animate-[bloom_480ms_cubic-bezier(0.2,0.8,0.2,1)_backwards] cursor-pointer outline-none [&:focus-visible>rect]:stroke-[4]">
            <rect x={-b.w / 2} y={-b.h / 2} width={b.w} height={b.h} rx={top ? b.h / 2.4 : 14} fill={top ? "#4f46e5" : on ? line : soft} stroke={top ? "#4f46e5" : line} strokeWidth={b.level === 2 ? 1.2 : 2} className="transition-[fill] duration-300" />
            {b.lines.map((l, k) => <text key={k} textAnchor="middle" y={(k - (b.lines.length - 1) / 2) * lh + b.size * 0.35} fontSize={b.size} fontWeight={b.level === 2 ? 500 : 650} fill={top || on ? "#ffffff" : ink}>{l}</text>)}
          </g></g>;
        })}
      </g>
    </svg>
  );
}

/** Anything that is drawn on a fixed sheet: it fills the board, and can be moved and made larger. */
function Sheet({ w, h, sw, sh, look, room, label, children }: { /** What is talked about. A small board looks at it closely. */ look?: { x: number; y: number }; w: number; h: number; sw: number; sh: number; room: RefObject<Room | null>; label: string; children: ReactNode }) {
  const svg = useRef<SVGSVGElement>(null), [eye, setEye] = useState({ x: 0, y: 0, k: 1 }), all = Math.min((w - 20) / sw, (h - 16) / sh, 1.7), close = Boolean(look) && all < 0.8, fit = close ? Math.min(1, (w - 20) / sw) : all, c = close ? { x: (w - 20) / fit >= sw ? sw / 2 : look!.x, y: Math.min(sh - h / fit / 2 + 8, Math.max(h / fit / 2 - 8, look!.y)) } : { x: sw / 2, y: sh / 2 };
  useHold(svg, room, { drag: (_, dx, dy) => setEye((e) => ({ ...e, x: e.x + dx, y: e.y + dy })), zoom: (by, x, y) => setEye((e) => { const k = Math.min(4, Math.max(0.6, e.k * by)), f = k / e.k; return { k, x: x - w / 2 - (x - w / 2 - e.x) * f, y: y - h / 2 - (y - h / 2 - e.y) * f }; }) });
  return <svg ref={svg} width={w} height={h} role="img" aria-label={label} className="block touch-none cursor-grab active:cursor-grabbing"><g style={{ transform: `translate(${w / 2 + eye.x}px, ${h / 2 + eye.y}px) scale(${fit * eye.k}) translate(${-c.x}px, ${-c.y}px)`, transition: eye.k === 1 && !eye.x && !eye.y ? "transform 800ms cubic-bezier(0.3, 0.7, 0.2, 1)" : undefined }}>{children}</g></svg>;
}
const BOX = { first: "fill-brand", middle: "fill-brand-soft stroke-brand-pale", last: "fill-gold-soft stroke-gold-mark" };
/** A diagram, one box and one arrow after the other. */
function FlowShow({ show, focus, w, h, room }: { focus?: string; show: Extract<Show, { kind: "flow" }>; w: number; h: number; room: RefObject<Room | null> }) {
  const g = useMemo(() => planOfGraph({ nodes: show.nodes, links: show.links }), [show]), here = g.boxes.find((b) => focus === `s${b.i}`) ?? g.boxes[0]!, when = (i: number) => ({ animationDelay: `${i * 380}ms` });
  return <Sheet {...{ w, h, room }} look={{ x: here.x + here.w / 2, y: here.y + here.h / 2 }} sw={W} sh={g.high} label={g.says}>
    {g.arrows.map((a, i) => <g key={i} fill="none" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={a.back ? "stroke-gold-mark" : "stroke-brand"}><path d={a.d} pathLength={1} strokeDasharray="1" style={when(i + 1)} className="animate-[ink_500ms_ease-out_backwards]" /><path d={a.tip} style={when(i + 2)} className="animate-[fade_200ms_backwards]" /></g>)}
    {g.boxes.map((b, i) => <g key={i} style={{ ...when(i), transformOrigin: `${b.x + b.w / 2}px ${b.y + b.h / 2}px` }} opacity={focus?.startsWith("s") && focus !== `s${b.i}` ? 0.5 : 1} className="animate-[bloom_440ms_cubic-bezier(0.2,0.8,0.2,1)_backwards] transition-opacity duration-300"><rect x={b.x} y={b.y} width={b.w} height={b.h} rx={12} className={cx(BOX[b.kind], "transition-[stroke-width,stroke] duration-300", focus === `s${b.i}` && "stroke-ink")} strokeWidth={focus === `s${b.i}` ? 3.2 : 1.2} />{b.lines.map((l, k) => <text key={k} x={l.x} y={l.y} textAnchor="middle" fontSize={SIZE} fontWeight={600} className={b.kind === "first" ? "fill-on-brand" : "fill-ink"}>{l.text}</text>)}</g>)}
    {g.labels.map((l, i) => <g key={i} style={when(i + 2)} className="animate-[fade_300ms_backwards]"><rect x={l.x - l.w / 2} y={l.y - 9} width={l.w} height={18} rx={9} className="fill-surface" /><text x={l.x} y={l.y + 3.8} textAnchor="middle" fontSize={11} className="fill-muted">{l.text}</text></g>)}
  </Sheet>;
}
const INK = ["var(--ink)", "#4f46e5", "#0e8fc4", "#c98a12", "#d6409f"];
/** A picture drawn line by line, the way a teacher draws at the board. */
function DrawShow({ strokes, w, h, room }: { strokes: Stroke[]; w: number; h: number; room: RefObject<Room | null> }) {
  const S = 5, one = (s: Stroke, i: number) => {
    const c = INK[s.tone ?? 0] ?? INK[0]!, style = { animationDelay: `${i * 420}ms` }, line = { fill: "none", stroke: c, strokeWidth: 3.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, pathLength: 1, strokeDasharray: "1", style, className: "animate-[ink_560ms_ease-in-out_backwards]" };
    if (s.t === "words") return <text key={i} x={s.at[0] * S} y={s.at[1] * S} textAnchor="middle" fontSize={s.big ? 23 : 16} fontWeight={s.big ? 700 : 550} fill={c} stroke="var(--surface)" strokeWidth={5} paintOrder="stroke" style={style} className="animate-[fade_380ms_backwards]">{s.text}</text>;
    if (s.t === "circle") return <g key={i}>{s.fill && <circle cx={s.at[0] * S} cy={s.at[1] * S} r={s.r * S} fill={c} opacity={0.14} style={style} className="animate-[fade_600ms_backwards]" />}<circle cx={s.at[0] * S} cy={s.at[1] * S} r={s.r * S} {...line} /></g>;
    if (s.t === "box") return <g key={i}>{s.fill && <rect x={s.at[0] * S} y={s.at[1] * S} width={s.w * S} height={s.h * S} rx={9} fill={c} opacity={0.14} style={style} className="animate-[fade_600ms_backwards]" />}<rect x={s.at[0] * S} y={s.at[1] * S} width={s.w * S} height={s.h * S} rx={9} {...line} /></g>;
    if (s.t === "path") return <path key={i} d={`M${s.points.map((p) => p.map((x) => x * S).join(" ")).join("L")}${s.close ? "Z" : ""}`} {...line} />;
    const [x1, y1, x2, y2] = [...s.a, ...s.b].map((x) => x * S) as [number, number, number, number], a = Math.atan2(y2 - y1, x2 - x1), tip = [a + 2.6, a - 2.6].map((k) => `${x2 + Math.cos(k) * 11} ${y2 + Math.sin(k) * 11}`); return <g key={i}><path d={`M${x1} ${y1}L${x2} ${y2}`} {...line} />{s.t === "arrow" && <path d={`M${tip[0]}L${x2} ${y2}L${tip[1]}`} {...line} style={{ animationDelay: `${i * 420 + 360}ms` }} />}</g>;
  };
  return <Sheet {...{ w, h, room }} sw={SHEET.w * S} sh={SHEET.h * S} label={strokes.flatMap((s) => (s.t === "words" ? s.text : [])).join(", ") || "A drawing"}>{strokes.map(one)}</Sheet>;
}

/** A page of the notes on the board. It scrolls with a finger, and with a pinch in the air. */
function Page({ room, high = 0, children }: { /** How high a drawing may be, so that it is seen at once. */ high?: number; room: RefObject<Room | null>; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = box.current, off = room.current?.stage.offer({ rank: 2, near: (g) => { const r = el!.getBoundingClientRect(); return !g.touch && g.x > r.left && g.x < r.right && g.y > r.top && g.y < r.bottom ? 5 : null; }, take: (g) => { el!.dataset.y = `${g.y}`; }, move: (g) => { el!.scrollTop -= g.y - Number(el!.dataset.y); el!.dataset.y = `${g.y}`; }, let: () => {} }); return off; }, [room]);
  return <div ref={box} className="grid size-full overflow-y-auto overscroll-contain px-3 py-3 [scrollbar-width:thin] sm:px-6"><div style={high ? ({ "--high": `${Math.max(240, high)}px` } as CSSProperties) : undefined} className={cx("m-auto w-full max-w-3xl", high && "[&_svg]:mx-auto [&_svg]:max-h-[var(--high)]")}><div className="animate-[bloom_480ms_cubic-bezier(0.2,0.8,0.2,1)_backwards]">{children}</div></div></div>;
}

/* ---- A model in 3D. The room draws it in the empty board, and this is only what stands around it. ---- */
const Chip = ({ words, act, children }: { words: string; act: () => void; children?: ReactNode }) => <button type="button" onClick={act} className={CHIP}>{children}{words}</button>;
interface ModelProps { /** The buttons stand beside it, on a board that is wide and low. */ side: boolean; labRef: RefObject<LabModel | null>; id: string; focus?: string; apart?: boolean; box: Box; room: RefObject<Room | null>; targetRef: Target; told: (words: string) => void; other: (id: string) => void }
function ModelShow({ side, labRef: model, id, focus, apart, box, room, targetRef, told, other }: ModelProps) {
  const lab = labOf(id)!, tag = useRef<HTMLParagraphElement>(null), [state, setState] = useState<LabState | null>(null), [own, setOwn] = useState<{ for: string; open: boolean } | null>(null), key = `${focus}|${apart}`, open = own?.for === key ? own.open : Boolean(apart), setOpen = (o: boolean) => setOwn({ for: key, open: o }), call = useRef(told); useEffect(() => { call.current = told; });
  useEffect(() => { let over = false; void import("./aethria-lab").then(({ makeLab }) => { const stage = room.current?.stage; if (over || !stage) return; model.current = makeLab(stage, lab, tag.current, setState); setState(model.current.state()); }); return () => { over = true; model.current?.dispose(); model.current = null; }; }, [lab, room, model]);
  // The words of the task stand above it.
  const tight = !side && box.h < 190, head = lab.build && !state?.built && !tight ? (side ? 30 : 40) : 0; useEffect(() => { model.current?.box({ ...box, y: box.y + head, h: box.h - head }); }, [box, head, state === null]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (state === null) return; model.current?.focus(focus ?? null, apart); }, [focus, apart, state === null]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { targetRef.current = () => model.current?.where(focus ?? "all") ?? null; return () => { targetRef.current = null; }; }, [targetRef, focus, model]);
  const asked = state?.asked ?? 0, part = state?.part, built = state?.built ?? false, on = state?.on ?? false, wrong = state?.wrong ?? false;
  useEffect(() => { if (asked && part && lab.parts[part]) call.current(`${lab.parts[part].name}. ${lab.parts[part].note}`); }, [asked]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (built && lab.build) call.current(lab.build.done); }, [built, lab]);
  useEffect(() => { if (on && lab.build?.switch) call.current("It glows! The electrons go all the way round, again and again."); }, [on, lab]);
  const counts = lab.counts?.(state?.size ?? 1), left = lab.build ? lab.build.loose.length - (state?.placed ?? 0) : 0;
  return <>
    <p ref={tag} aria-live="polite" className="pointer-events-none fixed top-0 left-0 z-10 rounded-full bg-ink px-3 py-1 text-sm font-semibold whitespace-nowrap text-surface opacity-0 transition-opacity duration-200" />
    {counts && <dl className="pointer-events-none absolute top-2 left-3 grid gap-1">{counts.map(([a, b]) => <div key={a} className="flex items-baseline gap-2 rounded-lg bg-surface/90 px-2.5 py-1 shadow-sm"><dt className="text-sm text-muted">{a}</dt><dd className="num font-semibold">{b}</dd></div>)}</dl>}
    {lab.build && !built && <p role="status" className={cx("pointer-events-none absolute inset-x-3 top-2 mx-auto w-fit max-w-md rounded-xl px-3 py-1.5 text-center text-sm font-medium shadow-sm", wrong ? "bg-warn-soft text-warn" : "bg-surface/95")}>{wrong ? lab.build.wrong : tight ? "" : lab.build.task} <span className="num whitespace-nowrap text-muted">{state?.placed ?? 0} of {lab.build.loose.length}</span></p>}
    <div className={cx("pointer-events-none absolute flex gap-2 [scrollbar-width:none]", side ? "inset-y-0 right-1 overflow-y-auto py-1" : "inset-x-0 bottom-1 overflow-x-auto px-3 pb-1")}><span className={cx("m-auto flex gap-2", side && "flex-col items-end")}>
      {lab.more?.filter((m) => m !== id).map((m) => <Chip key={m} words={labOf(m)!.title.split(",")[0]!.replace("The ", "")} act={() => other(m)} />)}
      {lab.pieces.some((p) => p.apart) && <Chip words={open ? "Put it together" : "Take it apart"} act={() => { model.current?.open(!open); setOpen(!open); }} />}
      {lab.build && (left > 0 ? <Chip words="Place one for me" act={() => model.current?.help()} /> : lab.build.switch && <Chip words={on ? "Switch it off" : "Switch it on"} act={() => model.current?.help()} />)}
      <Chip words="Start again" act={() => { model.current?.again(); setOpen(false); }}><RefreshCw aria-hidden /></Chip></span></div>
  </>;
}

export interface BoardProps {
  lesson: Lesson; at: number; playing: boolean; caption: string; laid: Classroom; sight: SightEngine | null; room: RefObject<Room | null>; targetRef: Target; labRef: RefObject<LabModel | null>; /** Over, so the question comes. */ ended: boolean;
  go: (n: number) => void; picked: (i: number) => void; pick: (n: MapNode) => void; told: (words: string) => void; numbers: (g: Given) => void; other: (labId: string) => void; close: () => void; corner: (() => void) | null; back: (() => void) | null;
}
/** The board itself: what is shown now, what Aethria says about it, and nothing else. */
export function CompanionBoard({ lesson, at, caption, laid, sight, room, targetRef, labRef, ended, go, picked, pick, told, numbers, other, close, corner, back }: BoardProps) {
  const { board: b, wide } = laid, short = b.h < 340, side = short && b.w > 520, HEAD = short ? 44 : 48, show = showAt(lesson, at), beat = lesson.beats[at]!, seen = useMemo(() => toldBy(lesson, at), [lesson, at]), foot = useRef<HTMLDivElement>(null), [low, setLow] = useState(64), check: FingerCheck | null = ended ? lesson.check ?? null : null;
  useEffect(() => { const el = foot.current; if (!el) return; const o = new ResizeObserver(() => setLow(el.offsetHeight)); o.observe(el); return () => o.disconnect(); }, []);
  // The room for the picture stays the same while the words below it change, so nothing jumps.
  const [most, setMost] = useState(64); if (low > most && low < b.h * 0.42) setMost(low); const w = Math.round(b.w), h = Math.max(120, Math.round(b.h - HEAD - Math.max(low, Math.min(most, b.h * 0.34)))), model = show?.kind === "model", inner = useMemo<Box>(() => ({ x: b.x, y: b.y + HEAD, w: b.w - (side ? 130 : 0), h: h - (side ? 0 : 46) }), [b.x, b.y, b.w, h, side, HEAD]);
  const area = useRef<HTMLDivElement>(null), middle = useCallback(() => { const r = area.current?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }, []); useEffect(() => { if (show?.kind !== "map" && show?.kind !== "model") { targetRef.current = middle; return () => { targetRef.current = null; }; } }, [show, middle, targetRef]);
  const run = show?.kind === "run" ? show : null, given = run ? run.given ?? run.toy.start : null, steps = run && given ? RUNS[run.toy.slug]!(given) : null, step = steps?.[Math.min(beat.step ?? 0, steps.length - 1)];
  return (
    <section aria-label={lesson.title} data-board data-airs style={{ left: b.x, top: b.y, width: b.w, height: b.h }} className={cx("absolute z-[5] flex flex-col overflow-hidden rounded-3xl border border-line shadow-sm transition-[left,top,width,height] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]", model ? "pointer-events-none bg-transparent" : "pointer-events-auto bg-surface")}>
      <header style={{ height: HEAD }} className={cx("pointer-events-auto flex shrink-0 items-center gap-1 border-b border-line pr-1 pl-4", model && "bg-surface")}>
        {back && <button type="button" onClick={back} aria-label="Back to the lesson before" title="Back to the lesson before" className="-ml-2.5 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken"><ArrowLeft className="size-5" /></button>}
        <h2 className="min-w-0 flex-1 truncate text-base! font-semibold sm:text-lg!">{lesson.title}</h2>
        {lesson.from?.path && <a href={lesson.from.path} target="_blank" rel="noopener" className="grid min-h-11 shrink-0 place-items-center rounded-full px-3 text-sm font-medium text-brand-strong underline-offset-4 hover:underline"><span className="sm:hidden">Notes</span><span className="max-sm:hidden">{lesson.from.name}</span></a>}
        {corner && <button type="button" onClick={corner} title="Move me to another corner" className="grid min-h-11 shrink-0 place-items-center rounded-full px-3 text-sm font-medium text-muted hover:bg-sunken max-sm:hidden">Move me</button>}
        <button type="button" onClick={close} aria-label="Close the board" title="Close the board" className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken"><X className="size-5" /></button>
      </header>
      <div ref={area} style={{ height: h }} className="relative shrink-0 overflow-hidden">
        {check ? <div className="grid size-full overflow-y-auto p-3"><div className="m-auto w-full max-w-xl"><FingerCard key={check.question} check={check} sight={sight} onPick={picked} /></div></div>
          : show?.kind === "map" ? <MapShow key={show.nodes.map((n) => n.id + n.label).join().slice(0, 80)} nodes={show.nodes} {...{ seen, w, h, room, targetRef, pick }} focus={beat.focus} />
          : show?.kind === "flow" ? <FlowShow key={show.nodes.join()} {...{ show, w, h, room }} focus={beat.focus} /> : show?.kind === "draw" ? <DrawShow key={at} strokes={show.strokes} {...{ w, h, room }} />
          : show?.kind === "model" ? <ModelShow key={show.id} id={show.id} focus={beat.focus} apart={(beat as { apart?: boolean }).apart} box={inner} {...{ room, targetRef, labRef, told, other, side }} />
          : show?.kind === "art" ? <Page key={at} room={room} high={h - 28}><Art name={show.name} data={show.data} /></Page>
          : show?.kind === "code" ? <Page key={at} room={room}><CodeView code={show.code} lang={show.lang} />{show.print && <pre className="mt-2 overflow-x-auto rounded-xl bg-sunken p-3 text-sm">{show.print}</pre>}</Page>
          : show?.kind === "table" ? <Page key={at} room={room}><div className="overflow-x-auto"><table className="mx-auto border-separate border-spacing-y-1.5 text-left"><thead><tr>{show.head.map((x, i) => <th key={i} scope="col" className="px-3 pb-1 text-sm font-medium text-muted">{x}</th>)}</tr></thead><tbody>{show.rows.map((r, i) => <tr key={i} style={{ animationDelay: `${i * 220}ms` }} className="animate-[pop_420ms_ease-out_backwards] bg-sunken">{r.map((x, k) => <td key={k} className="px-3 py-2 first:rounded-l-xl first:font-semibold last:rounded-r-xl">{x}</td>)}</tr>)}</tbody></table></div></Page>
          : show?.kind === "words" ? <Page key={at} room={room}><h3 className="text-2xl font-semibold tracking-[-0.02em]">{show.title}</h3><ol className="mt-4 grid gap-2.5">{show.points.map((p, i) => <li key={p} style={{ animationDelay: `${300 + i * 700}ms` }} className="flex animate-[pop_480ms_ease-out_backwards] gap-3 rounded-2xl bg-sunken px-4 py-3 text-lg leading-snug"><span className="num grid size-7 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong">{i + 1}</span>{p}</li>)}</ol>{show.code && <div className="mt-3"><CodeView code={show.code} lang="python" /></div>}</Page>
          : run && step && steps ? <Page room={room}><Picture step={step} room={roomFor(steps)} /><dl className="mt-4 flex min-h-8 flex-wrap justify-center gap-2 text-sm">{(step.vars ?? []).map(([k, v]) => <div key={k} className="flex items-center gap-1.5 rounded-lg bg-sunken px-2.5 py-1"><dt className="text-muted">{k}</dt><dd className="num font-semibold">{v}</dd></div>)}{step.answer !== undefined && <div className="flex items-center gap-1.5 rounded-lg bg-brand-soft px-2.5 py-1 text-brand-strong"><dt>Answer</dt><dd className="num font-semibold">{step.answer}</dd></div>}</dl><p className="mt-3 text-center"><button type="button" className={CHIP} onClick={() => { const r = readGiven(run.toy, shuffled(run.toy)); if ("given" in r) numbers(r.given); }}><RefreshCw aria-hidden />New numbers</button></p></Page> : null}
      </div>
      <div ref={foot} className={cx("pointer-events-auto mt-auto shrink-0 border-t border-line px-4 pt-2 pb-2.5", model && "bg-surface")}>
        <div aria-hidden className="mb-1.5 flex gap-1">{lesson.beats.length > 1 && lesson.beats.map((_, i) => <span key={i} className={cx("h-1 flex-1 rounded-full transition-colors duration-300", i <= at ? "bg-brand" : "bg-line")} />)}</div>
        <p aria-live="polite" className={cx("leading-snug text-pretty select-text", short ? "line-clamp-2 min-h-[1.4em] text-[0.95rem]" : wide ? "line-clamp-4 min-h-[2.8em] text-lg" : "line-clamp-4 min-h-[2.8em]")}>{caption}</p>
        {ended && b.h > 460 && <div className="mt-1 flex flex-wrap gap-2"><Button variant="secondary" onClick={() => go(0)}><RefreshCw aria-hidden className="size-4" />From the start</Button><Button variant="quiet" onClick={close}>Done</Button></div>}
      </div>
    </section>
  );
}
/** Under the board: back, play or pause, and on. `children` are the ways to ask something. */
export function BoardKeys({ laid, at, last, playing, go, toggle, form, children }: { form: ReactNode; laid: Classroom; at: number; last: number; playing: boolean; go: (n: number) => void; toggle: () => void; children: ReactNode }) {
  const round = "pointer-events-auto grid size-12 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink shadow-sm transition-[background-color,scale] duration-150 hover:bg-sunken active:scale-95 disabled:opacity-40 [&_svg]:size-5";
  return <div style={laid.wide ? { left: laid.board.x, width: laid.board.w, top: laid.board.y + laid.board.h + 8 } : { left: 0, right: 0, bottom: "calc(0.75rem + env(safe-area-inset-bottom) + var(--keys, 0px))" }} data-airs className="pointer-events-none absolute z-[6] flex items-center justify-center gap-2 px-3 sm:gap-2.5">{form && laid.board.w < 640 ? form : <>
    <button type="button" aria-label="Back one step" title="Back one step" disabled={at === 0} onClick={() => go(at - 1)} className={round}><ArrowLeft /></button>
    <button type="button" aria-label={playing ? "Pause" : at >= last ? "Play from the start" : "Go on"} title={playing ? "Pause" : "Go on"} onClick={toggle} className={cx(round, "bg-brand-soft! text-brand-strong!")}>{playing ? <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg> : <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8.5 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.7 4.5a.8.8 0 0 0-1.2.7Z" /></svg>}</button>
    <button type="button" aria-label="Next step" title="Next step" disabled={at >= last} onClick={() => go(at + 1)} className={round}><ArrowRight /></button>
    {form ?? children}</>}
  </div>;
}
