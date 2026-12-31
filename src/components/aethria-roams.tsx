"use client";
import { useEffect, useRef, useState } from "react";
import { REACTS } from "@/lib/aethria-fun";
import { lasts, MOVIES, PROPS } from "@/lib/aethria-moods";
import { careFor, CHEER, FUNNY, hello, toYou } from "@/lib/aethria-says";
import { askFor, mayAsk, THANKS } from "@/lib/follow";
import { dayKey, hourInIndia } from "@/lib/format";
import { PICK } from "@/lib/picks";
import { nextQuote, QUOTES, type Quote } from "@/lib/quotes";
import { ALONE, arc, HEY, linesFor, pickScene, quoted, sentHome, tilt, visited, WILD, type Scene } from "@/lib/roam";
import { INSTAGRAM } from "@/lib/site";
import { isBusy, recall, remember } from "./aethria-home";
import type { Reminder } from "@/server/pick-reminder";
import { AethriaBody, type Mood } from "./aethria-mascot";
import { setHome, walking } from "./aethria-walk";
import { openWardrobe } from "./aethria-wardrobe";
import { aboutYou, NOBODY } from "./aethria-you";
import { noteFollow, recallFollow } from "./follow-memory";
import Link from "./link";
import { known } from "./signed-in";
import { onTilt } from "./tilt";
import { X } from "./icons";
import { QuoteLine } from "./quote-line";
import { SocialIcon } from "./social-links";
import { buttonClass, cx } from "./ui";

/** Somewhere to stand: an element, and the spot on its upper edge where there is nothing but empty space above. `x` and `y` are the feet, measured on the whole page, so scrolling needs no work. */
interface Perch { el: HTMLElement; x: number; y: number; kind: "button" | "card" | "words" | "picture" }
class Gone extends Error {}
const pick = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)]!;
const FEET = 119 / 132, STAR = "M12 1.5l3 6.600 7.200.900-5.300 4.900 1.400 7.100L12 17.500 5.700 21l1.400-7.100L1.800 9l7.200-.900z";

/** Is this box empty? What stands under nine of its points tells: words, pictures and controls are left alone. */
function isEmpty(x: number, y: number, w: number, h: number, perch: Element) {
  for (const fx of [0.08, 0.5, 0.92]) for (const fy of [0.08, 0.5, 0.92]) {
    const px = x + w * fx, py = y + h * fy, el = document.elementFromPoint(px, py);
    if (!el) return false;
    if (el === perch || perch.contains(el)) return false;
    if (el.closest("a, button, input, select, textarea, img, svg, canvas, video, label") && !el.closest("a, button, label")?.contains(perch)) return false;
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.nodeValue?.trim()) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const b of r.getClientRects()) if (b.right > x && b.left < x + w && b.bottom > y && b.top < y + h) return false;
    }
  }
  return true;
}
/** Where a bar that stays at the top ends. */
const roof = () => Math.max(0, ...[...document.querySelectorAll<HTMLElement>("header")].filter((h) => /sticky|fixed/.test(getComputedStyle(h).position)).map((h) => h.getBoundingClientRect().bottom));
function findPerches(size: number, most = 7): Perch[] {
  const main = document.querySelector("main"); if (!main) return [];
  const found: Perch[] = [], w = size * 0.92, h = size * FEET, top = roof() + 6, low = innerWidth < 1024 ? 130 : 60, all = [...main.querySelectorAll<HTMLElement>("a, button, h2, h3, img, article, li, section, [class*='rounded-2xl'], [class*='rounded-3xl']")];
  for (const el of all.map((e) => [Math.random(), e] as const).sort((a, b) => a[0] - b[0]).slice(0, 90).map(([, e]) => e)) {
    const r = el.getBoundingClientRect();
    if (r.width < 56 || r.height < 24 || r.top < top + h || r.top > innerHeight - low || r.right > innerWidth + 2 || r.left < 0 || el.closest(".sticky, .fixed, [aria-hidden='true'], details:not([open])")) continue;
    // Her own desk may be stood on, but not what is on it: those buttons call her home.
    if (el.parentElement?.closest("[data-desk]")) continue;
    // Only something with an edge of its own is worth standing on. Floating on plain text looks like a mistake.
    const s = getComputedStyle(el), kind = el.matches("img") ? "picture" : /^H[23]$/.test(el.tagName) ? "words" : el.matches("a, button") && r.height < 64 ? "button" : "card";
    if (kind !== "words" && kind !== "picture" && !parseFloat(s.borderTopWidth) && /rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor)) continue;
    let width = r.width; if (kind === "words") { const t = document.createRange(); t.selectNodeContents(el); width = Math.min(width, t.getBoundingClientRect().width); }
    const round = Math.min(28, parseFloat(s.borderTopLeftRadius) || 0, r.height / 2);
    if (width < 56) continue;
    for (const f of [0.84, 0.16, 0.5].sort(() => Math.random() - 0.5)) {
      const x = Math.max(r.left + round + 14, Math.min(r.left + width - round - 14, r.left + width * f));
      if (x - w / 2 < 6 || x + w / 2 > innerWidth - 6 || !el.contains(document.elementFromPoint(x, r.top + 5)) || !isEmpty(x - w / 2, r.top - h, w, h - 3, el)) continue;
      if (found.some((p) => Math.hypot(p.x - x - scrollX, p.y - r.top - scrollY) < size * 1.4)) continue;
      found.push({ el, x: x + scrollX, y: r.top + scrollY, kind }); break;
    }
    if (found.length >= most) break;
  }
  return found;
}
/** What a teacher recommended, on the days there is something to mention. The server is asked once a day, and never for a stranger. It is kept until it has really been shown, because a visit can end early. */
const ASKED = "aethria-pick", keep = (day: string, pick: Reminder | null) => { try { localStorage.setItem(ASKED, JSON.stringify({ day, pick })); } catch { /* Then it is asked for again. */ } };
async function reminder(): Promise<Reminder | null> {
  const today = dayKey(new Date());
  try {
    if (!known()) return null;
    const had = JSON.parse(localStorage.getItem(ASKED) ?? "null") as { day: string; pick: Reminder | null } | null;
    if (had?.day === today) return had.pick;
    const r = await fetch("/api/aethria/pick", { signal: AbortSignal.timeout(4000) });
    const pick = r.ok ? ((await r.json()) as { pick: Reminder | null }).pick : null;
    // Teachers are told no. A server in trouble is asked again next time.
    if (r.status < 500) keep(today, pick);
    return pick;
  } catch { return null; }
}
/** Whether now is a good moment to mention our Instagram. The server is asked at most once a day, and says no to teachers and in the middle of an exam. */
async function maySayFollow(path: string) {
  if (!known() || !mayAsk(recallFollow(), path, dayKey(new Date()))) return false;
  try {
    const r = await fetch("/api/aethria/follow", { signal: AbortSignal.timeout(4000) }), yes = r.ok && ((await r.json()) as { ask: boolean }).ask;
    if (!yes && r.status < 500) noteFollow("busy");
    return yes;
  } catch { return false; }
}
type Answer = keyof typeof THANKS;
const ASK_WIDTH = 256, ASK_ROOM = 235, QUOTE_WIDTH = 272;
/** What she has done to a card, drawn over it. The card itself is never touched, and it is always whole again when she leaves. `step` is how far it has gone. */
interface Mess { kind: "crack" | "bite"; step: number; x: number; y: number; card: { x: number; y: number; w: number; h: number; round: string }; /** The colour behind the card, which shows where a piece is missing. */ under: string }
const CRACKS: [step: number, line: string][] = [[1, "M90 0l-7 14 9 9-12 17"], [1, "M90 0l16 11 5 15 17 7"], [2, "M80 40l5 13-13 15 3 18"], [2, "M83 14L64 21l-9 14-21 5"], [2, "M111 26l-4 17 13 13-3 21"], [2, "M106 11l27-4 18 9"]];
function MessOnCard({ of: { kind, step, x, y, card, under } }: { of: Mess }) {
  if (kind === "bite") return <div className="absolute h-[15px] w-[62px] overflow-hidden" style={{ left: x - 31, top: y }}>{[0, 1, 2].map((i) => <span key={i} className="absolute rounded-full border border-line-strong transition-[scale] duration-150" style={{ left: i * 18 + 1, top: i === 1 ? -14 : -12, width: i === 1 ? 28 : 24, height: i === 1 ? 28 : 24, background: under, scale: step > i ? "1" : "0" }} />)}</div>;
  return (
    <div className="absolute overflow-hidden" style={{ left: card.x, top: card.y, width: card.w, height: card.h, borderRadius: card.round }}>
      <svg viewBox="0 0 180 90" width="180" height="90" fill="none" className="absolute top-0 text-ink" style={{ left: x - card.x - 90 }}>
        {CRACKS.map(([from, d]) => <path key={d} d={d} pathLength={1} stroke="currentColor" strokeWidth={from === 1 ? 2 : 1.4} strokeLinejoin="round" strokeDasharray="1" className="transition-[stroke-dashoffset,opacity] duration-200" style={{ strokeDashoffset: step >= from ? 0 : 1, opacity: step < from ? 0 : step > 2 ? 0 : 0.5 }} />)}
        {step === 3 && <g className="origin-center animate-[pop_200ms_ease-out]" transform="rotate(-14 90 20)"><rect x="66" y="13" width="48" height="16" rx="8" fill="#f1c7a0" stroke="#d9a577" /><rect x="81" y="13" width="18" height="16" fill="#e6b388" />{[86, 90, 94].flatMap((cx) => [18, 24].map((cy) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="1" fill="#b98352" />))}</g>}
      </svg>
    </div>
  );
}
/** Her seat at the desk of a home page, while it can be seen. */
const seat = () => { const el = document.querySelector("[data-seat]"), r = el?.getBoundingClientRect(); return el && r && r.width && r.bottom > 60 && r.top < innerHeight - 40 ? { el, x: r.left + r.width / 2 + scrollX, y: r.top + r.height * 0.55 + scrollY } : null; };
/** Everywhere else the logo is where it lives. */
const home = () => { const at = seat(); if (at) return at; for (const el of document.querySelectorAll("svg[aria-label='CodeCitadel']")) { const r = el.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < innerHeight && r.left >= 0) return { el, x: r.left + r.width * 0.55 + scrollX, y: r.top + r.height / 2 + scrollY }; } return null; };

