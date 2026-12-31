"use client";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { REACTS, SAYS } from "@/lib/aethria-fun";
import { hourInIndia } from "@/lib/format";
import { isMovie, isOutfit, MOVIES, PROPS, SKIN, type Outfit } from "@/lib/aethria-moods";
import { dressed, openWardrobe, Worn } from "./aethria-wardrobe";
import { chime } from "./chime";
import { askTilt, onTilt } from "./tilt";
import { cx } from "./ui";

/** `fly` is for the one that walks about the site: its face in the air, with the movement left to whoever carries it. */
export type Mood = "fly" | "run" | "calm" | "hop" | "spin" | "sneeze" | "juggle" | "dizzy" | "sleep" | "think" | "held" | "love" | "wink" | "star" | "startled" | "cool" | "sing" | "talk" | "peek" | "poof" | "gone" | "twin" | "bubble" | "gold" | Outfit;
/** Small things it does by itself, and how long each takes. */
const ANTICS: [Mood, number][] = [["hop", 1100], ["spin", 1000], ["sneeze", 1500], ["juggle", 2600], ["cool", 2800], ["sing", 2800], ["peek", 2600], ["poof", 1700], ["twin", 2600], ["bubble", 2400], ["wink", 900], ["star", 1400], ...PROPS, ...MOVIES];
/** The ones that suit a kind word. An angry green giant doesn't. */
const GENTLE: Mood[] = ["hop", "sing", "bubble", "wink", "star", "cheer", "dance", "namaste"];
const pick = <X,>(list: readonly X[]) => list[Math.floor(Math.random() * list.length)]!;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const never = () => () => {};
const late = () => { const h = hourInIndia(); return h >= 22 || h < 5; };
const BITS = ["#f2c94c", "#5cc9f5", "#e3a6f5", "#8b7bff", "#ffb3d1", "#34c3a6", "#f2994a", "#6d5ef0"];
const HEART = "M0 3.6C-6-1-4.4-6 0-3 4.4-6 6-1 0 3.6Z", INK = "#1e1b4b";

