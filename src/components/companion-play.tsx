"use client";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { CATCH, COPY, mixed, QUIZ_SUBJECTS, quizFor, type CatchRound, type FingerCheck } from "@/lib/companion";
import { armsOf, isPointing, lookOf, makeHold, palmOf, type Dot, type Sight } from "@/lib/sight";
import type { Room } from "./aethria-room";
import type { SightEngine } from "./aethria-sight";
import { chime } from "./chime";
import { Check, Hand, X } from "./icons";
import { Button, cx } from "./ui";

/** What every activity is given. `sight` is null without a camera, and then fingers on the screen do the same. */
export interface PlayProps { sight: SightEngine | null; room: RefObject<Room | null>; at: (d: Dot) => { x: number; y: number }; /** Said out loud when it is over. */ tell: (words: string) => void; close: () => void }
export const CARD = "pointer-events-auto w-full rounded-3xl border border-line bg-surface/95 p-4 text-ink shadow-sm backdrop-blur-md sm:p-5";

/** Calls back with every look at the camera's picture, for as long as it is on the page. */
export function useSight(sight: SightEngine | null, look: (s: Sight, at: number) => void) {
  const call = useRef(look); useEffect(() => { call.current = look; });
  useEffect(() => sight?.watch((s, at) => call.current(s, at)), [sight]);
}
const Top = ({ title, sub, close }: { title: string; sub?: string; close: () => void }) => <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><h2 className="text-lg!">{title}</h2>{sub && <p className="mt-0.5 text-muted">{sub}</p>}</div><button type="button" onClick={close} aria-label={`Close ${title}`} className="-mt-1 -mr-1 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><X className="size-5" /></button></div>;

const HOLD = 1100;
/** A question answered with one to four fingers, or with a tap. */
export function FingerCard({ check, sight, onPick, head }: { check: FingerCheck; sight: SightEngine | null; onPick: (n: number) => void; head?: React.ReactNode }) {
  const [picked, setPicked] = useState<number | null>(null), [held, setHeld] = useState<number | null>(null), hold = useRef(makeHold<number>(HOLD));
  const pick = (n: number) => { if (picked !== null) return; setPicked(n); setHeld(null); chime(n === check.right ? "star" : "stuck"); onPick(n); };
  useSight(sight, (s, at) => { if (picked !== null) return; const n = s.hands[0]?.fingers ?? 0, h = hold.current(n >= 1 && n <= check.options.length ? n : null, at); setHeld(h.value); if (h.done && h.value) pick(h.value - 1); });
  return (
    <section aria-label="Question" className={CARD}>
      {head}<p className="font-medium text-balance">{check.question}</p>{check.code && <pre className="mt-2 overflow-x-auto rounded-xl bg-sunken p-3 text-sm">{check.code}</pre>}
      <ol className="mt-3 grid gap-2 sm:grid-cols-2">{check.options.map((o, i) => {
        const right = picked !== null && i === check.right, wrong = picked === i && !right, on = held === i + 1;
        return <li key={i}><button type="button" disabled={picked !== null} onClick={() => pick(i)} className={cx("relative flex min-h-12 w-full items-center gap-3 overflow-hidden rounded-xl border px-3 py-2 text-left", right ? "border-brand bg-brand-soft font-medium" : wrong ? "border-danger bg-danger-soft" : on ? "border-brand" : "border-line bg-surface hover:border-brand")}>
          {on && <span key={held} aria-hidden style={{ animationDuration: `${HOLD}ms` }} className="absolute inset-0 origin-left animate-[held_linear_both] bg-brand-soft" />}
          <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-sunken text-sm font-semibold">{i + 1}</span><span className="relative min-w-0 flex-1 break-words">{o}</span>{right && <Check aria-label="Right" className="relative size-5 text-brand" />}{wrong && <X aria-label="Not this one" className="relative size-5 text-danger" />}
        </button></li>;
      })}</ol>
      {picked === null ? sight && <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Hand aria-hidden className="size-4" />Hold up that many fingers, thumb folded in.</p> : check.why && <p role="status" className="mt-3 text-muted">{check.why}</p>}
    </section>
  );
}

