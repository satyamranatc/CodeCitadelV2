"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { mixed } from "@/lib/companion";
import { LAB_FIRST } from "@/lib/lab";
import { circleIn, recognise, SHAPE_NAMES, type ShapeName } from "@/lib/strokes";
import { THINGS, type ThingName } from "@/lib/things";
import type { Portal } from "./aethria-portal";
import type { Room } from "./aethria-room";
import type { Toys } from "./aethria-toys";
import { chime } from "./chime";
import { CARD, CatchWords, CopyMe, FingerQuiz, PalmWorld, Top, useRoom, useSight, type PlayProps } from "./companion-play";
import { X } from "./icons";
import { Button, cx } from "./ui";

type P = { x: number; y: number };
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
/** The things in the room. They come with the game and leave with it. */
function useToys(room: RefObject<Room | null>, more?: { catching?: boolean }) {
  const toys = useRef<Toys | null>(null), [ready, setReady] = useState(false), catching = more?.catching;
  useEffect(() => { let over = false; void import("./aethria-toys").then(({ makeToys }) => { const stage = room.current?.stage; if (over || !stage) return; toys.current = makeToys(stage, { catching }); setReady(true); }); return () => { over = true; toys.current?.dispose(); toys.current = null; }; }, [room, catching]);
  return [toys, ready] as const;
}
/** Calls `f` for every picture that is drawn. */
function useEvery(room: RefObject<Room | null>, f: (dt: number, now: number) => void, on = true) { const call = useRef(f); useEffect(() => { call.current = f; }); useEffect(() => (on ? room.current?.stage.every((dt, now) => call.current(dt, now)) : undefined), [room, on]); }

/** The newest version of a function, for effects that must not run again only because it is new. */
function useNewest<F>(f: F) { const r = useRef(f); useEffect(() => { r.current = f; }); return r; }

/* ---- Catch Me ---- */
const CATCHES = 6, CHASE_SECONDS = 45;
/** It flits about, a little faster each time. Touch it, and it is caught. */
export function CatchMe({ sight, room, tell, close }: PlayProps) {
  const [state, setState] = useState<"ready" | "on" | "won" | "lost">("ready"), [n, setN] = useState(0), [left, setLeft] = useState(CHASE_SECONDS), run = useRef({ n: 0, next: 0, end: 0, free: 0, at: { x: 0, y: 0 } });
  const hop = () => {
    const r = room.current, { w, h } = r!.stage.glass(), c = run.current, wide = w > h, tall = Math.min(h * 0.3, w * (wide ? 0.24 : 0.42)) * (1 - c.n * 0.035); let x = 0, y = 0;
    // Always far enough from where it was, and never under the card with the words.
    for (let i = 0; i < 12; i++) { x = w * (wide && w >= 1024 ? 0.42 + Math.random() * 0.5 : 0.18 + Math.random() * 0.64); y = h * (0.34 + Math.random() * (wide ? 0.5 : 0.28)); if (Math.hypot(x - c.at.x, y - c.at.y) > Math.min(w, h) * 0.34) break; } c.at = { x, y }; r!.anchor({ x, y, tall }); c.next = performance.now() + 2500 - c.n * 230;
  };
  const start = () => { run.current = { n: 0, next: 0, end: performance.now() + CHASE_SECONDS * 1000, free: 0, at: { x: -999, y: 0 } }; setN(0); setLeft(CHASE_SECONDS); setState("on"); hop(); };
  const caught = () => { const c = run.current, now = performance.now(); if (now < c.free) return; c.n++; c.free = now + 700; c.next = now + 650; setN(c.n); chime("star"); room.current?.act("excited"); room.current?.burst(); room.current?.stage.buzz(18); if (c.n >= CATCHES) setState("won"); }, caughtNow = useNewest(caught), tellNow = useNewest(tell);
  useEvery(room, (_, now) => {
    const r = room.current!, c = run.current; for (const g of r.stage.grips()) if (g.hand && (r.stage.me.part(g.tip.x, g.tip.y) || r.stage.me.part(g.palm.x, g.palm.y))) { caught(); break; }
    if (now > c.next) hop(); const s = Math.max(0, Math.ceil((c.end - now) / 1000)); if (s !== left) setLeft(s); if (!s) setState("lost");
  }, state === "on");
  useEffect(() => { if (state !== "on") return; const down = (e: PointerEvent) => { if (room.current?.stage.me.part(e.clientX, e.clientY)) { e.stopPropagation(); caughtNow.current(); } }; addEventListener("pointerdown", down, true); return () => removeEventListener("pointerdown", down, true); }, [state, room, caughtNow]);
  useEffect(() => { if (state !== "won" && state !== "lost") return; const r = room.current; r?.anchor(null); r?.act(state === "won" ? "cheer" : "hug"); tellNow.current(state === "won" ? "You got me! You're quick. I need new shoes." : `Time's up. You caught me ${run.current.n} times. One more round?`); }, [state, room, tellNow]);
  useEffect(() => { const r = room.current; return () => r?.anchor(null); }, [room]);
  if (state === "on") return <section className={cx(CARD, "flex items-center gap-4 py-3!")}><p className="min-w-0 flex-1 font-medium">Catch Aethria</p><p className="num text-lg font-semibold" role="status">{n} of {CATCHES}</p><p className="num text-muted">{left} s</p><Button variant="quiet" onClick={close}>Stop</Button></section>;
  return <section className={CARD}><Top title={state === "won" ? "Caught six times!" : state === "lost" ? `Caught ${n} of ${CATCHES}` : "Catch Me"} sub={state === "won" ? `With ${left} seconds left.` : state === "lost" ? "It gets faster each time, so look where it lands." : `${sight ? "Touch Aethria with your hand in the air, or tap it." : "Tap Aethria."} Six times in ${CHASE_SECONDS} seconds.`} close={close} /><Button className="mt-4" onClick={start}>{state === "ready" ? "Start" : "Play again"}</Button></section>;
}

