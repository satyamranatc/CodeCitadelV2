"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ASKS, checked, checksOf, HEARD, nextCheck, UNHEARD, type Checks } from "@/lib/check-in";
import { AethriaBody, type Mood } from "./aethria-mascot";
import { readyVoice, wakeVoice } from "./check-in-voice";
import { taste } from "./live-call";
import { cx } from "./ui";

const KEY = "aethria-check-in";
const recall = (): Partial<Checks> | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Checks> | null; } catch { return null; } };
const remember = (c: Checks) => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* It forgets, that is all. */ } };
/** How long someone must have left the keyboard and the pointer's button alone, and how often it looks again when they haven't. */
const REST_MS = 6000, AGAIN_MS = 4000;
/** A class always has sound, so unlike on the rest of the site (`isBusy`) that doesn't count. */
const occupied = () => document.hidden || Boolean(document.querySelector("[data-keep], dialog[open], [role='dialog'], [role='alertdialog'], [role='menu']")) || Boolean(getSelection()?.toString());

/** Once or twice in a live class Aethria looks in on a student. It waits while they type, talk or have a question to answer (`hold`), and nobody is told what they said. It asks out loud only where the class itself can be heard (`aloud`): a laptop in a quiet classroom stays quiet. */
export function LiveCheckIn({ session, hold, aloud }: { session: string; hold: boolean; aloud: boolean }) {
  const [out, setOut] = useState<{ over: Element; nth: number; aloud: boolean } | null>(null), held = useRef(hold), heard = useRef(aloud);
  useEffect(() => { held.current = hold; heard.current = aloud; }, [hold, aloud]);
  useEffect(() => { addEventListener("click", wakeVoice, { capture: true, once: true }); return () => removeEventListener("click", wakeVoice, true); }, []);
  useEffect(() => {
    if (out) return;
    let timer = 0, touched = Date.now();
    const used = () => { touched = Date.now(); };
    const ask = () => {
      if (held.current || occupied() || Date.now() - touched < REST_MS) { timer = window.setTimeout(ask, AGAIN_MS); return; }
      // Read again: the class may be open in another tab, where it has just been.
      const now = Date.now(), c = checksOf(recall(), session, now), wait = nextCheck(c, now, 0);
      if (wait === null) return;
      if (wait > 60_000) { timer = window.setTimeout(ask, wait); return; }
      remember(checked(c, now));
      // In full screen the browser shows nothing outside the box that fills it.
      setOut({ over: document.fullscreenElement ?? document.body, nth: c.count, aloud: heard.current && taste().aloud });
    };
    const now = Date.now(), c = checksOf(recall(), session, now), wait = nextCheck(c, now, Math.random());
    remember(c);
    if (wait === null) return;
    timer = window.setTimeout(ask, wait);
    addEventListener("keydown", used, true); addEventListener("pointerdown", used, true);
    return () => { clearTimeout(timer); removeEventListener("keydown", used, true); removeEventListener("pointerdown", used, true); };
  }, [session, out]);
  // The teacher's question matters more, and so does what they are saying. Full screen going on or off takes away the place it stands in.
  if (out && hold) setOut(null);
  useEffect(() => { if (!out) return; const end = () => setOut(null); document.addEventListener("fullscreenchange", end); return () => document.removeEventListener("fullscreenchange", end); }, [out]);
  return out && createPortal(<Visit ask={pick(ASKS, out.nth)} loud={out.aloud ? pick(ASKS, out.nth) : ""} yes="Yes, I am!" heard={pick(HEARD, out.nth)} unheard={pick(UNHEARD, out.nth)} stays={STAYS_MS} onGone={() => setOut(null)} />, out.over);
}