function FingerQuiz({ sight, room, tell, close }: PlayProps) {
  const [list, setList] = useState<FingerCheck[] | null>(null), [n, setN] = useState(0), [score, setScore] = useState(0), [answered, setAnswered] = useState(false), q = list?.[n];
  if (!list) return <section className={CARD}><Top title="Finger quiz" sub="Five questions. Answer with your fingers." close={close} /><div className="mt-4 flex flex-wrap gap-2">{QUIZ_SUBJECTS.map(([key, name]) => <Button key={key} variant="secondary" onClick={() => setList(quizFor(key))}>{name}</Button>)}</div></section>;
  if (!q) return <section className={CARD}><Top title={`${score} out of ${list.length}`} sub={score === list.length ? "Every single one." : score > 2 ? "That is a good round." : "Now you know what to read next."} close={close} /><div className="mt-4 flex flex-wrap gap-2"><Button onClick={() => { setList(null); setN(0); setScore(0); setAnswered(false); }}>Play again</Button></div></section>;
  const next = () => { setAnswered(false); setN(n + 1); if (n + 1 === list.length) { room.current?.burst(); room.current?.act(score > 2 ? "dance" : "hug"); if (score > 3) room.current?.wear(true); tell(score > 2 ? `${score} out of ${list.length}. Well played!` : `${score} out of ${list.length}. That's fine. We only learn from the ones we miss.`); } };
  return <div className="w-full space-y-2"><FingerCard key={n} check={q} sight={sight} onPick={(i) => { setAnswered(true); const ok = i === q.right; if (ok) setScore((s) => s + 1); room.current?.act(ok ? "star" : "curious"); }} head={<div className="mb-2 flex items-center justify-between text-sm text-muted"><span>Question {n + 1} of {list.length}</span><button type="button" onClick={close} className="min-h-11 px-2 font-medium">Stop</button></div>} />{answered && <Button className="pointer-events-auto w-full" onClick={next}>{n + 1 === list.length ? "See my score" : "Next question"}</Button>}</div>;
}

interface Falling { id: number; word: string; right: boolean; x: number; y: number; speed: number }
const CATCH_SECONDS = 40, NEAR = 58;
/** Words fall, and a fingertip catches them. */
function CatchWords({ sight, room, at, tell, close }: PlayProps) {
  const [round, setRound] = useState<CatchRound | null>(null), [items, setItems] = useState<Falling[]>([]), [score, setScore] = useState(0), [left, setLeft] = useState(CATCH_SECONDS), over = round !== null && left <= 0;
  const live = useRef<Falling[]>([]), nodes = useRef(new Map<number, HTMLElement>()), tips = useRef<{ x: number; y: number }[]>([]), sum = useRef(0);
  useSight(sight, (s) => { tips.current = s.hands.map((h) => at(h.dots[8]!)); });
  const take = useCallback((f: Falling) => {
    if (!live.current.includes(f)) return; live.current = live.current.filter((x) => x !== f); setItems(live.current);
    sum.current = Math.max(0, sum.current + (f.right ? 1 : -1)); setScore(sum.current); chime(f.right ? "pop" : "stuck"); if (!f.right) room.current?.act("dizzy"); else if (sum.current % 5 === 0) room.current?.act("jump");
  }, [room]);
  const start = () => { live.current = []; sum.current = 0; setItems([]); setScore(0); setLeft(CATCH_SECONDS); setRound(mixed(CATCH.filter((r) => r !== round))[0]!); };
  const running = round !== null && !over;
  useEffect(() => {
    if (!running || !round) return; let frame = 0, last = performance.now(), next = 0, id = 0, lane = 0; const end = last + CATCH_SECONDS * 1000;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000), h = innerHeight; last = now;
      if (now > next && live.current.length < 6) {
        next = now + 1150; const right = Math.random() < 0.58, shown = new Set(live.current.map((f) => f.word)), word = mixed(right ? round.right : round.wrong).find((w) => !shown.has(w)); lane = (lane + 1 + Math.floor(Math.random() * 3)) % 5;
        if (word) { live.current = [...live.current, { id: id++, word, right, x: 0.14 + lane * 0.18, y: 70, speed: h * (0.13 + Math.random() * 0.06) }]; setItems(live.current); }
      }
      for (const f of live.current) { f.y += f.speed * dt; const node = nodes.current.get(f.id); if (node) node.style.transform = `translate(-50%, ${f.y.toFixed(1)}px)`; const x = f.x * innerWidth; if (tips.current.some((t) => Math.hypot(t.x - x, t.y - f.y - 24) < NEAR)) take(f); }
      if (live.current.some((f) => f.y > h)) { live.current = live.current.filter((f) => f.y <= h); setItems(live.current); }
      setLeft(Math.max(0, Math.ceil((end - now) / 1000)));
    };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [running, round, take]);
  // Said once, when the time is up.
  const said = useRef(false), done = useRef(tell); useEffect(() => { done.current = tell; });
  useEffect(() => { if (!over) { said.current = false; return; } if (said.current) return; said.current = true; live.current = []; room.current?.burst(); room.current?.act("dance"); done.current(`Time's up! You caught ${sum.current}. ${round!.why}`); }, [over, round, room]);
  if (!round || over) return <section className={CARD}><Top title={round ? `You caught ${score}` : "Catch the words"} sub={round ? round.why : sight ? "Words fall. Touch the right ones with your fingertip in the air, and let the others go." : "Words fall. Tap the right ones, and let the others go."} close={close} /><Button className="mt-4" onClick={start}>{round ? "Play again" : "Start"}</Button></section>;
  return <>
    <div className="fixed inset-0 overflow-hidden">{items.map((f) => <button key={f.id} type="button" ref={(el) => { if (el) nodes.current.set(f.id, el); else nodes.current.delete(f.id); }} onPointerDown={() => take(f)} style={{ left: `${f.x * 100}%`, transform: "translate(-50%, 70px)" }} className="pointer-events-auto absolute top-0 min-h-12 rounded-full border-2 border-brand bg-surface px-4 font-mono font-semibold whitespace-nowrap text-ink shadow-sm">{f.word}</button>)}</div>
    <section className={cx(CARD, "flex items-center gap-4")}><p className="min-w-0 flex-1 font-medium">{round.ask}</p><p className="num text-lg font-semibold" aria-label={`${score} caught`}>{score}</p><p className="num text-muted" aria-label={`${left} seconds left`}>{left} s</p><Button variant="quiet" onClick={close}>Stop</Button></section>
  </>;
}