/* ---- Object Summoning ---- */
const SHELF: ThingName[] = ["ball", "star", "earth", "rocket", "balloon", "cube", "heart", "apple", "saturn", "crystal", "book", "tree"], THROWS = 8;
/** Say what you want, or pick it, and it is there: to hold, to turn, to throw. */
export function Summon({ sight, room, tell, close, wanted, listen }: PlayProps & { wanted: { things: ThingName[]; thrown: boolean; at: number } | null; listen: () => void }) {
  const [toys, ready] = useToys(room), [note, setNote] = useState("Pinch one to pick it up. Throw it, turn it, or pull it larger with two hands."), [round, setRound] = useState<{ thrown: number; caught: number } | null>(null), seen = useRef(new Set<ThingName>());
  const call = (list: ThingName[]) => {
    const r = room.current, t = toys.current; if (!r || !t) return; const { w, h } = r.stage.glass(), wide = w >= 1024; chime("arrive"); r.act("excited");
    list.forEach((name, i) => setTimeout(() => { const p = r.stage.place(w * (wide ? 0.55 : 0.5) + (i - (list.length - 1) / 2) * Math.min(120, (w * 0.8) / list.length), h * 0.3, r.stage.depth(), r.stage.me.at.clone()); t.add(name, [p.x, p.y, p.z]); if (!seen.current.has(name)) { seen.current.add(name); setNote(THINGS[name].fact); } }, i * 160));
  };
  const toss = () => {
    const r = room.current, t = toys.current; if (!r || !t) return; const { w, h } = r.stage.glass(), g = r.stage.grips().find((x) => x.hand), at = g ? g.palm : { x: w * (0.3 + Math.random() * 0.4), y: h * 0.42 }, to = r.stage.place(at.x, at.y, r.stage.depth() - 0.15, r.stage.me.at.clone()), from = r.stage.me.at; r.act("toss"); setTimeout(() => { if (toys.current) t.throwTo(mixed(["ball", "star", "apple", "heart"] as ThingName[])[0]!, [from.x, from.y + r.stage.me.size() * 0.8, from.z + 0.1], [to.x, to.y, to.z], 0.95); }, 500);
  }, callNow = useNewest(call), tossNow = useNewest(toss), tellNow = useNewest(tell);
  // What was asked for by voice, once for each time.
  const done = useRef(0); useEffect(() => { if (!ready || !wanted || done.current === wanted.at) return; done.current = wanted.at; if (wanted.thrown) { const t = setTimeout(() => setRound({ thrown: 0, caught: 0 }), 0); return () => clearTimeout(t); } callNow.current(wanted.things); }, [ready, wanted, callNow]);
  const thrown = round?.thrown ?? -1; useEffect(() => { if (thrown < 0 || thrown >= THROWS) return; const t = setTimeout(() => { tossNow.current(); setRound((r) => r && { ...r, thrown: r.thrown + 1 }); }, thrown ? 2300 : 900); return () => clearTimeout(t); }, [thrown, tossNow]);
  useRoom(room, (e) => { if (!round) return; if (e.what === "caught") setRound((r) => r && { ...r, caught: r.caught + 1 }); });
  const over = round !== null && round.thrown >= THROWS, score = round?.caught ?? 0; useEffect(() => { if (!over) return; const t = setTimeout(() => { room.current?.act(score > THROWS / 2 ? "cheer" : "hug"); tellNow.current(score > THROWS / 2 ? `${score} catches! You have good hands.` : `${score} catches. Hold your palm open, and let it come to you.`); }, 2000); return () => clearTimeout(t); }, [over, score, room, tellNow]);
  if (round) return <section className={cx(CARD, "flex items-center gap-4")}><div className="min-w-0 flex-1"><p className="font-medium">{over ? `You caught ${score} of ${THROWS}` : sight ? "Hold your palm where it comes down" : "Tap it before it falls"}</p><p className="num text-sm text-muted" role="status">{score} caught</p></div><Button variant="quiet" onClick={() => setRound(null)}>{over ? "Back" : "Stop"}</Button></section>;
  return <section className={CARD}><Top title="Object Summoning" sub={note} close={close} />
    <ul className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-wrap short:flex-wrap">{SHELF.map((n) => <li key={n}><button type="button" disabled={!ready} onClick={() => call([n])} className="min-h-11 rounded-full bg-sunken px-4 font-medium whitespace-nowrap hover:bg-brand-soft">{THINGS[n].name}</button></li>)}</ul>
    <div className="mt-3 flex flex-wrap gap-2"><Button onClick={listen}>Say what you want</Button><Button variant="secondary" disabled={!ready} onClick={() => { toys.current?.clear(); setRound({ thrown: 0, caught: 0 }); }}>Play catch</Button><Button variant="quiet" onClick={() => toys.current?.clear()}>Clear</Button></div></section>;
}

