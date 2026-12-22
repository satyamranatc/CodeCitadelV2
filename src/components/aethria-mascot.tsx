"use client";
import { useEffect, useId, useRef, useState } from "react";
import { DIZZY, SAYS, WOKE } from "@/lib/aethria-fun";
import { cx } from "./ui";

type Mood = "calm" | "hop" | "spin" | "sneeze" | "juggle" | "dizzy" | "sleep" | "think";
/** Small things it does by itself, and how long each takes. */
const ANTICS: [Mood, number][] = [["hop", 1100], ["spin", 1000], ["sneeze", 1500], ["juggle", 2600]];
const pick = <X,>(list: readonly X[]) => list[Math.floor(Math.random() * list.length)]!;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The drawing: a little crystal A with a ribbon for arms, like Aethria's picture. */
function Body({ mood }: { mood: Mood }) {
  const id = useId(), body = `url(#${id}b)`, wave = `url(#${id}w)`, shut = mood === "sleep" || mood === "sneeze" || mood === "hop";
  return (
    <svg viewBox="0 0 120 132" className="ae size-full overflow-visible" data-mood={mood} aria-hidden>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8b7bff" /><stop offset="0.5" stopColor="#6d5ef0" /><stop offset="1" stopColor="#59c8f0" /></linearGradient>
        <linearGradient id={`${id}w`} x1="0" x2="1"><stop offset="0" stopColor="#4f46e5" /><stop offset="0.5" stopColor="#5cc9f5" /><stop offset="1" stopColor="#e3a6f5" /></linearGradient>
      </defs>
      <ellipse className="ae-shadow" cx="60" cy="126" rx="26" ry="4" fill="#4338ca" opacity="0.16" />
      <g className="ae-all">
        <g className="ae-crown"><ellipse cx="60" cy="13" rx="17" ry="4.5" fill="none" stroke="#e0b040" strokeWidth="2.6" /><path d="M60 3l1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-1.9-3.5 1.9.8-3.9-2.9-2.7 3.9-.5z" fill="#f2c94c" /></g>
        <path d="M44 106q-2 12-9 13h16q3-5 3-13zM76 106q2 12 9 13H69q-3-5-3-13z" fill="#4f46e5" />
        <path d="M49 28Q60 17 71 28L99 96q4 14-11 15H32q-15-1-11-15z" fill={body} />
        <path d="M49 28Q60 17 62 24L45 80 21 97z" fill="#fff" opacity="0.2" /><path d="M71 28l28 68-17-9z" fill="#312e81" opacity="0.12" />
        <g><path d="M22 90C8 88 5 78 9 72" fill="none" stroke="#6d6cf0" strokeWidth="7" strokeLinecap="round" /></g>
        <path className="ae-ribbon" d="M20 92c14-13 26 6 40-2s24-14 41-4" fill="none" stroke={wave} strokeWidth="9" strokeLinecap="round" />
        <g className="ae-wave"><path d="M99 87c12-1 15-10 12-18" fill="none" stroke="#e3a6f5" strokeWidth="7" strokeLinecap="round" /></g>
        <g fill="#ffb3d1" opacity="0.75"><ellipse cx="41" cy="73" rx="5" ry="3" /><ellipse cx="79" cy="73" rx="5" ry="3" /></g>
        {mood === "dizzy" ? <g fill="none" stroke="#1e1b4b" strokeWidth="2.6" strokeLinecap="round"><path d="M44 58l9 9m0-9l-9 9M67 58l9 9m0-9l-9 9" /></g>
          : shut ? <g fill="none" stroke="#1e1b4b" strokeWidth="3" strokeLinecap="round"><path d={mood === "sleep" ? "M43 63q6 5 12 0M65 63q6 5 12 0" : "M43 65q6-7 12 0M65 65q6-7 12 0"} /></g>
          : <g className="ae-eyes"><g className="ae-blink"><ellipse cx="49" cy="62" rx="7" ry="8.5" fill="#fff" /><ellipse cx="71" cy="62" rx="7" ry="8.5" fill="#fff" /><g className="ae-look"><circle cx="49" cy="63" r="4.4" fill="#1e1b4b" /><circle cx="71" cy="63" r="4.4" fill="#1e1b4b" /><circle cx="50.6" cy="61" r="1.5" fill="#fff" /><circle cx="72.6" cy="61" r="1.5" fill="#fff" /></g></g></g>}
        {mood === "sneeze" || mood === "dizzy" ? <ellipse cx="60" cy="77" rx="3.6" ry="4.2" fill="#1e1b4b" /> : mood === "sleep" || mood === "think" ? <circle cx="60" cy="76" r="2.2" fill="#1e1b4b" /> : <path d="M54 74q6 7 12 0" fill="none" stroke="#1e1b4b" strokeWidth="2.8" strokeLinecap="round" />}
      </g>
      {mood === "sleep" && <g className="ae-zs" fill="#6d5ef0" fontWeight="700"><text x="88" y="36" fontSize="13">z</text><text x="98" y="24" fontSize="17">z</text></g>}
      {mood === "sneeze" && <g className="ae-bits">{["#f2c94c", "#5cc9f5", "#e3a6f5", "#8b7bff", "#ffb3d1", "#34c3a6"].map((c, i) => <circle key={c} cx="60" cy="80" r="3.4" fill={c} style={{ "--x": `${(i - 2.5) * 20}px`, "--y": `${-18 - (i % 3) * 16}px` } as React.CSSProperties} />)}</g>}
      {mood === "juggle" && <g className="ae-planets">{["#f2994a", "#5cc9f5", "#34c3a6"].map((c, i) => <g key={c} style={{ animationDelay: `${i * -290}ms` }}><circle cx="60" cy="2" r="6" fill={c} />{i === 0 && <ellipse cx="60" cy="2" rx="10" ry="2.6" fill="none" stroke="#e0b040" strokeWidth="1.8" />}</g>)}</g>}
    </svg>
  );
}