/** Aethria shows a pose, and the camera sees whether you do it. Meanwhile its arms follow yours. */
function CopyMe({ sight, room, tell, close }: PlayProps) {
  const [list, setList] = useState(() => mixed(COPY).slice(0, 5)), [n, setN] = useState(0), [there, setThere] = useState(false), hold = useRef(makeHold<string>(450)), pose = list[n];
  const go = (did: boolean) => { if (!pose) return; if (did) { chime("star"); room.current?.act(pose.act); } setN(n + 1); if (n + 1 === list.length) { room.current?.burst(); tell("That woke us both up! Now your brain has fresh air, let's get back to it."); } };
  useSight(sight, (s, at) => { const seen = Boolean(s.body && armsOf(s.body, s.aspect)); if (seen !== there) setThere(seen); room.current?.copy(armsOf(s.body, s.aspect)); if (pose && hold.current(pose.ok(lookOf(s)) ? pose.name : null, at).done) go(true); });
  useEffect(() => { const r = room.current; return () => r?.copy(null); }, [room]);
  if (!sight) return <section className={CARD}><Top title="Copy me" sub="This one needs your camera, so that Aethria can see you move." close={close} /></section>;
  if (!pose) return <section className={CARD}><Top title="All done" sub="A minute of moving helps you remember what you just read." close={close} /><Button className="mt-4" onClick={() => { setList(mixed(COPY).slice(0, 5)); setN(0); }}>Again</Button></section>;
  return <section className={CARD}><Top title={pose.name} sub={pose.tip} close={close} /><div className="mt-3 flex items-center justify-between gap-3"><p role="status" className="text-sm text-muted">{there ? `Move ${n + 1} of ${list.length}. Aethria moves along with you.` : "Step back a little, until your shoulders and arms are in the picture."}</p><Button variant="quiet" onClick={() => go(false)}>Skip</Button></div></section>;
}