/* ---- Air Drawing ---- */
const TURNS_INTO: Record<ShapeName, ThingName> = { circle: "ball", triangle: "pyramid", square: "cube", star: "star", heart: "heart", line: "pencil" };
/** One finger draws. A shape that is recognised comes alive in 3D, and everything else can be guessed by Aethria. */
export function AirDraw({ sight, room, at, close, show, tell }: PlayProps & { show: (picture: Blob) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), lines = useRef<P[][]>([]), pen = useRef<P[] | null>(null), lost = useRef(0), touch = useRef(false), [drawn, setDrawn] = useState(0), [made, setMade] = useState<ShapeName | null>(null), [toys] = useToys(room), first = useRef(true);
  const paint = () => {
    const c = canvas.current; if (!c) return; const k = Math.min(2, devicePixelRatio), g = c.getContext("2d")!; if (c.width !== Math.round(c.clientWidth * k)) { c.width = Math.round(c.clientWidth * k); c.height = Math.round(c.clientHeight * k); } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, c.clientWidth, c.clientHeight); g.lineCap = g.lineJoin = "round";
    // A light line under the coloured one, so that it can be seen in front of any room.
    for (const [wide, ink] of [[15, "rgb(255 255 255 / 0.85)"], [8, getComputedStyle(c).color]] as const) { g.lineWidth = wide; g.strokeStyle = ink; for (const l of [...lines.current, ...(pen.current ? [pen.current] : [])]) { if (l.length < 2) continue; g.beginPath(); g.moveTo(l[0]!.x, l[0]!.y); for (let i = 1; i < l.length - 1; i++) g.quadraticCurveTo(l[i]!.x, l[i]!.y, (l[i]!.x + l[i + 1]!.x) / 2, (l[i]!.y + l[i + 1]!.y) / 2); g.lineTo(l.at(-1)!.x, l.at(-1)!.y); g.stroke(); } }
  };
  const lift = () => {
    const l = pen.current; pen.current = null; if (!l || l.length < 6) { paint(); return; } const long = l.reduce((s, p, i) => s + (i ? Math.hypot(p.x - l[i - 1]!.x, p.y - l[i - 1]!.y) : 0), 0); if (long < 70) { paint(); return; }
    const what = recognise(l), r = room.current, t = toys.current;
    if (what && what.name !== "line" && r && t) { const m = r.stage.place(what.middle.x, what.middle.y, r.stage.depth(), r.stage.me.at.clone()), tall = Math.min(0.5, Math.max(0.12, (Math.max(what.wide, what.tall) / r.stage.metre(r.stage.depth())) * 0.9)); t.add(TURNS_INTO[what.name], [m.x, m.y, m.z], { tall, floats: true }); chime("star"); r.act("excited"); setMade(what.name); if (first.current) { first.current = false; tell(`${cap(SHAPE_NAMES[what.name])}! Now pinch it, and it's yours.`); } } else { lines.current.push(l); setDrawn(lines.current.length); }
    paint();
  };
  const add = (p: P) => { const l = (pen.current ??= []), was = l.at(-1); if (was && Math.hypot(p.x - was.x, p.y - was.y) < 2) return; l.push(p); paint(); };
  useSight(sight, (s) => { const h = s.hands.find((x) => x.sign === "point"); if (touch.current) return; if (!h) { if (pen.current && ++lost.current > 3) lift(); return; } lost.current = 0; const p = at(h.dots[8]!), was = pen.current?.at(-1); add(was ? { x: was.x + (p.x - was.x) * 0.62, y: was.y + (p.y - was.y) * 0.62 } : p); });
  const paintNow = useNewest(paint); useEffect(() => { const again = () => paintNow.current(); addEventListener("resize", again); again(); return () => removeEventListener("resize", again); }, [paintNow]);
  const clear = () => { lines.current = []; pen.current = null; setDrawn(0); setMade(null); toys.current?.clear(); paint(); };
  /** Only the drawing, without the empty space around it, so that a small one is easy to see too. */
  const send = () => { const all = lines.current.flat(), l = Math.min(...all.map((p) => p.x)) - 30, t = Math.min(...all.map((p) => p.y)) - 30, w = Math.max(...all.map((p) => p.x)) + 30 - l, h = Math.max(...all.map((p) => p.y)) + 30 - t, k = 640 / Math.max(w, h), out = document.createElement("canvas"); out.width = Math.max(200, w * k); out.height = Math.max(200, h * k); const g = out.getContext("2d")!; g.fillStyle = "white"; g.fillRect(0, 0, out.width, out.height); g.translate((out.width - w * k) / 2 - l * k, (out.height - h * k) / 2 - t * k); g.scale(k, k); g.lineWidth = 8; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#4f46e5"; for (const line of lines.current) { g.beginPath(); line.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke(); } out.toBlob((b) => { if (b) show(b); }, "image/jpeg", 0.85); };
  // A finger on the glass draws, unless it lands on something that was made.
  const [grabbing, setGrabbing] = useState(false);
  return <>
    <canvas ref={canvas} aria-label="Your drawing" onPointerDown={(e) => { const s = room.current?.stage; const hit = [...(toys.current?.toys.values() ?? [])].some((t) => { const q = s!.seen(t.group.position); return Math.hypot(q.x - e.clientX, q.y - e.clientY) < t.lump.r * s!.metre(q.depth) * 1.2; }); if (hit) { setGrabbing(true); room.current?.reach.down(e.pointerId, e.clientX, e.clientY); } e.currentTarget.setPointerCapture(e.pointerId); if (!hit) { touch.current = true; pen.current = null; add({ x: e.clientX, y: e.clientY }); } }} onPointerMove={(e) => { if (grabbing) room.current?.reach.move(e.pointerId, e.clientX, e.clientY); else if (e.buttons) add({ x: e.clientX, y: e.clientY }); }} onPointerUp={(e) => { if (grabbing) { setGrabbing(false); room.current?.reach.up(e.pointerId); } else { touch.current = false; lift(); } }} onPointerCancel={(e) => { touch.current = false; setGrabbing(false); room.current?.reach.up(e.pointerId); pen.current = null; paint(); }} className="pointer-events-auto fixed inset-0 size-full touch-none text-brand" />
    <section className={cx(CARD, "relative")}><Top title="Air Drawing" sub={made ? `${cap(SHAPE_NAMES[made])}! ${sight ? "Pinch it to pick it up, or draw something else." : "Drag it, or draw something else."}` : sight ? "Point with one finger to draw, and open your hand to stop. Try a circle, a triangle, a square, a star or a heart." : "Draw a circle, a triangle, a square, a star or a heart in one line."} close={close} /><div className="mt-4 flex flex-wrap gap-2"><Button disabled={!drawn} onClick={send}>Guess what it is</Button><Button variant="secondary" disabled={!drawn && !made} onClick={clear}>Clear</Button></div></section>
  </>;
}