/**
 * One visit of Aethria to the page: it comes out of the logo as a star or from behind a card, plays with what is there and goes home.
 * Every move is the browser's own animation on transform, in a layer of its own, so the page is never laid out again and React only
 * hears about a new face. It gives way at once when somebody scrolls far, types, opens something or needs what it stands on.
 */
export default function AethriaRoams({ path, onHome }: { path: string; onHome: () => void }) {
  const [mood, setMood] = useState<Mood>("fly"), [line, setLine] = useState(""), [below, setBelow] = useState(false), [tip, setTip] = useState<(Reminder & { low: boolean }) | null>(null), [side, setSide] = useState<"left" | "right">("left"), [ask, setAsk] = useState<{ words: string; low: boolean; left: number } | null>(null), [quote, setQuote] = useState<{ what: Quote; low: boolean; left: number } | null>(null), [mess, setMess] = useState<Mess | null>(null);
  const mover = useRef<HTMLDivElement>(null), rise = useRef<HTMLDivElement>(null), star = useRef<SVGSVGElement>(null), trail = useRef<HTMLDivElement>(null), done = useRef(onHome), poke = useRef<() => void>(() => {}), away = useRef<() => void>(() => {}), reading = useRef(false), answer = useRef<(a: Answer) => void>(() => {});
  useEffect(() => { done.current = onHome; });
  useEffect(() => {
    const M = mover.current!, R = rise.current!, S = star.current!, size = path === "/" ? (innerWidth < 640 ? 84 : 112) : innerWidth < 640 ? 58 : 70, stop = new AbortController(), playing = new Set<Animation>();
    const ceiling = roof(); let at: Perch | null = null, face: Mood = "fly", leaving = false, poked = 0, touchedAt = 0, hushed = 0, telling = false, asking = false, me = NOBODY, chase: "" | "on" | "caught" = "", hung: number | null = null;
    M.style.width = `${size}px`; M.style.height = `${size * FEET}px`;
    const look = (m: Mood) => { face = m; setMood(m); };
    const talk = (text: string, ms = 3400) => { setLine(toYou(text, me.you)); clearTimeout(hushed); hushed = window.setTimeout(() => setLine(""), ms); };
    const check = () => { if (stop.signal.aborted) throw new Gone(); };
    async function play(el: Element, frames: Keyframe[], o: KeyframeAnimationOptions) {
      check(); const a = el.animate(frames, { fill: "both", ...o }); playing.add(a);
      try { await a.finished; a.commitStyles(); } catch { throw new Gone(); } finally { playing.delete(a); a.cancel(); }
      check();
    }
    const nap = (ms: number) => new Promise<void>((ok, no) => { const t = setTimeout(() => (stop.signal.aborted ? no(new Gone()) : ok()), ms); stop.signal.addEventListener("abort", () => { clearTimeout(t); no(new Gone()); }, { once: true }); });
    const spot = (p: { x: number; y: number }) => ({ x: p.x - size / 2, y: p.y - size * FEET }), put = (p: { x: number; y: number }) => `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    /** The thing it lands on gives a little, as a real one would. Only moved, never resized, so nothing around it shifts. */
    const bump = (p: Perch, by = 1) => { p.el.animate([{ translate: "0 0" }, { translate: `0 ${3.5 * by}px`, easing: "ease-out" }, { translate: `0 ${-1.2 * by}px` }, { translate: "0 0" }], { duration: 420, easing: "ease-in-out" }); };
    /** Off the page and onto the glass of the screen itself: at its upper or right edge. A thing that is fixed never makes the page wider. Scrolling sends her home. */
    const onGlass = (x: number, y: number, turn = "") => { at = null; hung = scrollY; M.style.position = "fixed"; M.style.transform = put({ x, y }); M.style.opacity = "1"; R.style.transformOrigin = turn; };
    const offGlass = () => { hung = null; M.style.opacity = "0"; M.style.transform = R.style.transform = "none"; M.style.position = M.style.clipPath = R.style.transformOrigin = ""; setBelow(false); };
    const behind = (on: boolean) => { M.style.clipPath = on ? "inset(-120px -120px 0 -120px)" : ""; };
    const still = "translateY(0) scale(1)", under = `translateY(${size}px) scale(1)`;
    const stand = (p: Perch) => { at = p; const s = spot(p); M.style.transform = put(s); M.style.opacity = "1"; setSide(p.x - scrollX > innerWidth / 2 ? "right" : "left"); };

    async function comet(from: { x: number; y: number }, to: { x: number; y: number }) {
      const a = arc(from, to, scrollY + 12, 20), frames = a.points.map((p, i) => ({ transform: `translate(${p.x - 12}px, ${p.y - 12}px) rotate(${i * 36}deg) scale(${0.7 + Math.sin((i / 20) * Math.PI) * 0.5})` })), ms = a.ms + 260;
      S.style.opacity = "1";
      [...trail.current!.children].forEach((d, i) => { const t = d.animate(a.points.map((p, n) => ({ transform: `translate(${p.x - 3}px, ${p.y - 3 + i * 1.5}px) scale(${1 - i * 0.13})`, opacity: n === 0 || n === 20 ? 0 : 0.8 - i * 0.12 })), { duration: ms, delay: 45 * (i + 1), easing: "linear" }); playing.add(t); t.finished.catch(() => {}).finally(() => playing.delete(t)); });
      try { await play(S, frames, { duration: ms, easing: "cubic-bezier(0.45, 0.1, 0.55, 0.95)" }); } finally { S.style.opacity = "0"; }
    }
    const logoSmiles = (h: { el: Element }) => h.el.animate([{ scale: "1", rotate: "0deg" }, { scale: "1.12", rotate: "-3deg" }, { scale: "0.97", rotate: "2deg" }, { scale: "1", rotate: "0deg" }], { duration: 520, easing: "ease-out" });
    async function popUp(p: Perch, part = 1) { stand(p); behind(true); look("calm"); R.style.transform = under; const y = size * (1 - part) * 0.9; await play(R, [{ transform: under }, { transform: `translateY(${y - 7 * part}px) scale(0.96, 1.05)`, offset: 0.7 }, { transform: `translateY(${y}px) scale(1)` }], { duration: 620, easing: "cubic-bezier(0.3, 0.8, 0.4, 1)" }); if (part === 1) behind(false); }
    async function duck() { behind(true); await play(R, [{ transform: R.style.transform || still }, { transform: `translateY(-6px) scale(0.96, 1.05)`, offset: 0.3 }, { transform: under }], { duration: 420, easing: "ease-in" }); M.style.opacity = "0"; }
    async function landing(p: Perch) { bump(p); await play(R, [{ transform: "translateY(0) scale(1.16, 0.78)" }, { transform: "translateY(0) scale(0.95, 1.07)", offset: 0.45 }, { transform: still }], { duration: 380, easing: "ease-out" }); }
    async function jump(p: Perch) {
      const from = at ? spot(at) : spot(p), to = spot(p), a = arc(from, to, scrollY + 10), way = Math.sign(to.x - from.x) || 1, flip = Math.abs(to.x - from.x) > 260 && Math.random() < 0.4;
      setLine(""); look("fly");
      await play(R, [{ transform: still }, { transform: "translateY(0) scale(1.14, 0.8)" }], { duration: 170, easing: "ease-out" });
      const turn = R.animate([{ transform: "scale(0.92, 1.12) rotate(0deg)" }, { transform: `scale(1) rotate(${flip ? way * 180 : way * 11}deg)` }, { transform: `scale(0.94, 1.09) rotate(${flip ? way * 360 : 0}deg)` }], { duration: a.ms, easing: "linear" }); playing.add(turn); turn.finished.catch(() => {}).finally(() => playing.delete(turn));
      await play(M, a.points.map((q) => ({ transform: put(q) })), { duration: a.ms, easing: "linear" });
      stand(p); look("calm"); await landing(p);
    }
    /** Short steps along the edge, as far as the edge is free. */
    async function walk(steps: number) {
      const p = at!; let way = Math.random() < 0.5 ? -1 : 1; const r = p.el.getBoundingClientRect();
      for (let i = 0; i < steps; i++) {
        const go = (w: number) => p.x + w * size * 0.42, fits = (x: number) => x - scrollX > r.left + 30 && x - scrollX < r.right - 30 && isEmpty(x - scrollX - size / 2, p.y - scrollY - size * FEET, size, size * FEET - 3, p.el);
        if (!fits(go(way))) way = -way; if (!fits(go(way))) return;
        const a = spot(p); p.x = go(way); const b = spot(p);
        await play(M, [{ transform: put(a) }, { transform: put({ x: (a.x + b.x) / 2, y: a.y - 9 }) }, { transform: put(b) }], { duration: 290, easing: "ease-in-out" }); M.style.transform = put(b); await nap(60);
      }
    }
    const act = async (m: Mood, ms: number) => { look(m); await nap(ms); look("calm"); };
    const near = (list: Perch[]) => [...list].sort((a, b) => Math.hypot(a.x - at!.x, a.y - at!.y) - Math.hypot(b.x - at!.x, b.y - at!.y));
    async function goHome(quick = false) {
      if (leaving) return; leaving = true; setLine("");
      const h = !quick && (seat() ?? (Math.random() < 0.6 ? home() : null));
      if (!h || !at) return duck();
      look("love"); await nap(500);
      await play(R, [{ transform: still }, { transform: "translateY(-10px) scale(0.1) rotate(200deg)" }], { duration: 300, easing: "ease-in" }); M.style.opacity = "0";
      await comet({ x: at.x, y: at.y - size / 2 }, h); logoSmiles(h);
    }
    /** Something of the page plays along. Only `translate` and `rotate`, a few pixels, and it always ends where it began. Never a thing somebody is pointing at or using. */
    // The card a heading belongs to moves as a whole.
    const whole = (p: Perch) => { const c = p.kind === "words" ? p.el.closest<HTMLElement>("main a, main article, main li, main [class*='rounded-2xl'], main [class*='rounded-3xl']") : null; return c && c.offsetHeight < innerHeight * 0.6 ? c : p.el; };
    function toy(el: Element, frames: Keyframe[], duration: number, delay = 0) {
      if (el.matches(":hover") || el.contains(document.activeElement)) return;
      const a = el.animate(frames, { duration, delay, easing: "ease-in-out" }); playing.add(a); a.finished.catch(() => {}).finally(() => playing.delete(a));
    }
    const giggle = (el: HTMLElement) => { const d = tilt(el.offsetWidth, 3.5); toy(el, [0, -d, d, -d, d, -d * 0.6, d * 0.6, 0].map((r, i) => ({ rotate: `${r}deg`, translate: `${i % 2 ? 1.5 : 0}px 0` })), 720); };
    /** Gone in a puff of colours, and out again somewhere else. */
    async function vanish(p: Perch) {
      setLine(""); look("gone"); await nap(950); M.style.opacity = "0"; look("calm"); await nap(200 + Math.random() * 500); stand(p);
      await play(R, [{ transform: "scale(0) rotate(-200deg)" }, { transform: "scale(1.2) rotate(12deg)", offset: 0.7 }, { transform: still }], { duration: 420, easing: "ease-out" }); bump(p, 0.7);
    }
    /** Along the bottom of the screen after its own star. Nothing can be clicked by mistake: while it runs, clicks go through it. */
    async function dash(back: Perch) {
      look("gone"); await nap(950); M.style.opacity = "0"; at = null; M.inert = true;
      const y = scrollY + innerHeight - (innerWidth < 1024 ? 92 : 8) - size * FEET, left = scrollX + 26, right = scrollX + document.documentElement.clientWidth - size - 26, ms = Math.max(1100, Math.min(2600, (right - left) * 2.1));
      try {
        for (const [from, to] of Math.random() < 0.5 ? [[left, right], [right, left]] : [[right, left], [left, right]]) {
          const way = Math.sign(to! - from!), ahead = (x: number) => Math.max(left, Math.min(right + size - 24, x + size / 2 - 12 + way * size));
          M.style.setProperty("--run", `${way * 9}deg`); M.style.transform = put({ x: from!, y }); M.style.opacity = "1"; look("run");
          S.style.opacity = "1"; const hop = S.animate(Array.from({ length: 13 }, (_, i) => ({ transform: `translate(${ahead(from! + ((to! - from!) * i) / 12)}px, ${y + size * 0.45 - (i % 2) * 22}px) rotate(${way * i * 60}deg)` })), { duration: ms, fill: "both" }); playing.add(hop); hop.finished.catch(() => {}).finally(() => playing.delete(hop));
          await play(R, [{ transform: "scale(0)" }, { transform: still }], { duration: 180 });
          await play(M, [{ transform: put({ x: from!, y }) }, { transform: put({ x: to!, y }) }], { duration: ms - 180, easing: "cubic-bezier(0.4, 0.1, 0.7, 1)" });
          await play(R, [{ transform: still }, { transform: "scale(0) rotate(180deg)" }], { duration: 200, easing: "ease-in" }); M.style.opacity = "0"; S.style.opacity = "0"; hop.cancel(); await nap(350);
        }
      } finally { S.style.opacity = "0"; M.inert = false; }
      await popUp(back);
    }
    /** A card with room for some mischief: the one it stands on, or the nearest other one. Never one somebody is pointing at, and never one with bad news on it, such as low marks. */
    async function toCard(places: Perch[]) {
      const ok = (p: Perch) => p.kind === "card" && p.el.offsetWidth >= 190 && p.el.offsetHeight >= 64 && !p.el.matches(":hover") && !p.el.querySelector(".text-danger"), p = ok(at!) ? at! : near(places).find(ok);
      if (p && p !== at) { await jump(p); await nap(300); }
      return p ?? null;
    }
    const spoil = (p: Perch, kind: Mess["kind"], x = p.x): Mess => {
      const r = p.el.getBoundingClientRect(); let behindIt = p.el.parentElement; while (behindIt && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(behindIt).backgroundColor)) behindIt = behindIt.parentElement;
      return { kind, step: 0, x, y: p.y, card: { x: r.left + scrollX, y: p.y, w: r.width, h: r.height, round: getComputedStyle(p.el).borderRadius }, under: behindIt ? getComputedStyle(behindIt).backgroundColor : "transparent" };
    };
    /** One scene. False when it has already left. */
    async function perform(scene: Scene, places: Perch[], lines: string[]) {
      const chat = () => { if (Math.random() < 0.7) talk(pick(pick([lines, lines, CHEER, FUNNY, me.jokes.length ? me.jokes : lines])), 4200); };
      switch (scene) {
        case "peek": await nap(1600); await act("wink", 900); if (Math.random() < 0.5) talk("I was never here."); await nap(900); await duck(); return false;
        case "seek": for (const p of near(places).slice(-3)) { await nap(700); await duck(); await nap(450); await popUp(p, 0.72); } await nap(800); await act("love", 1300); await duck(); return false;
        case "stroll": await walk(3); chat(); await nap(1400); await walk(3); await act("sing", 2600); break;
        case "hopper": chat(); await nap(900); for (const p of near(places).slice(0, 4)) { await jump(p); await nap(420 + Math.random() * 700); } await act(pick(["cool", "star"]), 2200); break;
        case "inspect": { const b = places.find((p) => p.kind === "button") ?? places[0]; if (b) await jump(b); await act("think", 1300); await act("cool", 2800); talk(at!.kind === "button" ? "Good button. Approved." : pick(lines)); await nap(2400); break; }
        case "knock": for (let i = 0; i < 3; i++) { bump(at!, 0.8); await play(R, [{ transform: still }, { transform: "translateY(-9px) scale(0.97, 1.04)" }, { transform: "translateY(0) scale(1.06, 0.93)" }, { transform: still }], { duration: 330 }); } talk("Knock knock. Anybody inside?"); await nap(2300); await act("startled", 900); if (places[0]) await jump(near(places)[0]!); break;
        case "nap": await walk(2); await act("think", 900); touchedAt = Date.now(); look("sleep"); for (let i = 0; i < 40 && face === "sleep"; i++) await nap(250); if (face === "sleep") look("calm"); await nap(500); break;
        case "show": await act(pick(["juggle", "bubble", "twin"]), 2600); chat(); await nap(1800); await act("spin", 1000); break;
        case "dash": { const p = at!; talk("My star! Come back!", 1300); await act("startled", 1300); await dash(places[0] ?? p); talk("Got it. Cardio done."); await act("star", 2200); break; }
        case "vanish": talk(pick(["Watch closely.", "Abracadabra, npm run disappear."]), 1500); await nap(1500); for (const p of places.slice(0, 3)) { await vanish(p); await nap(500); } talk(pick(REACTS.poof)); await act("cool", 2600); break;
        case "movie": {
          const [m, ms] = pick(MOVIES); talk(pick(REACTS[m as keyof typeof REACTS]), 3600);
          // When it lands, the page jumps a little too.
          if (m === "hulk") for (const at of [1520, 2640]) for (const p of places) toy(whole(p), [{ translate: "0 0" }, { translate: "0 -5px" }, { translate: "0 2px" }, { translate: "0 0" }], 420, at);
          await act(m, ms); await nap(700); break;
        }
        case "surf": {
          const p = at!, el = whole(p), d = tilt(el.offsetWidth), sway = [0, -d, d, -d, d, -d * 0.5, 0], how = { duration: 2800, easing: "ease-in-out" }; talk("Surf's up!", 2400); look("cool");
          toy(el, sway.map((r) => ({ rotate: `${r}deg` })), how.duration);
          await play(R, sway.map((r) => ({ transform: `rotate(${r * -5}deg)` })), how); look("calm"); await act("hop", 1100); break;
        }
        case "hang": {
          // Upside down from the top of the screen, where nothing is written.
          const back = at!, spots = [0.24, 0.4, 0.55, 0.7, 0.84].sort(() => Math.random() - 0.5).map((f) => Math.min(innerWidth * f, innerWidth - size - 20)), x = spots.find((s) => isEmpty(s, ceiling + 2, size, size * 0.86, M));
          if (x === undefined) { chat(); await act("cool", 2800); break; }
          const flip = (y: number, r = 180) => ({ transform: `translateY(${y}%) rotate(${r}deg)` });
          await duck(); await nap(400); onGlass(x, ceiling, "50% 50%"); M.style.clipPath = "inset(0 -140px -160px -140px)"; look("calm"); setBelow(true);
          await play(R, [flip(-110), flip(0), flip(-14)], { duration: 760, easing: "cubic-bezier(0.3, 0.8, 0.4, 1)" }); talk(pick(["I’m not upside down. You are.", "Everything looks better from here.", "Hello from the ceiling, {you}!", "I found a bug up here. It says hi."]), 3600);
          await play(R, [flip(-14), flip(-14, 192), flip(-14, 168), flip(-14, 188), flip(-14)], { duration: 2400, easing: "ease-in-out" }); await act("wink", 900); await nap(500); setLine("");
          await play(R, [flip(-14), flip(-4), flip(-110)], { duration: 480, easing: "ease-in" }); offGlass(); await nap(300); await popUp(back); break;
        }
        case "side": {
          // A look round the corner of the screen, and another one, and then all of her.
          const back = at!, edge = document.documentElement.clientWidth - size - 8, y = [0.3, 0.42, 0.54, 0.66].sort(() => Math.random() - 0.5).map((f) => innerHeight * f).find((v) => isEmpty(edge, v, size, size * FEET, M));
          if (y === undefined) { chat(); await act("spin", 1000); break; }
          const lean = (x: number, r: number) => ({ transform: `translateX(${x}%) rotate(${r}deg)` });
          await duck(); await nap(400); onGlass(edge, y); setSide("right"); look("calm");
          await play(R, [lean(135, -8), lean(60, -24)], { duration: 520, easing: "cubic-bezier(0.3, 1.3, 0.5, 1)" }); await nap(900); await play(R, [lean(60, -24), lean(135, -8)], { duration: 300, easing: "ease-in" }); await nap(500);
          await play(R, [lean(135, -8), lean(42, -20)], { duration: 460, easing: "cubic-bezier(0.3, 1.3, 0.5, 1)" }); talk(pick(["Psst. {you}. It’s only me.", "Is the coast clear?", "Pretend you didn’t see me."].map((l) => (me.you ? l : l.replace("{you}. ", "")))), 3000); await nap(2000); await act("shy", lasts("shy")); setLine("");
          await play(R, [lean(42, -20), lean(135, -8)], { duration: 340, easing: "ease-in" }); offGlass(); await nap(300); await popUp(back); break;
        }
        case "catch": {
          const stops = [at!, ...near(places)].slice(0, 4); const caught = () => (chase as string) === "caught", stay = async (ms: number) => { for (let w = 0; w < ms && !caught(); w += 100) await nap(100); };
          // It counts from the first word: most people reach for her at once.
          chase = "on"; talk("Catch me if you can!", 1700); look("wink"); await stay(1700);
          for (let i = 1; i <= 6 && !caught(); i++) { await duck(); await nap(220 + Math.random() * 380); await popUp(stops[(i + (Math.random() < 0.3 ? 1 : 0)) % stops.length]!, 0.8); look(i % 2 ? "calm" : "hop"); await stay(1000); }
          const won = caught(); await play(R, [{ transform: R.style.transform || still }, { transform: still }], { duration: 220 }); behind(false); chase = "";
          if (won) { talk("You got me, {you}! So fast."); await act("gold", 3200); } else { talk("Too slow! This round is mine."); await act("cool", 2800); }
          break;
        }
        case "dance": {
          talk("My song! Dance with me."); look("dance"); const all = [at!, ...places];
          for (let beat = 0; beat < 4; beat++) { all.forEach((p, i) => { const el = whole(p), d = tilt(el.offsetWidth, 4) * ((i + beat) % 2 ? 1 : -1); toy(el, [{ rotate: "0deg", translate: "0 0" }, { rotate: `${d}deg`, translate: "0 -3px" }, { rotate: "0deg", translate: "0 0" }], 700); }); await nap(800); }
          await act("cheer", lasts("cheer")); break;
        }
        case "smash": {
          const p = await toCard(places); if (!p) { talk(pick(REACTS.hulk)); await act("hulk", lasts("hulk")); break; }
          const m = spoil(p, "crack"), lean = tilt(p.el.offsetWidth, 3) * (Math.random() < 0.5 ? -1 : 1), hit = [{ translate: "0 0" }, { translate: "0 5px" }, { translate: "0 -2px" }, { translate: "0 0" }];
          setMess(m); talk(pick(["AETHRIA SMASH!", "This card looked at me. AETHRIA SMASH!", "Stand back, {you}. Strength test!"]), 2600); look("hulk"); await nap(1520); setMess({ ...m, step: 1 }); toy(p.el, hit, 420); await nap(1120); setMess({ ...m, step: 2 });
          // Now it hangs crooked, until it is mended.
          toy(p.el, [{ rotate: "0deg", translate: "0 0" }, { rotate: `${lean}deg`, translate: "0 3px", offset: 0.05 }, { rotate: `${lean * 0.7}deg`, translate: "0 2px", offset: 0.09 }, { rotate: `${lean}deg`, translate: "0 3px", offset: 0.13 }, { rotate: `${lean}deg`, translate: "0 3px", offset: 0.95 }, { rotate: "0deg", translate: "0 0" }], 7600);
          await nap(1360); talk(pick(["Oops. It was like that when I came.", "Was that one important?", "Uh oh. Is {you} looking?"].map((l) => (me.you ? l : l.replace("Is {you}", "Is anybody")))), 2600); await act("startled", 2300); talk("Wait. I can fix this.", 2000); await act("think", 1500);
          for (let i = 0; i < 3; i++) await play(R, [{ transform: still }, { transform: "translateY(-12px) scale(0.96, 1.05)" }, { transform: "translateY(0) scale(1.08, 0.9)" }, { transform: still }], { duration: 340 });
          setMess({ ...m, step: 3 }); talk(pick(["Good as new. Nobody saw that, {you}.", "Fixed! That will be one samosa.", "Stronger than before. Probably."]), 3000); await act("cool", 2700); setMess(null); break;
        }
        case "munch": {
          const p = await toCard(places); if (!p) { talk(pick(REACTS.chai)); await act("chai", lasts("chai")); break; }
          const r = p.el.getBoundingClientRect(), x = p.x - scrollX, right = x + size * 0.5 + 66 < r.right - 24, left = x - size * 0.5 - 66 > r.left + 24, way = right && (!left || Math.random() < 0.5) ? 1 : -1;
          if (!right && !left) { await act("hop", 1100); chat(); break; }
          const m = spoil(p, "bite", p.x + way * (size * 0.5 + 35)); setMess(m); talk("I missed lunch. This looks crunchy.", 2200); await act("think", 1600);
          for (let i = 1; i <= 3; i++) { await play(R, [{ transform: still }, { transform: `translateX(${way * 9}px) rotate(${way * 26}deg)` }], { duration: 200, easing: "ease-in" }); setMess({ ...m, step: i }); bump(p, 0.6); await play(R, [{ transform: `translateX(${way * 9}px) rotate(${way * 26}deg)` }, { transform: still }], { duration: 220 }); await act("talk", 520); }
          talk(pick(["Mmm. Tastes like CSS.", "Needs salt. And a border.", "Crunchy pixels! Best kind."]), 2400); await act("love", 2100); talk("Okay, okay. I’m putting it back.", 2200); await act("startled", 900);
          for (let i = 2; i >= 0; i--) { setMess({ ...m, step: i }); bump(p, 0.5); await nap(280); } setMess(null); await act("shy", lasts("shy")); break;
        }
        case "heist": {
          const p = (await toCard(places)) ?? at!, el = whole(p), way = p.x - scrollX > innerWidth / 2 ? -1 : 1, pull = `translateX(${way * 9}px) rotate(${way * -17}deg)`; talk(pick(["Shh. This one is coming home with me.", "Nobody will miss one small card."]), 2400); await act("wink", 1500);
          for (let i = 0; i < 3; i++) { toy(el, [{ translate: "0 0" }, { translate: `${way * 9}px 0`, offset: 0.4 }, { translate: `${way * 7}px 0`, offset: 0.55 }, { translate: `${way * 9}px 0`, offset: 0.7 }, { translate: "0 0" }], 900); await play(R, [{ transform: still }, { transform: pull, offset: 0.4 }, { transform: pull, offset: 0.7 }, { transform: still }], { duration: 900 }); await nap(200); }
          talk("It’s glued to the page!", 2000); await act("dizzy", 1800); talk("Fine. You keep it, {you}.", 2600); await act("shy", lasts("shy")); break;
        }
        case "care": { const [m, words] = pick(careFor(hourInIndia())); talk(words, 4600); await act(m, lasts(m)); await nap(900); if (Math.random() < 0.5) { talk(pick(["Good. I feel looked after too.", "See? Much better already."])); await act("love", 1900); } break; }
        case "joke": { await act("read", 1700); talk(pick(me.jokes.length ? me.jokes : FUNNY), 5200); await act("talk", 1700); await nap(1500); await act("hop", 1100); if (Math.random() < 0.4) { talk("Thank you, I’m here all day."); await act("namaste", lasts("namaste")); } break; }
        case "quote": await recite(); break;
        case "greet": { talk(hello(hourInIndia(), me.you), 3600); await act("namaste", lasts("namaste")); await nap(900); talk(pick(CHEER), 4200); await act("cheer", lasts("cheer")); await nap(700); break; }
        case "wave": { look("sing"); talk("Everybody, one by one!", 2600); const all = [at!, ...near(places)]; for (let round = 0; round < 2; round++) { all.forEach((p, i) => { if (i) toy(whole(p), [{ translate: "0 0" }, { translate: "0 -6px" }, { translate: "0 2px" }, { translate: "0 0" }], 560, i * 170); }); await nap(all.length * 170 + 700); } await act("love", 1300); break; }
        case "tickle": { const b = places.find((p) => p.kind === "button") ?? places[0]; if (b) await jump(b); await act("wink", 700); for (let i = 0; i < 3; i++) { giggle(whole(at!)); await play(R, [{ transform: still }, { transform: "translateY(0) scale(1.08, 0.9)" }, { transform: "translateY(-5px) scale(0.97, 1.04)" }, { transform: still }], { duration: 360 }); await nap(420); } talk("It's ticklish! Did you see?"); await act("love", 2200); break; }
        case "shove": {
          const next = near(places)[0]!, way = Math.sign(next.x - at!.x) || 1; await act("think", 700); talk("This looks one pixel off.", 2200); await nap(1500);
          toy(whole(at!), [{ translate: "0 0" }, { translate: `${way * 8}px 0`, offset: 0.55 }, { translate: `${-way * 5}px 0`, offset: 0.72 }, { translate: `${way * 2}px 0`, offset: 0.86 }, { translate: "0 0" }], 1300);
          await play(R, [{ transform: still }, { transform: `rotate(${way * 14}deg)` }, { transform: `rotate(${way * 16}deg)` }], { duration: 760 }); R.style.transform = still;
          await jump(next); await act("dizzy", 1300); talk("It pushed back!"); await nap(1600); break;
        }
      }
      return true;
    }
    /** The recommendation, long enough to read, and for as long as a pointer rests on it. */
    async function tell(what: Reminder) { await act("wink", 700); reading.current = false; setLine(""); telling = true; setTip({ ...what, low: at!.y - scrollY - ceiling < size + 190 }); look("star"); await nap(1400); look("calm"); await nap(2600); keep(dayKey(new Date()), null); await nap(6400); while (reading.current) await nap(400); setTip(null); telling = false; await act("love", 1100); }
    /** Where a wide bubble has to begin to stay on the screen, seen from her. */
    const inside = (width: number) => { const x = at!.x - scrollX - size / 2; return Math.max(8, Math.min(x, document.documentElement.clientWidth - width - 8)) - x; };
    /** A line worth a minute of thought, long enough to read twice, and for as long as a pointer rests on it. */
    async function recite() {
      const i = nextQuote(recall().quotes, Math.random()), what = QUOTES[i]!; remember(quoted(recall(), i, QUOTES.length));
      setLine(""); await act("read", 1700); reading.current = false; telling = true;
      setQuote({ what, low: at!.y - scrollY - ceiling < size + ASK_ROOM, left: inside(QUOTE_WIDTH) }); look("talk"); await nap(1500); look("calm");
      for (let left = 2500 + what.text.length * 75; left > 0; left -= reading.current ? 0 : 200) await nap(200);
      setQuote(null); telling = false; await act(pick(["wink", "love", "namaste"]), 2200);
    }
    /** Would they like to follow us on Instagram? Asked nicely, each time another way, and any answer is a good one. */
    async function invite() {
      const [m, words] = askFor(recallFollow()), left = inside(ASK_WIDTH);
      let said: Answer | null = null; answer.current = (a) => { said ??= a; noteFollow(a === "later" ? "later" : "yes"); };
      await act("wink", 700); reading.current = false; setLine(""); telling = asking = true; noteFollow("none");
      setAsk({ words, low: at!.y - scrollY - ceiling < size + ASK_ROOM, left }); look(m);
      for (let waited = 0; waited < 14_000 && !said; waited += reading.current ? 0 : 200) { await nap(200); if (waited === 2600) look("calm"); }
      setAsk(null); telling = asking = false;
      if (said) { const [after, thanks] = pick(THANKS[said as Answer]); talk(thanks, 2800); await act(after, 2600); }
    }
    async function visit() {
      const [what, who] = await Promise.all([reminder(), aboutYou(), Promise.race([openWardrobe(), nap(2500)])]), follow = !what && (await maySayFollow(path)); me = who; check();
      const places = findPerches(size);
      if (!places.length) return;
      const today = dayKey(new Date()), scene = what || follow ? "show" : me.you && recall().day !== today ? "greet" : pickScene(recall(), Math.random(), places.length); remember(visited(recall(), Date.now(), today, scene));
      // What it has to say needs room above it, or it would be cut off by the top of the screen.
      const room = size + (follow || scene === "quote" ? ASK_ROOM : 190), fits = (p: Perch) => Number(p.y - scrollY - ceiling >= room);
      if (what || follow || scene === "quote") places.sort((a, b) => fits(b) - fits(a));
      const lines = linesFor(path), first = places.shift()!, h = home();
      const shy = scene === "peek" || scene === "seek", seated = Boolean(h?.el.matches("[data-seat]"));
      walking(true); if (seated && shy) await nap(700);
      if (!shy && h && (seated || Math.random() < 0.6)) { logoSmiles(h); await nap(180); await comet(h, { x: first.x, y: first.y - size / 2 }); stand(first); look("fly"); await play(R, [{ transform: "scale(0.1) rotate(-160deg)" }, { transform: still }], { duration: 300, easing: "cubic-bezier(0.3, 1.5, 0.5, 1)" }); look("calm"); await landing(first); }
      else await popUp(first, shy ? 0.72 : 1);
      await nap(700);
      if (what) { await tell(what); await nap(500); return goHome(); }
      if (follow) { await invite(); await nap(500); return goHome(); }
      if (!(await perform(scene, places, lines))) return;
      // Often it isn't finished yet. The places are looked for again, because it stands somewhere else now.
      const then = Math.random(), done: Scene[] = [scene], encore = async () => { await nap(900); const more = findPerches(size).filter((p) => p.el !== at!.el), next = pick(WILD.filter((s) => !done.includes(s) && (more.length > 1 || ALONE.includes(s)))); done.push(next); await perform(next, more, lines); };
      if (scene !== "quote" && then < 0.35) { await nap(900); await recite(); }
      else if (scene !== "greet" && then < 0.8) await encore();
      if (Math.random() < 0.35) await encore();
      // While somebody plays with it, it stays.
      while (Date.now() - touchedAt < 6000 && touchedAt) await nap(500);
      await nap(700); await goHome();
    }
    /** Leaving early: out of the way in under half a second. */
    const flee = () => { if (leaving) return; leaving = true; stop.abort(); playing.forEach((a) => a.cancel()); setLine(""); setTip(null); setAsk(null); setQuote(null); setMess(null); S.style.opacity = "0"; look("startled"); const glass = hung !== null; if (!glass) behind(true); const end = glass ? M.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" }) : R.animate([{ transform: still }, { transform: "translateY(-10px) scale(0.95, 1.08)", offset: 0.35 }, { transform: under }], { duration: 380, easing: "ease-in", fill: "forwards" }); end.finished.catch(() => {}).finally(() => done.current()); };

    poke.current = () => {
      if (chase) { chase = "caught"; return; }
      const now = Date.now(), again = now - touchedAt < 1500; touchedAt = now; poked = again ? poked + 1 : 1;
      const [m, words]: [Mood, readonly string[]] = face === "sleep" ? ["startled", REACTS.woke] : poked >= 5 ? ["dizzy", REACTS.dizzy] : pick([["star", REACTS.star], ["love", REACTS.love], ["twin", REACTS.twin], ["spin", ["Wheee!"]], ["cool", REACTS.cool], ["bubble", ["Wait for it..."]], ["hop", CHEER], ["wink", FUNNY], ...[...MOVIES, ...PROPS].map(([id]) => [id, REACTS[id]] as [Mood, readonly string[]])] as [Mood, readonly string[]][]);
      if (telling) return;
      look(m); talk(pick(words)); window.setTimeout(() => { if (!leaving && face === m) look("calm"); }, [...MOVIES, ...PROPS].find(([id]) => id === m)?.[1] ?? 2200);
    };
    away.current = () => { if (asking) noteFollow("later"); remember(sentHome(recall(), dayKey(new Date()))); flee(); };

    setHome(flee);
    let frame = 0; const eyes = (e: PointerEvent) => {
      const t = e.target as Node | null;
      // Someone is reaching for the very button it stands on.
      if (at?.kind === "button" && t && at.el.contains(t)) return flee();
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; if (!at) return; const dx = e.pageX - at.x, dy = e.pageY - (at.y - size / 2), far = Math.max(50, Math.hypot(dx, dy)); M.style.setProperty("--lx", `${((dx / far) * 3).toFixed(1)}px`); M.style.setProperty("--ly", `${((dy / far) * 3.4).toFixed(1)}px`); M.style.setProperty("--lean", far < 260 ? `${((dx / 260) * 7).toFixed(1)}deg` : "0deg"); if (face === "sleep" && far < size) poke.current(); });
    };
    // On the landing page it also leans with the phone.
    const level = path === "/" ? onTilt((x, y) => { M.style.setProperty("--lx", `${(x * 3).toFixed(1)}px`); M.style.setProperty("--ly", `${(y * 3.4).toFixed(1)}px`); M.style.setProperty("--lean", `${(x * 16).toFixed(1)}deg`); }) : () => {};
    const press = (e: PointerEvent) => { if (!M.contains(e.target as Node)) { if (at?.el.contains(e.target as Node)) flee(); } }, key = (e: KeyboardEvent) => { if (e.key === "Escape" || isBusy()) flee(); };
    // The page can change under its feet: something opened, moved, or was scrolled away.
    const guard = setInterval(() => { if (leaving) return; if (isBusy() || (hung !== null && Math.abs(scrollY - hung) > 40)) return flee(); if (!at) return; const r = at.el.getBoundingClientRect(), y = at.y - scrollY; if (!at.el.isConnected || Math.abs(r.top - y) > 7 || y < ceiling + size * 0.5 || y > innerHeight - 6) return flee();
      // A message slid in on top of her: nobody can see what she does there.
      if (document.elementFromPoint(at.x - scrollX, y - size * 0.4)?.closest(".fixed")) flee(); }, 350);
    const o = { passive: true, signal: undefined } as const; addEventListener("pointermove", eyes, o); addEventListener("pointerdown", press, o); addEventListener("keydown", key); addEventListener("resize", flee);
    const begin = setTimeout(() => visit().then(() => done.current(), (e: unknown) => { if (!(e instanceof Gone)) { console.warn("[aethria]", e); done.current(); } }), 0);
    return () => { level(); setHome(() => {}); walking(false); clearTimeout(begin); stop.abort(); clearInterval(guard); clearTimeout(hushed); cancelAnimationFrame(frame); playing.forEach((a) => a.cancel()); removeEventListener("pointermove", eyes); removeEventListener("pointerdown", press); removeEventListener("keydown", key); removeEventListener("resize", flee); };
  }, [path]);
  // Only for the eye: somebody who listens to the page is never interrupted by it.
  return (
    <div aria-hidden data-aethria className="pointer-events-none absolute top-0 left-0 z-40 size-0 select-none print:hidden">
      {mess && <MessOnCard of={mess} />}
      <svg ref={star} viewBox="0 0 24 24" className="absolute top-0 left-0 size-6 opacity-0 drop-shadow-[0_0_6px_#f2c94c]"><path d={STAR} fill="#f2c94c" /></svg>
      <div ref={trail}>{["#f2c94c", "#e3a6f5", "#5cc9f5", "#8b7bff", "#ffb3d1"].map((c) => <span key={c} className="absolute top-0 left-0 size-1.5 rounded-full opacity-0" style={{ background: c }} />)}</div>
      <div ref={mover} className="group absolute top-0 left-0 opacity-0 will-change-transform">
        <div ref={rise} className="size-full origin-bottom will-change-transform"><button type="button" tabIndex={-1} onClick={() => poke.current()} className="pointer-events-auto block aspect-[120/132] w-full cursor-pointer outline-none"><AethriaBody mood={mood} /></button></div>
        {tip && <Link href={`/community/${tip.id}`} tabIndex={-1} onPointerEnter={() => { reading.current = true; }} onPointerLeave={() => { reading.current = false; }} className={cx("pointer-events-auto absolute w-60 animate-[pop_200ms_ease-out] rounded-2xl border border-line bg-surface p-3.5 text-sm leading-snug text-ink shadow-md transition-colors hover:border-brand", tip.low ? "top-full mt-2" : "bottom-full mb-1.5", side === "right" ? "right-0" : "left-0")}><span className="block text-muted">{HEY[tip.title.length % HEY.length]}</span><span className="mt-1 line-clamp-3 block text-base font-semibold break-words">{tip.title}</span><span className="mt-1 block text-muted">{PICK[tip.type].name} from {tip.by}</span><span className="mt-2 block font-medium text-brand-strong">Take a look</span></Link>}
        {ask && <div onPointerEnter={() => { reading.current = true; }} onPointerLeave={() => { reading.current = false; }} style={{ width: ASK_WIDTH, left: ask.left }} className={cx("pointer-events-auto absolute animate-[pop_200ms_ease-out] rounded-2xl border border-line bg-surface p-3.5 leading-snug text-ink shadow-md", ask.low ? "top-full mt-2" : "bottom-full mb-1.5")}>
          <p className="font-medium">{ask.words}</p>
          <a href={INSTAGRAM.url} target="_blank" rel="noopener" tabIndex={-1} onClick={() => answer.current("follow")} className={buttonClass("primary", "md", "mt-3 w-full")}><SocialIcon kind="instagram" />Follow {INSTAGRAM.name}</a>
          <div className="mt-1 grid grid-cols-2 gap-1">{([["already", "I already do"], ["later", "Maybe later"]] as const).map(([a, name]) => <button key={a} type="button" tabIndex={-1} onClick={() => answer.current(a)} className={buttonClass("quiet", "md", "px-1! text-sm")}>{name}</button>)}</div>
        </div>}
        {quote && <div onPointerEnter={() => { reading.current = true; }} onPointerLeave={() => { reading.current = false; }} style={{ width: QUOTE_WIDTH, left: quote.left }} className={cx("pointer-events-auto absolute animate-[pop_200ms_ease-out] rounded-2xl border border-line bg-surface p-4 text-ink shadow-md", quote.low ? "top-full mt-2" : "bottom-full mb-1.5")}><QuoteLine quote={quote.what} /></div>}
        {line && <span key={line} className={cx("absolute w-max max-w-52 animate-[pop_200ms_ease-out] rounded-2xl border border-line bg-surface px-3 py-1.5 text-sm leading-snug text-ink shadow-sm", below ? "top-full mt-1.5" : "bottom-full mb-1.5", side === "right" ? "right-0" : "left-0", !below && (side === "right" ? "rounded-br-md" : "rounded-bl-md"))}>{line}</span>}
        <button type="button" tabIndex={-1} title="Not today, Aethria" onClick={() => away.current()} className="pointer-events-auto absolute -top-1 -right-3 grid size-6 place-items-center rounded-full border border-line bg-surface text-muted opacity-0 shadow-xs transition-opacity group-hover:opacity-100 hover:text-ink pointer-coarse:opacity-70"><X className="size-3" /></button>
      </div>
    </div>
  );
}