/** Drawing with one finger in the air, or on the screen. Aethria then says what it is. */
function AirDraw({ sight, at, close, show }: PlayProps & { show: (picture: Blob) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), pen = useRef<{ x: number; y: number } | null>(null), ink = useRef(""), [drawn, setDrawn] = useState(false), lost = useRef(0), box = useRef({ l: 1e9, t: 1e9, r: 0, b: 0, long: 0 });
  useEffect(() => { const c = canvas.current!, k = Math.min(2, devicePixelRatio); c.width = c.clientWidth * k; c.height = c.clientHeight * k; const g = c.getContext("2d")!; g.scale(k, k); g.lineCap = g.lineJoin = "round"; g.lineWidth = 9; ink.current = getComputedStyle(c).color; }, []);
  const to = (p: { x: number; y: number } | null) => { const g = canvas.current?.getContext("2d"); if (!g || !p) { pen.current = null; return; } if (pen.current) { g.strokeStyle = ink.current; g.beginPath(); g.moveTo(pen.current.x, pen.current.y); g.lineTo(p.x, p.y); g.stroke(); const b = box.current; for (const q of [pen.current, p]) { b.l = Math.min(b.l, q.x); b.t = Math.min(b.t, q.y); b.r = Math.max(b.r, q.x); b.b = Math.max(b.b, q.y); } b.long += Math.hypot(p.x - pen.current.x, p.y - pen.current.y); if (b.long > 80) setDrawn(true); } pen.current = p; };
  useSight(sight, (s) => {
    // The other hand may well be in the picture too. The one that points is the pen.
    const h = s.hands.find((x) => isPointing(x.dots, s.aspect)); if (!h) { if (++lost.current > 3) to(null); return; } lost.current = 0;
    // A hand trembles, so the pen follows it a little behind.
    const p = at(h.dots[8]!), was = pen.current; to(was ? { x: was.x + (p.x - was.x) * 0.5, y: was.y + (p.y - was.y) * 0.5 } : p);
  });
  const clear = () => { const c = canvas.current!; c.getContext("2d")!.clearRect(0, 0, c.width, c.height); box.current = { l: 1e9, t: 1e9, r: 0, b: 0, long: 0 }; setDrawn(false); };
  /** Only the drawing, without the empty space around it, so that a small one is easy to see too. */
  const send = () => { const c = canvas.current!, d = c.width / c.clientWidth, b = box.current, x = (b.l - 30) * d, y = (b.t - 30) * d, w = (b.r - b.l + 60) * d, h = (b.b - b.t + 60) * d, k = 640 / Math.max(w, h), out = document.createElement("canvas"); out.width = Math.max(200, w * k); out.height = Math.max(200, h * k); const g = out.getContext("2d")!; g.fillStyle = "white"; g.fillRect(0, 0, out.width, out.height); g.drawImage(c, x, y, w, h, (out.width - w * k) / 2, (out.height - h * k) / 2, w * k, h * k); out.toBlob((b) => { if (b) show(b); }, "image/jpeg", 0.85); };
  const spot = (e: React.PointerEvent) => ({ x: e.clientX, y: e.clientY });
  return <>
    <canvas ref={canvas} aria-label="Your drawing" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); to(null); to(spot(e)); }} onPointerMove={(e) => { if (e.buttons) to(spot(e)); }} onPointerUp={() => to(null)} className="pointer-events-auto fixed inset-0 size-full touch-none text-brand" />
    <section className={cx(CARD, "relative")}><Top title="Draw in the air" sub={sight ? "Point with one finger to draw. Open your hand to lift the pen. Your finger on the screen works too." : "Draw with your finger or the mouse."} close={close} /><div className="mt-4 flex flex-wrap gap-2"><Button disabled={!drawn} onClick={send}>Guess what it is</Button><Button variant="secondary" disabled={!drawn} onClick={clear}>Clear</Button></div></section>
  </>;
}

/** Aethria hops onto an open palm, and goes where the hand goes. */
function OnMyHand({ sight, room, at, close }: PlayProps) {
  const [on, setOn] = useState(false), last = useRef(0);
  useSight(sight, (s, now) => {
    const h = s.hands.find((x) => x.fingers >= 4);
    if (h) { const p = palmOf(h.dots, s.aspect), top = at({ x: p.x, y: p.y - p.long }), mid = at(p); room.current?.stand({ x: mid.x, y: mid.y, wide: Math.abs(mid.y - top.y) }); last.current = now; if (!on) setOn(true); }
    else if (on && now - last.current > 700) { room.current?.stand(null); setOn(false); }
  });
  useEffect(() => { const r = room.current; return () => r?.stand(null); }, [room]);
  return <section className={CARD}><Top title={on ? "Got you!" : "Hold Aethria"} sub={!sight ? "This one needs your camera, so that Aethria can find your hand." : on ? "Move your hand slowly. Close it, and Aethria hops down." : "Show the camera your open palm, fingers spread."} close={close} /></section>;
}

export type PlayName = "quiz" | "catch" | "copy" | "draw" | "hold";
export const PLAYS: { name: PlayName; title: string; about: string }[] = [
  { name: "quiz", title: "Finger quiz", about: "Five questions, answered with your fingers" }, { name: "catch", title: "Catch the words", about: "Catch keywords out of the air" },
  { name: "draw", title: "Draw in the air", about: "Aethria guesses what it is" }, { name: "copy", title: "Copy me", about: "A one minute stretch break" }, { name: "hold", title: "Hold Aethria", about: "It stands on your palm" },
];
export function Play({ name, show, ...p }: PlayProps & { name: PlayName; show: (picture: Blob) => void }) {
  return name === "quiz" ? <FingerQuiz {...p} /> : name === "catch" ? <CatchWords {...p} /> : name === "copy" ? <CopyMe {...p} /> : name === "draw" ? <AirDraw {...p} show={show} /> : <OnMyHand {...p} />;
}