/* ---- Magic Portal ---- */
/** A circle in the air opens a door. Both palms step through it. */
export function MagicPortal({ sight, room, at, close, tell }: PlayProps) {
  const portal = useRef<Portal | null>(null), [open, setOpen] = useState(false), [inside, setInside] = useState(false), [world, setWorld] = useState(0), [names, setNames] = useState<readonly (readonly [string, string])[]>([]), trail = useRef<P[]>([]), [far, setFar] = useState(0), told = useRef(false), lost = useRef(0), touch = useRef(false);
  useEffect(() => { let over = false; void import("./aethria-portal").then(({ makePortal, WORLDS }) => { const s = room.current?.stage; if (over || !s) return; portal.current = makePortal(s); setNames(WORLDS); }); const r = room.current; return () => { over = true; portal.current?.dispose(); portal.current = null; r?.person.inWorld(false); r?.anchor(null); }; }, [room]);
  const make = (x: number, y: number, r: number) => { const s = room.current; if (!portal.current || !s) return; const { w, h } = s.stage.glass(), big = Math.max(r, Math.min(w, h) * 0.24); touch.current = false; portal.current.open(x, y, big); setOpen(true); setFar(0); trail.current = []; s.act("startled"); s.burst(); if (!told.current) { told.current = true; tell("You made a portal! Show both palms, and we step through."); } };
  const step = (v: boolean) => { const p = portal.current; if (!p?.isOpen() || p.isIn() === v) return; p.enter(v); setInside(v); room.current?.person.inWorld(v); room.current?.act(v ? "cheer" : "wave"); };
  const shut = () => { portal.current?.close(); room.current?.person.inWorld(false); setOpen(false); setInside(false); }, next = (by: number) => setWorld((n) => { const k = (n + by + 3) % 3; portal.current?.world(k); return k; });
  const draw = (p: P) => {
    const l = trail.current, was = l.at(-1) ?? p, s = room.current?.stage; l.push(p);
    // A line of light stays where the finger was, until the circle is closed.
    if (s) for (let i = 0; i < 4; i++) { const v = s.place(was.x + ((p.x - was.x) * i) / 4, was.y + ((p.y - was.y) * i) / 4, s.depth() - 0.4, s.me.at.clone()); s.grain(v.x, v.y, v.z, (Math.random() - 0.5) * 0.02, (Math.random() - 0.5) * 0.02, 0, 0.06, 1.6); }
    if (l.length > 160) l.shift(); const c = circleIn(l); setFar((f) => { const n = c ? Math.round(Math.min(1, c.part) * 20) / 20 : 0; return n === f ? f : n; }); if (c && c.part >= 0.92 && c.r > 34) make(c.middle.x, c.middle.y, c.r); };
  // The person's outline is needed for standing in front of the other world.
  useEffect(() => { if (!sight) return; sight.want("hands", "face", "man"); sight.outline((m) => { room.current?.man(m.data, m.w, m.h); room.current?.person.seen(); }); return () => { sight.outline(null); }; }, [sight, room]);
  useSight(sight, (s) => { if (s.face) portal.current?.look((s.face.x - 0.5) * -1.4, (s.face.y - 0.5) * 1.4); if (open || touch.current) return; const h = s.hands.find((x) => x.sign === "point"); if (h) { lost.current = 0; draw(at(h.dots[8]!)); } else if (++lost.current > 6) { trail.current = []; if (far) setFar(0); } });
  useRoom(room, (e) => { if (e.what === "both" && e.on) step(!inside); if (e.what === "swipe" && open) next(e.way === "left" || e.way === "up" ? 1 : -1); });
  const middle = () => { const g = room.current?.stage.glass(); if (g) make(g.w * (g.w >= 1024 ? 0.62 : 0.5), g.h * 0.36, Math.min(g.w, g.h) * 0.3); };
  return <>
    {!open && <div aria-hidden className="pointer-events-auto fixed inset-0 touch-none" onPointerDown={(e) => { touch.current = true; trail.current = []; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (touch.current) draw({ x: e.clientX, y: e.clientY }); }} onPointerCancel={() => { touch.current = false; trail.current = []; setFar(0); }} onPointerUp={() => { touch.current = false; trail.current = []; setFar(0); }} />}
    <section className={cx(CARD, "relative")}><Top title={open ? names[world]?.[0] ?? "Magic Portal" : "Magic Portal"} sub={open ? (inside ? names[world]?.[1] : sight ? "Show both palms to step in. Swipe with your hand for another world." : "Step in, or look for another world.") : `Draw a large circle ${sight ? "in the air with one finger" : "with your finger"}.`} close={() => { shut(); close(); }} />
      {!open && <div aria-hidden className="mt-3 h-2 overflow-hidden rounded-full bg-sunken"><span style={{ transform: `scaleX(${far})` }} className="block h-full origin-left rounded-full bg-brand transition-transform duration-150" /></div>}
      <div className="mt-4 flex flex-wrap gap-2">{open ? <><Button onClick={() => step(!inside)}>{inside ? "Step back out" : "Step in"}</Button><Button variant="secondary" onClick={() => next(1)}>Another world</Button><Button variant="quiet" onClick={shut}>Close it</Button></> : <Button variant="secondary" onClick={middle}>Open it for me</Button>}</div></section>
  </>;
}