/** Eyes shut because life is good. */
const HAPPY = ["drink", "chai", "stretch", "dance", "cheer", "namaste"];
function Eyes({ mood }: { mood: Mood }) {
  if (mood === "dizzy") return <path d="M44 58l9 9m0-9l-9 9M67 58l9 9m0-9l-9 9" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />;
  if (mood === "love") return <g className="ae-hearts" fill="#f0447c">{[49, 71].map((x) => <g key={x} transform={`translate(${x} 63) scale(1.75)`}><path d={HEART} /></g>)}</g>;
  const closed = mood === "sleep" ? "M43 63q6 5 12 0M65 63q6 5 12 0" : ["sneeze", "hop", "sing", ...HAPPY].includes(mood) ? "M43 65q6-7 12 0M65 65q6-7 12 0" : "";
  if (closed) return <path d={closed} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />;
  const wide = mood === "held" || mood === "startled", ry = wide ? 10 : 8.5, r = wide ? 3.2 : 4.4;
  return (
    <g className="ae-blink">
      <ellipse cx="49" cy="62" rx="7.4" ry={ry} fill="#fff" />{mood !== "wink" && <ellipse cx="71" cy="62" rx="7.4" ry={ry} fill="#fff" />}
      <g className="ae-look">{(mood === "wink" ? [49] : [49, 71]).map((x) => <g key={x} className="ae-pupil"><circle cx={x} cy="63" r={r} fill={INK} /><circle cx={x + 1.6} cy="61" r="1.6" fill="#fff" /><circle cx={x - 1.5} cy="65" r="0.8" fill="#fff" opacity="0.8" /></g>)}</g>
      {mood === "wink" && <path d="M65 64q6-6 12 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />}
    </g>
  );
}
function Mouth({ mood }: { mood: Mood }) {
  if (["sneeze", "dizzy", "sing", "talk", "startled", "stretch", "clock"].includes(mood)) return <ellipse className={mood === "sing" || mood === "talk" ? "ae-la" : undefined} cx="60" cy="77" rx="3.6" ry="4.4" fill={INK} />;
  if (mood === "hulk" || mood === "iron") return null;
  if (mood === "wick" || mood === "robot" || mood === "bat" || mood === "grid") return <path d="M55 77h10" stroke={mood === "grid" ? "#bffaff" : INK} strokeWidth="2.8" strokeLinecap="round" />;
  if (mood === "sleep" || mood === "think" || mood === "bubble" || mood === "drink" || mood === "read") return <circle cx="60" cy="76" r="2.2" fill={INK} />;
  if (mood === "held") return <path d="M53 78q3.5-4 7 0t7 0" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />;
  if (["love", "hop", "gold", "star", "fly", "run", "dance", "cheer", "player"].includes(mood)) return <><path d="M52.5 73.500h15q-1 8.5-7.5 8.500t-7.5-8.500z" fill={INK} /><path d="M56 80q4-3 8 0-4 3.4-8 0z" fill="#ff8fb5" /></>;
  return <path d={mood === "cool" ? "M55 76q6 4 11-2" : "M54 74q6 7 12 0"} fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />;
}
/** The drawing: a little crystal A with a ribbon for arms, like Aethria's picture. */
export function AethriaBody({ mood, cap }: { mood: Mood; /** A sleeping cap instead of the crown. */ cap?: boolean }) {
  const id = useId(), body = `url(#${id}b)`, wave = `url(#${id}w)`, movie = isMovie(mood) ? mood : null, worn = isOutfit(mood) ? mood : null, bits = mood === "sneeze" || mood === "poof" || mood === "gone" || mood === "gold" || mood === "bubble";
  return (
    <svg viewBox="0 0 120 132" className="ae size-full overflow-visible" data-mood={mood} aria-hidden>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1">{(mood === "gold" ? ["#fff0b3", "#f2c233", "#d98f1f"] : (worn && SKIN[worn]) || ["#9a8bff", "#6d5ef0", "#59c8f0"]).map((c, i) => <stop key={c} offset={i / 2} stopColor={c} />)}</linearGradient>
        <linearGradient id={`${id}w`} x1="0" x2="1"><stop offset="0" stopColor="#4f46e5" /><stop offset="0.5" stopColor="#5cc9f5" /><stop offset="1" stopColor="#e3a6f5" /></linearGradient>
        <radialGradient id={`${id}g`}><stop offset="0" stopColor="#fff" stopOpacity="0.5" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse className="ae-shadow" cx="60" cy="126" rx="26" ry="4" fill="#4338ca" opacity="0.16" />
      {worn && <Worn part="behind" as={worn} />}
      <g className="ae-lean"><g className="ae-all" id={`${id}all`}>
        {worn && <Worn part="cape" as={worn} />}
        {movie ? null : cap ? <g className="ae-crown"><path d="M46 25Q58 0 84 10q7 3 8 13-8-7-15-4 0 3-3 7Q60 18 46 25z" fill="#4f46e5" /><path d="M45 27q15-9 30 0" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" /><circle cx="92" cy="25" r="4.5" fill="#fff" /></g>
          : <g className="ae-crown"><ellipse cx="60" cy="13" rx="17" ry="4.5" fill="none" stroke="#e0b040" strokeWidth="2.6" /><path className="ae-star" d="M60 3l1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-1.9-3.5 1.9.8-3.9-2.9-2.7 3.9-.5z" fill="#f2c94c" /></g>}
        <path className="ae-feet" d="M44 106q-2 12-9 13h16q3-5 3-13zM76 106q2 12 9 13H69q-3-5-3-13z" fill="#4f46e5" />
        <path d="M49 28Q60 17 71 28L99 96q4 14-11 15H32q-15-1-11-15z" fill={body} />
        <path d="M49 28Q60 17 62 24L45 80 21 97z" fill="#fff" opacity="0.2" /><path d="M71 28l28 68-17-9z" fill="#312e81" opacity="0.12" /><ellipse cx="60" cy="62" rx="26" ry="24" fill={`url(#${id}g)`} />
        <path className="ae-arm" d="M22 90C8 88 5 78 9 72" fill="none" stroke="#6d6cf0" strokeWidth="7" strokeLinecap="round" />
        <path className="ae-ribbon" d="M20 92c14-13 26 6 40-2s24-14 41-4" fill="none" stroke={wave} strokeWidth="9" strokeLinecap="round" />
        <g className="ae-wave"><path d="M99 87c12-1 15-10 12-18" fill="none" stroke="#e3a6f5" strokeWidth="7" strokeLinecap="round" /></g>
        <g className="ae-blush" fill="#ff9cc4"><ellipse cx="40" cy="74" rx="5.5" ry="3.2" /><ellipse cx="80" cy="74" rx="5.5" ry="3.2" /></g>
        <Eyes mood={mood} /><Mouth mood={mood} />
        {worn && <Worn part="costume" as={worn} />}
        {mood === "cool" && <g className="ae-shades"><path d="M38 56h20v6q-1 9-10 9t-10-9zM62 56h20v6q0 9-10 9t-10-9z" fill={INK} /><path d="M57 58h6" stroke={INK} strokeWidth="3" /><path d="M42 59l5 8M66 59l5 8" stroke="#fff" strokeWidth="1.8" opacity="0.55" strokeLinecap="round" /></g>}
        {mood === "bubble" && <circle className="ae-gum" cx="60" cy="78" r="15" fill="#ff9cc4" opacity="0.85" />}
      </g></g>
      {worn && <Worn part="effects" as={worn} />}
      {mood === "twin" && <use href={`#${id}all`} className="ae-twin" />}
      {mood === "sleep" && <g className="ae-zs" fill="#6d5ef0" fontWeight="700"><text x="88" y="36" fontSize="13">z</text><text x="98" y="24" fontSize="17">z</text></g>}
      {mood === "sing" && <g className="ae-zs" fill="#6d5ef0" fontWeight="700"><text x="92" y="50" fontSize="17">♪</text><text x="14" y="38" fontSize="21">♫</text></g>}
      {mood === "startled" && <path className="ae-bang" d="M101 20l-5 12M110 30l-10 7M19 20l5 12M10 30l10 7" stroke="#f2994a" strokeWidth="3.4" strokeLinecap="round" />}
      {mood === "love" && <g className="ae-up" fill="#f0447c">{[[20, 34], [100, 26], [92, 58], [14, 66]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) scale(1.6)`}><path d={HEART} style={{ animationDelay: `${i * 260}ms` }} /></g>)}</g>}
      {bits && <g className="ae-bits" data-from={mood}>{BITS.map((c, i) => { const a = (i / BITS.length) * Math.PI * 2; return <circle key={c} cx="60" cy={mood === "sneeze" || mood === "bubble" ? 80 : 66} r="3.6" fill={c} style={{ "--x": `${Math.cos(a) * 58}px`, "--y": `${Math.sin(a) * 50 - (mood === "sneeze" ? 26 : 0)}px` } as React.CSSProperties} />; })}</g>}
      {mood === "juggle" && <g className="ae-planets">{["#f2994a", "#5cc9f5", "#34c3a6"].map((c, i) => <g key={c} style={{ animationDelay: `${i * -290}ms` }}><circle cx="60" cy="2" r="6" fill={c} />{i === 0 && <ellipse cx="60" cy="2" rx="10" ry="2.6" fill="none" stroke="#e0b040" strokeWidth="1.8" />}</g>)}</g>}
    </svg>
  );
}

/** A still-standing one for small places, such as beside the dots while Aethria writes. */
export const AethriaMini = ({ className }: { className?: string }) => <span className={cx("inline-block shrink-0", className)}><AethriaBody mood="think" /></span>;

/** An act asked for from outside. It begins when `n` changes. */
export interface Cue { n: number; mood: Mood; ms: number; line: string }

/**
 * Aethria in person. It watches the pointer and leans towards it, gets up to small things by itself, and answers what is done to it: a tap
 * on the star, the eye or the belly, a stroke, being picked up, shaken or thrown. It hangs on a spring, so it always comes home.
 */
export function AethriaMascot({ className = "size-28", quiet = false, stage = false, gentle = false, cue = null, onSay }: { className?: string; /** No speech bubble. */ quiet?: boolean; /** On the landing page: it leans with the phone, and what is done to it makes a sound, unless something around it makes the sounds. */ stage?: boolean | "silent"; /** Only small, sweet things by itself: no costumes. */ gentle?: boolean; cue?: Cue | null; /** Somebody else shows what it says. */ onSay?: (line: string) => void }) {
  const [mood, setMood] = useState<Mood>("calm"), [line, setLine] = useState(""), box = useRef<HTMLButtonElement>(null), night = useSyncExternalStore(never, late, () => false);
  // Everything that changes many times a second stays out of React.
  const me = useRef({ mood: "calm" as Mood, back: 0, hush: 0, seen: 0, taps: [] as number[], bag: [] as [Mood, number][], x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, down: null as null | { x: number; y: number; id: number }, dragged: false, turns: [] as number[], way: 0, px: 0, py: 0, pt: 0, frame: 0, last: 0, scared: 0, hold: 0, said: "" }).current;
  const set = (m: Mood) => { me.mood = m; setMood(m); };
  const act = (m: Mood, ms: number) => { clearTimeout(me.back); set(m); me.back = window.setTimeout(() => set("calm"), ms); };
  /** The same for something a person did, so it may be heard. What it does by itself is always silent. */
  const answer = (m: Mood, ms: number) => { act(m, ms); if (stage === true) chime(m === "gone" ? "poof" : m); };
  const say = (list: readonly string[]) => { const l = list.length > 1 ? pick(list.filter((s) => s !== me.said)) : list[0]!; me.said = l; if (onSay) return onSay(l); setLine(l); clearTimeout(me.hush); me.hush = window.setTimeout(() => setLine(""), 5000); };
  /** Every antic once, in a new order, before any comes back. */
  const next = () => { if (!me.bag.length) me.bag = ANTICS.filter(([m]) => (!gentle || GENTLE.includes(m)) && (dressed() || !isOutfit(m))).sort(() => Math.random() - 0.5); return me.bag.pop()!; };
  function swing(now: number) {
    const b = box.current, dt = Math.min(0.032, (now - me.last) / 1000 || 0.016), pull = me.down ? 420 : 150, drag = me.down ? 30 : 8; me.last = now;
    me.vx += ((me.tx - me.x) * pull - me.vx * drag) * dt; me.vy += ((me.ty - me.y) * pull - me.vy * drag) * dt; me.x += me.vx * dt; me.y += me.vy * dt;
    const rest = !me.down && Math.abs(me.x - me.tx) + Math.abs(me.y - me.ty) < 0.4 && Math.abs(me.vx) + Math.abs(me.vy) < 6;
    if (rest) { me.x = me.tx; me.y = me.ty; me.vx = me.vy = 0; }
    if (b) b.style.transform = rest && !me.x && !me.y ? "" : `translate(${me.x.toFixed(1)}px, ${me.y.toFixed(1)}px) rotate(${Math.max(-28, Math.min(28, me.vx * 0.035)).toFixed(1)}deg)`;
    me.frame = rest || !b ? 0 : requestAnimationFrame(swing);
  }
  /** How often the pointer has turned back in the last moments: a stroke when it hovers, a shake when it holds. */
  function turned(dx: number, now: number) { const way = Math.abs(dx) < 2 ? 0 : Math.sign(dx); if (way && way !== me.way) { me.way = way; me.turns = [...me.turns.filter((t) => now - t < 1400), now]; } return me.turns.length; }

  const live = useRef({ act, answer, say, next, set, swing }); useEffect(() => { live.current = { act, answer, say, next, set, swing }; });
  useEffect(() => { if (!cue) return; me.seen = Date.now(); live.current.answer(cue.mood, cue.ms); live.current.say([cue.line]); }, [cue, me]);
  // A tilted phone is a tilted floor: it looks, leans and slides that way.
  useEffect(() => { if (!stage) return; return onTilt((x, y) => {
    const b = box.current; if (!b || me.down) return;
    if (Math.hypot(x, y) > 0.3) me.seen = Date.now();
    b.style.setProperty("--lx", `${(x * 3).toFixed(1)}px`); b.style.setProperty("--ly", `${(y * 3.4).toFixed(1)}px`); b.style.setProperty("--lean", `${(x * 16).toFixed(1)}deg`);
    me.tx = x * b.offsetWidth * 0.2; me.ty = y * b.offsetWidth * 0.05;
    if (!me.frame && Math.abs(me.tx - me.x) + Math.abs(me.ty - me.y) > 0.6) { me.last = performance.now(); me.frame = requestAnimationFrame(live.current.swing); }
  }); }, [stage, me]);
  useEffect(() => {
    me.seen = Date.now(); let timer = 0; const dress = window.setTimeout(openWardrobe, 2500);
    const look = (e: PointerEvent) => {
      const b = box.current, now = Date.now(), speed = Math.hypot(e.clientX - me.px, e.clientY - me.py) / Math.max(1, now - me.pt); me.seen = now; me.px = e.clientX; me.py = e.clientY; me.pt = now;
      if (!b) return;
      const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), gap = Math.hypot(dx, dy), far = Math.max(60, gap);
      b.style.setProperty("--lx", `${(dx / far) * 3}px`); b.style.setProperty("--ly", `${(dy / far) * 3.4}px`);
      b.style.setProperty("--lean", gap < 320 && !still() ? `${((dx / 320) * 7).toFixed(1)}deg` : "0deg"); b.style.setProperty("--pupil", gap < r.width ? "1.22" : "1");
      if (me.mood === "sleep" && gap < r.width) { live.current.act("startled", 900); live.current.say(REACTS.woke); return; }
      // Somebody rushing at it makes it jump, but not all the time.
      if (!still() && !me.down && me.mood === "calm" && gap < r.width * 0.9 && speed > 3.2 && now - me.scared > 20_000) { me.scared = now; live.current.act("startled", 900); live.current.say(REACTS.startled); }
    };
    // Nothing moves by itself for people who asked for less motion, or in a tab nobody is looking at. The wait is never the same, so it stays a surprise.
    const wait = () => { timer = window.setTimeout(() => {
      wait();
      if (document.hidden || still() || me.down) return;
      if (Date.now() - me.seen > 45_000) { clearTimeout(me.back); live.current.set("sleep"); return; }
      if (me.mood === "calm") live.current.act(...live.current.next());
    }, 5000 + Math.random() * 7000); };
    wait(); addEventListener("pointermove", look, { passive: true });
    return () => { clearTimeout(timer); clearTimeout(dress); clearTimeout(me.back); clearTimeout(me.hush); clearTimeout(me.hold); cancelAnimationFrame(me.frame); me.frame = 0; removeEventListener("pointermove", look); };
  }, [me]);

  const love = () => { me.turns = []; answer("love", 2400); say(REACTS.love); };
  const move = (e: React.PointerEvent) => {
    const now = Date.now(), n = turned(e.movementX, now);
    if (!me.down) { if (n >= 5 && e.pointerType === "mouse" && me.mood !== "love") love(); return; }
    const dx = e.clientX - me.down.x, dy = e.clientY - me.down.y, far = Math.hypot(dx, dy);
    if (!me.dragged && far < 7) return;
    if (!me.dragged) { me.dragged = true; me.turns = []; clearTimeout(me.hold); clearTimeout(me.back); set("held"); if (stage === true) chime("held"); say(REACTS.held); }
    if (still()) return;
    // It stretches less the further it is pulled, like something on elastic.
    const k = (170 * (1 - Math.exp(-far / 170))) / Math.max(1, far); me.tx = dx * k; me.ty = dy * k;
    if (!me.frame) { me.last = performance.now(); me.frame = requestAnimationFrame(swing); }
  };
  const up = () => {
    clearTimeout(me.hold); if (!me.down) return;
    me.down = null; me.tx = me.ty = 0; if (!me.dragged) return;
    const shaken = me.turns.length >= 5, fast = Math.hypot(me.vx, me.vy) > 900; me.turns = [];
    if (shaken) { answer("dizzy", 2600); say(REACTS.shaken); } else if (fast) { answer("gone", 2300); say(REACTS.tossed); } else { answer("hop", 1100); say(REACTS.dropped); }
  };
  const tap = (e: React.MouseEvent) => {
    if (stage) askTilt();
    if (me.dragged) { me.dragged = false; return; }
    if (me.mood === "love" && e.detail) return;
    const now = Date.now(), r = box.current!.querySelector("svg")!.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height, touched = e.detail > 0; me.seen = now; me.taps = [...me.taps.filter((t) => now - t < 2500), now];
    if (me.taps.length >= 6) { me.taps = []; answer("dizzy", 2600); return say(REACTS.dizzy); }
    if (me.mood === "sleep") { answer("startled", 900); return say(REACTS.woke); }
    if (Math.random() < 1 / 30) { answer("gold", 3200); return say(REACTS.gold); }
    if (touched && fy < 0.2) { answer("star", 1400); return say(REACTS.star); }
    if (touched && fy > 0.4 && fy < 0.54 && fx > 0.33 && fx < 0.67) { answer("wink", 1300); return say(REACTS.eye); }
    const [m, ms] = next(); answer(m, ms); say(m in REACTS ? REACTS[m as keyof typeof REACTS] : SAYS);
  };
  return (
    <span className="relative inline-flex flex-col items-center select-none">
      {!quiet && <span role="status" className="pointer-events-none flex min-h-14 w-60 items-end justify-center text-center text-sm">{line && <span key={line} className="relative z-10 animate-[pop_200ms_ease-out] rounded-2xl border border-line bg-surface px-3.5 py-2 text-ink shadow-sm">{line}</span>}</span>}
      <button ref={box} type="button" aria-label="Play with Aethria" onClick={tap} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
        onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); me.down = { x: e.clientX, y: e.clientY, id: e.pointerId }; me.dragged = false; me.hold = window.setTimeout(() => { if (me.down && !me.dragged) love(); }, 650); }}
        className={cx("relative cursor-grab touch-pan-y rounded-3xl outline-none select-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-brand active:z-20 active:cursor-grabbing", className)}><AethriaBody mood={mood} cap={night} /></button>
    </span>
  );
}
