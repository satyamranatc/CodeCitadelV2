"use client";
import { useEffect, useRef, useState } from "react";
import { REACTS } from "@/lib/aethria-fun";
import { dayKey } from "@/lib/format";
import { arc, linesFor, pickScene, sentHome, visited, type Scene } from "@/lib/roam";
import { isBusy, recall, remember } from "./aethria-home";
import { AethriaBody, type Mood } from "./aethria-mascot";
import { X } from "./icons";
import { cx } from "./ui";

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
/** The logo is where it lives. */
const home = () => { for (const el of document.querySelectorAll("svg[aria-label='CodeCitadel']")) { const r = el.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < innerHeight && r.left >= 0) return { el, x: r.left + r.width * 0.55 + scrollX, y: r.top + r.height / 2 + scrollY }; } return null; };

/**
 * One visit of Aethria to the page: it comes out of the logo as a star or from behind a card, plays with what is there and goes home.
 * Every move is the browser's own animation on transform, in a layer of its own, so the page is never laid out again and React only
 * hears about a new face. It gives way at once when somebody scrolls far, types, opens something or needs what it stands on.
 */
export default function AethriaRoams({ path, onHome }: { path: string; onHome: () => void }) {
  const [mood, setMood] = useState<Mood>("fly"), [line, setLine] = useState(""), [side, setSide] = useState<"left" | "right">("left");
  const mover = useRef<HTMLDivElement>(null), rise = useRef<HTMLDivElement>(null), star = useRef<SVGSVGElement>(null), trail = useRef<HTMLDivElement>(null), done = useRef(onHome), poke = useRef<() => void>(() => {}), away = useRef<() => void>(() => {});
  useEffect(() => { done.current = onHome; });
  useEffect(() => {
    const M = mover.current!, R = rise.current!, S = star.current!, size = innerWidth < 640 ? 58 : 70, stop = new AbortController(), playing = new Set<Animation>();
    const ceiling = roof(); let at: Perch | null = null, face: Mood = "fly", leaving = false, poked = 0, touchedAt = 0, hushed = 0;
    M.style.width = `${size}px`; M.style.height = `${size * FEET}px`;
    const look = (m: Mood) => { face = m; setMood(m); };
    const talk = (text: string, ms = 3400) => { setLine(text); clearTimeout(hushed); hushed = window.setTimeout(() => setLine(""), ms); };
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
      const h = !quick && Math.random() < 0.6 ? home() : null;
      if (!h || !at) return duck();
      look("love"); await nap(500);
      await play(R, [{ transform: still }, { transform: "translateY(-10px) scale(0.1) rotate(200deg)" }], { duration: 300, easing: "ease-in" }); M.style.opacity = "0";
      await comet({ x: at.x, y: at.y - size / 2 }, h); logoSmiles(h);
    }
    async function visit() {
      const places = findPerches(size);
      if (!places.length) return;
      const today = dayKey(new Date()), scene: Scene = pickScene(recall(), Math.random(), places.length); remember(visited(recall(), Date.now(), today, scene));
      const lines = linesFor(path), first = places.shift()!, h = home(), chat = () => { if (Math.random() < 0.55) talk(pick(lines)); };
      const shy = scene === "peek" || scene === "seek";
      if (!shy && h && Math.random() < 0.6) { logoSmiles(h); await nap(180); await comet(h, { x: first.x, y: first.y - size / 2 }); stand(first); look("fly"); await play(R, [{ transform: "scale(0.1) rotate(-160deg)" }, { transform: still }], { duration: 300, easing: "cubic-bezier(0.3, 1.5, 0.5, 1)" }); look("calm"); await landing(first); }
      else await popUp(first, shy ? 0.72 : 1);
      await nap(700);
      switch (scene) {
        case "peek": await nap(1600); await act("wink", 900); if (Math.random() < 0.5) talk("I was never here."); await nap(900); return duck();
        case "seek": for (const p of near(places).slice(-3)) { await nap(700); await duck(); await nap(450); await popUp(p, 0.72); } await nap(800); await act("love", 1300); return duck();
        case "stroll": await walk(3); chat(); await nap(1400); await walk(3); await act("sing", 2600); break;
        case "hopper": chat(); await nap(900); for (const p of near(places).slice(0, 4)) { await jump(p); await nap(420 + Math.random() * 700); } await act(pick(["cool", "star"]), 2200); break;
        case "inspect": { const b = places.find((p) => p.kind === "button") ?? places[0]; if (b) await jump(b); await act("think", 1300); await act("cool", 2800); talk(at!.kind === "button" ? "Good button. Approved." : pick(lines)); await nap(2400); break; }
        case "knock": for (let i = 0; i < 3; i++) { bump(at!, 0.8); await play(R, [{ transform: still }, { transform: "translateY(-9px) scale(0.97, 1.04)" }, { transform: "translateY(0) scale(1.06, 0.93)" }, { transform: still }], { duration: 330 }); } talk("Knock knock. Anybody inside?"); await nap(2300); await act("startled", 900); if (places[0]) await jump(near(places)[0]!); break;
        case "nap": await walk(2); await act("think", 900); touchedAt = Date.now(); look("sleep"); for (let i = 0; i < 40 && face === "sleep"; i++) await nap(250); if (face === "sleep") look("calm"); await nap(500); break;
        case "show": await act(pick(["juggle", "bubble", "twin"]), 2600); chat(); await nap(1800); await act("spin", 1000); break;
      }
      // While somebody plays with it, it stays.
      while (Date.now() - touchedAt < 6000 && touchedAt) await nap(500);
      await nap(700); await goHome();
    }
    /** Leaving early: out of the way in under half a second. */
    const flee = () => { if (leaving) return; leaving = true; stop.abort(); playing.forEach((a) => a.cancel()); setLine(""); look("startled"); behind(true); const end = R.animate([{ transform: still }, { transform: "translateY(-10px) scale(0.95, 1.08)", offset: 0.35 }, { transform: under }], { duration: 380, easing: "ease-in", fill: "forwards" }); end.finished.catch(() => {}).finally(() => done.current()); };

    poke.current = () => {
      const now = Date.now(), again = now - touchedAt < 1500; touchedAt = now; poked = again ? poked + 1 : 1;
      const [m, words]: [Mood, readonly string[]] = face === "sleep" ? ["startled", REACTS.woke] : poked >= 5 ? ["dizzy", REACTS.dizzy] : pick([["star", REACTS.star], ["love", REACTS.love], ["twin", REACTS.twin], ["spin", ["Wheee!"]], ["cool", REACTS.cool], ["bubble", ["Wait for it..."]]] as [Mood, readonly string[]][]);
      look(m); talk(pick(words)); window.setTimeout(() => { if (!leaving && face === m) look("calm"); }, 2200);
    };
    away.current = () => { remember(sentHome(recall(), dayKey(new Date()))); flee(); };

    let frame = 0; const eyes = (e: PointerEvent) => {
      const t = e.target as Node | null;
      // Someone is reaching for the very button it stands on.
      if (at?.kind === "button" && t && at.el.contains(t)) return flee();
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; if (!at) return; const dx = e.pageX - at.x, dy = e.pageY - (at.y - size / 2), far = Math.max(50, Math.hypot(dx, dy)); M.style.setProperty("--lx", `${((dx / far) * 3).toFixed(1)}px`); M.style.setProperty("--ly", `${((dy / far) * 3.4).toFixed(1)}px`); M.style.setProperty("--lean", far < 260 ? `${((dx / 260) * 7).toFixed(1)}deg` : "0deg"); if (face === "sleep" && far < size) poke.current(); });
    };
    const press = (e: PointerEvent) => { if (!M.contains(e.target as Node)) { if (at?.el.contains(e.target as Node)) flee(); } }, key = (e: KeyboardEvent) => { if (e.key === "Escape" || isBusy()) flee(); };
    // The page can change under its feet: something opened, moved, or was scrolled away.
    const guard = setInterval(() => { if (leaving || !at) return; const r = at.el.getBoundingClientRect(), y = at.y - scrollY; if (!at.el.isConnected || Math.abs(r.top - y) > 7 || y < ceiling + size * 0.5 || y > innerHeight - 6 || isBusy()) flee(); }, 350);
    const o = { passive: true, signal: undefined } as const; addEventListener("pointermove", eyes, o); addEventListener("pointerdown", press, o); addEventListener("keydown", key); addEventListener("resize", flee);
    const begin = setTimeout(() => visit().then(() => done.current(), (e: unknown) => { if (!(e instanceof Gone)) { console.warn("[aethria]", e); done.current(); } }), 0);
    return () => { clearTimeout(begin); stop.abort(); clearInterval(guard); clearTimeout(hushed); cancelAnimationFrame(frame); playing.forEach((a) => a.cancel()); removeEventListener("pointermove", eyes); removeEventListener("pointerdown", press); removeEventListener("keydown", key); removeEventListener("resize", flee); };
  }, [path]);
  // Only for the eye: somebody who listens to the page is never interrupted by it.
  return (
    <div aria-hidden data-aethria className="pointer-events-none absolute top-0 left-0 z-40 size-0 print:hidden">
      <svg ref={star} viewBox="0 0 24 24" className="absolute top-0 left-0 size-6 opacity-0 drop-shadow-[0_0_6px_#f2c94c]"><path d={STAR} fill="#f2c94c" /></svg>
      <div ref={trail}>{["#f2c94c", "#e3a6f5", "#5cc9f5", "#8b7bff", "#ffb3d1"].map((c) => <span key={c} className="absolute top-0 left-0 size-1.5 rounded-full opacity-0" style={{ background: c }} />)}</div>
      <div ref={mover} className="group absolute top-0 left-0 opacity-0 will-change-transform">
        <div ref={rise} className="size-full origin-bottom will-change-transform"><button type="button" tabIndex={-1} onClick={() => poke.current()} className="pointer-events-auto block aspect-[120/132] w-full cursor-pointer outline-none"><AethriaBody mood={mood} /></button></div>
        {line && <span key={line} className={cx("absolute bottom-full mb-1.5 w-max max-w-52 animate-[pop_200ms_ease-out] rounded-2xl border border-line bg-surface px-3 py-1.5 text-sm leading-snug text-ink shadow-sm", side === "right" ? "right-0 rounded-br-md" : "left-0 rounded-bl-md")}>{line}</span>}
        <button type="button" tabIndex={-1} title="Not today, Aethria" onClick={() => away.current()} className="pointer-events-auto absolute -top-1 -right-3 grid size-6 place-items-center rounded-full border border-line bg-surface text-muted opacity-0 shadow-xs transition-opacity group-hover:opacity-100 hover:text-ink pointer-coarse:opacity-70"><X className="size-3" /></button>
      </div>
    </div>
  );
}