/* ---- The playground ---- */
export type PlayName = "hold" | "chase" | "portal" | "draw" | "quiz" | "catch" | "copy" | "summon";
/** `palm`: hands go on playing with Aethria itself during this one. `needs`: it can't be played without the camera. */
export const PLAYS: { name: PlayName; title: string; about: string; palm?: boolean; needs?: boolean; tint: string }[] = [
  { name: "hold", title: "Palm World", about: "Aethria lives on your hands", palm: true, needs: true, tint: "#6d5ef0" }, { name: "chase", title: "Catch Me", about: "Six catches in 45 seconds", tint: "#0e8fc4" }, { name: "portal", title: "Magic Portal", about: "Draw a circle, step into another world", tint: "#7c3aed" }, { name: "draw", title: "Air Drawing", about: "Shapes you draw turn into 3D", tint: "#c98a12" },
  { name: "quiz", title: "Finger Quiz", about: "Five questions, answered with fingers", tint: "#0f9d76" }, { name: "catch", title: "Word Catcher", about: "Catch the right words out of the air", tint: "#c2410c" }, { name: "copy", title: "Mirror Me", about: "Move, and Aethria moves along", needs: true, tint: "#b8379b" }, { name: "summon", title: "Object Summoning", about: "Call a planet, a rocket, a ball", tint: "#4f46e5" },
];
const G = "fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] stroke-[2.2]", AE = (x: number, y: number, k = 1) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M0-13 11 8q1 4-3 4H-8q-4 0-3-4Z" className="fill-current" /><circle cx="-3.6" cy="1.5" r="1.9" fill="#fff" /><circle cx="3.6" cy="1.5" r="1.9" fill="#fff" /></g>;
/** A small drawing for each, of what one really does there. */
const PICTURES: Record<PlayName | "around" | "lab", React.ReactNode> = {
  hold: <>{AE(24, 16)}<path d="M8 34q16 9 32 0M13 37v5M35 37v5" className={G} /></>, chase: <>{AE(33, 19, 0.85)}<path d="M4 14h9M2 22h11M6 30h8M14 41l6-7" className={G} /></>, portal: <><ellipse cx="24" cy="24" rx="17" ry="19" className={G} strokeDasharray="7 4" /><ellipse cx="24" cy="24" rx="9.5" ry="11.5" className="fill-current opacity-30" /><path d="m24 18 1.6 4.4L30 24l-4.4 1.6L24 30l-1.6-4.4L18 24l4.4-1.6Z" className="fill-current" /></>,
  draw: <><path d="M7 35C10 14 20 12 24 22s10 12 16-8" className={G} /><circle cx="40" cy="13" r="3.4" className="fill-current" /><path d="m27 41 8-3-5-5Z" className="fill-current opacity-40" /></>, quiz: <><path d="M16 42V22M16 26V9a3 3 0 0 1 6 0v13M22 22V7a3 3 0 0 1 6 0v15M28 23v-6a3 3 0 0 1 6 0v13c0 8-4 12-9 12h-3c-5 0-8-3-11-8l-2-5c-1-3 3-5 5-2l2 3" className={G} /></>, catch: <><rect x="4" y="6" width="20" height="11" rx="5.5" className="fill-current opacity-30" /><rect x="22" y="21" width="22" height="11" rx="5.5" className={G} /><path d="M33 45v-8M14 21v8M9 25l5 5 5-5" className={G} /></>,
  copy: <><circle cx="14" cy="13" r="4.5" className={G} /><path d="M14 19v11M14 22 6 14M14 22l8-8M14 30l-5 11M14 30l5 11" className={G} />{AE(35, 27, 0.8)}<path d="m27 20-3-6M43 20l3-6" className={G} /></>, summon: <><circle cx="24" cy="17" r="9" className="fill-current opacity-30" /><path d="M10 21q14 9 28-8" className={G} /><path d="M10 40q14-12 28 0M24 30v-3M15 31l-2-3M33 31l2-3" className={G} /></>,
  around: <><circle cx="24" cy="15" r="6" className={G} /><path d="M13 36c1-8 5-11 11-11s10 3 11 11" className={G} /><path d="M6 27c-6 8 36 14 38 0" className={G} strokeDasharray="4 4" />{AE(42, 21, 0.45)}</>, lab: <><circle cx="24" cy="24" r="5" className="fill-current" /><ellipse cx="24" cy="24" rx="19" ry="7.5" className={G} /><ellipse cx="24" cy="24" rx="19" ry="7.5" transform="rotate(60 24 24)" className={G} /><ellipse cx="24" cy="24" rx="19" ry="7.5" transform="rotate(120 24 24)" className={G} /></>,
};
const Tile = ({ title, about, tint, pic, onClick, off }: { title: string; about: string; tint: string; pic: keyof typeof PICTURES; onClick: () => void; off?: boolean }) => <button type="button" disabled={off} onClick={onClick} className="group flex h-full w-full flex-col rounded-2xl border border-line bg-surface p-3 text-left transition-[border-color,scale] duration-150 hover:border-brand active:scale-[0.97] disabled:opacity-45"><svg viewBox="0 0 48 48" aria-hidden style={{ color: tint }} className="size-11 transition-transform duration-300 group-hover:scale-110">{PICTURES[pic]}</svg><span className="mt-2 leading-tight font-semibold">{title}</span><span className="mt-0.5 text-sm leading-snug text-muted">{off ? "Needs the camera" : about}</span></button>;
const Small = ({ children, onClick }: { children: string; onClick: () => void }) => <button type="button" onClick={onClick} className="min-h-11 rounded-full bg-sunken px-4 text-sm font-medium whitespace-nowrap hover:bg-brand-soft">{children}</button>;
interface GroundProps { canSee: boolean; mirrored: boolean; halo: boolean; start: (p: PlayName) => void; lab: (id: string) => void; travel: (n: "peek" | "circle") => void; wear: () => void; act: (n: "dance" | "sing") => void; learn: (topic: string) => void; close: () => void }
const TOPICS = ["Artificial intelligence", "Binary search", "SQL joins", "Python", "How the internet works", "Recursion"];
/** Everything to do together, on one sheet. On a phone it comes up from below, and the camera stays in sight above it. */
export function Playground({ canSee, mirrored, halo, start, lab, travel, wear, act, learn, close }: GroundProps) {
  const [tab, setTab] = useState<"play" | "learn">("play");
  return <section className={cx(CARD, "flex min-h-0 flex-col p-0! lg:max-h-full short:max-h-full")}>
    <div className="flex items-center gap-1 p-2 pl-4"><div role="tablist" aria-label="Playground" className="flex flex-1 gap-1">{([["play", "Play"], ["learn", "Learning Lab"]] as const).map(([k, name]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx("min-h-11 rounded-full px-4 font-semibold transition-colors", tab === k ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-sunken")}>{name}</button>)}</div><button type="button" aria-label="Close" onClick={close} className="grid size-11 place-items-center rounded-full text-muted hover:bg-sunken"><X className="size-5" /></button></div>
    <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-4 [scrollbar-width:thin]">
      {tab === "play" ? <><ul className="grid grid-cols-2 gap-2">{PLAYS.map((p) => <li key={p.name}><Tile {...p} pic={p.name} off={p.needs && !canSee} onClick={() => start(p.name)} /></li>)}<li><Tile title="Fly Around Me" about="All the way round you, twice" tint="#0e7490" pic="around" off={!mirrored || !canSee} onClick={() => travel("circle")} /></li><li><Tile title="Learning Lab" about="A heart, planets, circuits in 3D" tint="#be185d" pic="lab" onClick={() => setTab("learn")} /></li></ul>
        <div className="mt-3 flex flex-wrap gap-2">{mirrored && canSee && <><Small onClick={() => travel("peek")}>Hide behind me</Small><Small onClick={wear}>{halo ? "Take the halo back" : "Wear the halo"}</Small></>}<Small onClick={() => act("dance")}>Dance</Small><Small onClick={() => act("sing")}>Sing</Small></div></>
        : <><p className="text-sm text-muted">Hold it, turn it, take it apart. Aethria explains it while you do.</p><ul className="mt-2.5 grid gap-2">{LAB_FIRST.map((l) => <li key={l.id}><button type="button" onClick={() => lab(l.id)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-2.5 text-left hover:border-brand"><span className="min-w-0 flex-1"><span className="block font-semibold">{l.title.split(",")[0]}</span><span className="block text-sm text-muted">{l.about}</span></span><span className="shrink-0 rounded-full bg-sunken px-2.5 py-1 text-xs font-medium text-muted">{l.subject}</span></button></li>)}</ul>
          <p className="mt-4 text-sm text-muted">Or let Aethria draw it on the board</p><div className="mt-2 flex flex-wrap gap-2">{TOPICS.map((t) => <Small key={t} onClick={() => learn(t)}>{t}</Small>)}</div></>}
    </div></section>;
}
interface More { show: (picture: Blob) => void; subject?: string; wanted: { things: ThingName[]; thrown: boolean; at: number } | null; listen: () => void }
export function Play({ name, show, subject, wanted, listen, ...p }: PlayProps & More & { name: PlayName }) {
  return name === "quiz" ? <FingerQuiz {...p} subject={subject} /> : name === "catch" ? <CatchWords {...p} /> : name === "copy" ? <CopyMe {...p} /> : name === "draw" ? <AirDraw {...p} show={show} /> : name === "hold" ? <PalmWorld {...p} /> : name === "chase" ? <CatchMe {...p} /> : name === "portal" ? <MagicPortal {...p} /> : <Summon {...p} wanted={wanted} listen={listen} />;
}