const STAR = "M12 1.5l3 6.6 7.2.9-5.3 4.9 1.4 7.1L12 17.5 5.700 21l1.4-7.1L1.800 9l7.200-.9z", DUST = ["#f2c94c", "#e3a6f5", "#5cc9f5", "#8b7bff", "#ffb3d1", "#34c3a6", "#f2994a", "#6d5ef0"];
const STAYS_MS = 14_000, STEPS = 24;
type Spot = { x: number; y: number };
/** An even curve from one place to another, bent by `mid`. */
const curve = (a: Spot, mid: Spot, b: Spot) => Array.from({ length: STEPS + 1 }, (_, i) => { const t = i / STEPS, u = 1 - t; return { x: u * u * a.x + 2 * u * t * mid.x + t * t * b.x, y: u * u * a.y + 2 * u * t * mid.y + t * t * b.y }; });
class Gone extends Error {}
const pick = (all: readonly string[], nth: number) => all[nth % all.length]!;
interface Errand {
  ask: string; /** What she says out loud, or nothing. */ loud: string; yes: string; /** What she says to an answer, and when nobody answers. */ heard: string; unheard: string; stays: number;
  /** It matters more than anything on the page. */ over?: boolean; /** They answered somewhere else. */ done?: boolean; more?: { label: string; run: () => void } | undefined; onYes?: () => void; onGone: () => void;
}