/** A still-standing one for small places, such as beside the dots while Aethria writes. */
export const AethriaMini = ({ className }: { className?: string }) => <span className={cx("inline-block shrink-0", className)}><Body mood="think" /></span>;

/** Follows the pointer with its eyes, gets up to small things by itself, talks back when tapped, and dozes off when nothing happens. */
export function AethriaMascot({ className = "size-28", quiet = false }: { className?: string; /** No speech bubble. */ quiet?: boolean }) {
  const [mood, setMood] = useState<Mood>("calm"), [line, setLine] = useState(""), box = useRef<HTMLButtonElement>(null), taps = useRef<number[]>([]), back = useRef(0), hush = useRef(0), seen = useRef(0);
  const act = (m: Mood, ms: number) => { clearTimeout(back.current); setMood(m); back.current = window.setTimeout(() => setMood("calm"), ms); };
  useEffect(() => {
    seen.current = Date.now();
    const look = (e: PointerEvent) => {
      seen.current = Date.now();
      const b = box.current; if (!b) return;
      const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), far = Math.max(60, Math.hypot(dx, dy));
      b.style.setProperty("--lx", `${(dx / far) * 2.6}px`); b.style.setProperty("--ly", `${(dy / far) * 3}px`);
    };
    // Nothing moves by itself for people who asked for less motion, or in a tab nobody is looking at.
    const tick = setInterval(() => {
      if (document.hidden || still()) return;
      if (Date.now() - seen.current > 45_000) { clearTimeout(back.current); setMood("sleep"); return; }
      const [m, ms] = pick(ANTICS); clearTimeout(back.current); setMood(m); back.current = window.setTimeout(() => setMood("calm"), ms);
    }, 9000);
    addEventListener("pointermove", look, { passive: true });
    return () => { clearInterval(tick); clearTimeout(back.current); clearTimeout(hush.current); removeEventListener("pointermove", look); };
  }, []);
  const tap = () => {
    const now = Date.now(); seen.current = now; taps.current = [...taps.current.filter((t) => now - t < 2500), now];
    const dizzy = taps.current.length >= 6, say = dizzy ? DIZZY : mood === "sleep" ? WOKE : pick(SAYS.filter((s) => s !== line));
    if (dizzy) { taps.current = []; act("dizzy", 2600); } else act(...pick(ANTICS));
    setLine(say); clearTimeout(hush.current); hush.current = window.setTimeout(() => setLine(""), 5000);
  };
  return (
    <span className="relative inline-flex flex-col items-center">
      {!quiet && <span role="status" className="pointer-events-none flex min-h-14 w-56 items-end justify-center text-center text-sm">{line && <span key={line} className="animate-[pop_200ms_ease-out] rounded-2xl border border-line bg-surface px-3 py-1.5 text-ink shadow-xs">{line}</span>}</span>}
      <button ref={box} type="button" onClick={tap} aria-label="Tap Aethria" className={cx("cursor-pointer rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-brand", className)}><Body mood={mood} /></button>
    </span>
  );
}