/** It falls in as a star, opens into itself, asks, and leaves as a star again. All of it is `transform` and `opacity` in a layer of its own, so the video under it never has to be laid out again. */
export function Visit({ ask, loud, yes, heard, unheard, stays, over, done: told, more, onYes, onGone }: Errand) {
  const [mood, setMood] = useState<Mood>("fly"), [line, setLine] = useState(""), [asked, setAsked] = useState(false), [talks, setTalks] = useState(false);
  const seat = useRef<HTMLDivElement>(null), star = useRef<SVGSVGElement>(null), dust = useRef<HTMLDivElement>(null), answer = useRef<() => void>(() => {}), near = useRef(false), done = useRef(onGone), early = useRef(false);
  useEffect(() => { done.current = onGone; });
  useEffect(() => { if (told) { early.current = true; answer.current(); } }, [told]);
  useEffect(() => {
    const B = seat.current!, S = star.current!, D = [...dust.current!.children], stop = new AbortController(), playing = new Set<Animation>(), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const run = (el: Element, frames: Keyframe[], o: KeyframeAnimationOptions) => { const a = el.animate(frames, { fill: "both", ...o }); playing.add(a); return a; };
    const play = async (el: Element, frames: Keyframe[], o: KeyframeAnimationOptions) => { try { await run(el, frames, o).finished; } catch { throw new Gone(); } if (stop.signal.aborted) throw new Gone(); };
    const nap = (ms: number) => new Promise<void>((ok, no) => { const t = setTimeout(ok, ms); stop.signal.addEventListener("abort", () => { clearTimeout(t); no(new Gone()); }, { once: true }); });
    const heart = (): Spot => { const r = B.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    /** The star, with dust that follows a little behind and fades. */
    const fly = async (path: Spot[], duration: number, easing: string) => {
      D.forEach((d, i) => run(d, path.map((p, n) => ({ transform: `translate(${p.x - 3}px, ${p.y - 3 + (i % 3) * 4}px) scale(${1.2 - i * 0.1})`, opacity: n === 0 || n === STEPS ? 0 : 0.85 - i * 0.08 })), { duration, delay: 45 * (i + 1), easing }));
      await play(S, path.map((p, i) => ({ transform: `translate(${p.x - 14}px, ${p.y - 14}px) rotate(${i * 22}deg) scale(${0.75 + Math.sin((i / STEPS) * Math.PI) * 0.45})`, opacity: i === 0 ? 0 : 1 })), { duration, easing });
    };
    const burst = (at: Spot) => D.forEach((d, i) => { const a = (i / D.length) * Math.PI * 2; run(d, [{ transform: `translate(${at.x - 3}px, ${at.y - 3}px) scale(1.6)`, opacity: 1 }, { transform: `translate(${at.x - 3 + Math.cos(a) * 62}px, ${at.y - 3 + Math.sin(a) * 56}px) scale(0.3)`, opacity: 0 }], { duration: 750, easing: "cubic-bezier(0.1, 0.7, 0.4, 1)" }); });
    const hideStar = () => run(S, [{ opacity: 1 }, { opacity: 0 }], { duration: 140 });

    async function arrive() {
      if (calm) return play(B, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      const to = heart();
      await fly(curve({ x: to.x - Math.min(260, innerWidth * 0.4), y: -30 }, { x: to.x + 50, y: to.y * 0.25 }, to), 1150, "cubic-bezier(0.4, 0.1, 0.6, 1)");
      hideStar(); burst(to);
      await play(B, [{ opacity: 1, transform: "scale(0) rotate(-160deg)" }, { opacity: 1, transform: "scale(1.16, 1.1) rotate(10deg)", offset: 0.6 }, { opacity: 1, transform: "scale(0.96, 1.03) rotate(-3deg)", offset: 0.82 }, { opacity: 1, transform: "none" }], { duration: 620, easing: "ease-out" });
    }
    async function leave() {
      setLine(""); setAsked(false);
      if (calm) return play(B, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
      const from = heart();
      await play(B, [{ opacity: 1, transform: "none" }, { opacity: 1, transform: "translateY(5px) scale(1.12, 0.84)", offset: 0.35 }, { opacity: 1, transform: "translateY(-12px) scale(0) rotate(200deg)" }], { duration: 480, easing: "ease-in" });
      burst(from);
      await fly(curve(from, { x: from.x - 70, y: from.y * 0.7 }, { x: from.x + 30, y: -40 }), 950, "cubic-bezier(0.5, 0, 0.8, 0.6)");
    }
    async function visit() {
      const voice = loud ? readyVoice(loud, setTalks) : null; if (voice) stop.signal.addEventListener("abort", voice.stop, { once: true });
      await arrive(); setMood("calm"); setLine(ask); setAsked(true); voice?.say();
      const said = await new Promise<boolean>((ok, no) => {
        answer.current = () => ok(true); if (early.current) ok(true); stop.signal.addEventListener("abort", () => no(new Gone()), { once: true });
        // It never goes from under a pointer that is on its way to answer.
        void (async () => { await nap(stays); while (near.current) await nap(500); ok(false); })().catch(() => {});
      });
      voice?.stop(); setAsked(false); setMood(said ? "love" : "wink"); const last = said ? heard : unheard; setLine(last);
      if (last) await nap(said ? 1700 : 2200); await leave();
    }
    const begin = setTimeout(() => visit().then(() => done.current(), (e: unknown) => { if (!(e instanceof Gone)) { console.warn("[aethria]", e); done.current(); } }), 0);
    return () => { clearTimeout(begin); stop.abort(); playing.forEach((a) => a.cancel()); };
  }, [ask, loud, heard, unheard, stays]);
  const reply = () => { if (asked) onYes?.(); answer.current(); };
  return (
    <div data-check-in className={cx("pointer-events-none fixed inset-0 overflow-hidden print:hidden", over ? "z-60" : "z-40")}>
      <div ref={dust} aria-hidden>{DUST.map((c) => <span key={c} className="absolute top-0 left-0 size-1.5 rounded-full opacity-0" style={{ background: c }} />)}</div>
      <svg ref={star} aria-hidden viewBox="0 0 24 24" className="absolute top-0 left-0 size-7 opacity-0 drop-shadow-[0_0_8px_#f2c94c]"><path d={STAR} fill="#f2c94c" /></svg>
      <div onPointerEnter={() => { near.current = true; }} onPointerLeave={() => { near.current = false; }} className="absolute top-[40%] right-4 flex select-none items-center gap-2 sm:right-6">
        <div role="status">{line && <div key={line} className="pointer-events-auto max-w-56 animate-[pop_220ms_ease-out] rounded-2xl rounded-br-md border border-line bg-surface p-3 text-ink shadow-lg">
          <p className="font-medium">{line}</p>
          {asked && <div className="mt-2 flex gap-2">{more && <button type="button" onClick={more.run} className="min-h-11 flex-1 cursor-pointer rounded-xl bg-brand-soft px-3 font-medium text-brand-strong transition-[background-color,scale] hover:brightness-95 active:scale-97">{more.label}</button>}<button type="button" onClick={reply} className="min-h-11 flex-1 cursor-pointer rounded-xl bg-brand px-3 font-medium text-on-brand transition-[background-color,scale] hover:bg-brand-strong active:scale-97">{yes}</button></div>}
        </div>}</div>
        <div ref={seat} aria-hidden onClick={reply} className="pointer-events-auto w-18 shrink-0 cursor-pointer opacity-0 sm:w-22"><AethriaBody mood={talks ? "talk" : mood} /></div>
      </div>
    </div>
  );
}
