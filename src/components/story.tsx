"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { TOLD } from "@/lib/landing-words";
import { drawsWell, lastPace } from "@/lib/pace";
import { SAKURA_START, type SakuraView } from "@/lib/sakura-physics";
import { clamp, climbing, createGlide, opening, passing, reading, saying } from "@/lib/story-path";
import { START, type View } from "./citadel-map";
import { createTeller } from "./landing-voice";
import type { OpeningStage, startOpening } from "./opening-scene";
import { useSeason } from "./season-toggle";
import { cx } from "./ui";
import "./story.css";

/**
 * The landing page's first screens, in one long shot without a cut.
 *
 * The opening: a small gold block opens, shoots grow out of it and become the cherry tree, and the block lands on the first
 * stair of the citadel (`opening-scene.ts`). There the hero stands as it always did: the living tree in the wind, petals or
 * snow, and the floating citadel. On large screens the block then climbs to the top while three short things are said, and the
 * petals gather in a circle round the citadel.
 *
 * Everything follows one number, where the page is scrolled to, smoothed by `createGlide`. `story-path.ts` turns that number
 * into places. The page itself is never held back or hurried: the wheel, keys and fingers scroll it as on any other page.
 *
 * With less motion turned on, when data is being saved, or on a device that can't draw all this, there is no opening: the page
 * begins with the still hero.
 */
export function Story({ children, castle, steps, lines }: { children: ReactNode; castle: ReactNode; steps: [title: string, body: string][]; /** Said during the opening. */ lines: [title: string, body: string][] }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const run = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const openingHost = useRef<HTMLDivElement>(null);
  const seed = useRef<HTMLDivElement>(null);
  const sakuraBackHost = useRef<HTMLDivElement>(null);
  const sakuraFrontHost = useRef<HTMLDivElement>(null);
  const treeBox = useRef<HTMLDivElement>(null);
  const atmosphereRef = useRef<SakuraView>({ ...SAKURA_START });
  const sceneRef = useRef<Awaited<ReturnType<typeof startOpening>> | null>(null);
  const season = useSeason();
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(false);
  const [sakuraReady, setSakuraReady] = useState(false);
  const [seedReady, setSeedReady] = useState(false);
  const seasonNow = useRef(season);
  useEffect(() => { seasonNow.current = season; sceneRef.current?.season(season); }, [season]);

  // The scrolling, the opening and the citadel. Runs once; changing the season doesn't disturb it.
  useEffect(() => {
    const top = root.current!, saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    /** No opening: the hero stands at once, and the page is as long as it is without one. Whoever has scrolled already stays with what they see. */
    const plain = () => { const was = run.current!.offsetHeight, y = scrollY; top.dataset.plain = ""; if (y > 0 && was) scrollTo({ top: Math.max(0, y - was), behavior: "instant" }); };
    if (saving || matchMedia("(prefers-reduced-motion: reduce)").matches) { plain(); return; }
    if (!lastPace()) plain();

    const view: View = { ...START }, sakura = atmosphereRef.current, stops: (() => void)[] = [], scene: OpeningStage = { at: 0, seed: seed.current!, tree: treeBox.current!, sakura };
    sakura.citadel = { place: box.current!.parentElement!, view };
    const teller = createTeller(TOLD); stops.push(teller.stop);
    let gone = false;

    // Where everything lies on the page. Read only when something changes its size, never while scrolling.
    const glide = createGlide(), all = (name: string) => [...top.querySelectorAll<HTMLElement>(name)], said = all("[data-opening]"), skip = all("[data-skip]"), hint = all("[data-hint]"), told = [...all("[data-intro]"), ...all("[data-step]")], late = all("[data-late]"), drawn = all("[data-castle]");
    let wide = true, start = 0, open = 0, far = 1, from = 0, to = 1, screen = 1;
    const measure = () => {
      const r = top.getBoundingClientRect(), s = stage.current!, place = sakura.citadel!.place; wide = matchMedia("(min-width: 1024px)").matches; screen = innerHeight; start = r.top + scrollY - (parseFloat(getComputedStyle(s).top) || 0); open = run.current!.offsetHeight;
      const b = s.getBoundingClientRect(), p = place.getBoundingClientRect(), y = p.top - b.top + (r.top + scrollY - start); // How far down the stage the citadel stands.
      far = Math.max(1, wide ? r.height - open - b.height : b.height); from = Math.max(0, y + p.height * 0.5 - screen * 0.72); to = Math.max(from + 200, y - screen * 0.1);
    };
    const show = (el: HTMLElement, seen: number, y = 0) => { const k = Math.round(seen * 1000) / 1000; el.style.opacity = String(k); el.style.visibility = k > 0 ? "visible" : "hidden"; el.style.transform = y ? `translate3d(0, ${y.toFixed(2)}px, 0)` : ""; };
    const place = (at: number) => {
      const o = open > 0 ? clamp(at / open) : 1, s = opening(o), p = clamp((at - open) / far), before = view.climb;
      scene.at = o; const { ring, ...pose } = wide ? climbing(p) : passing((at - open - from) / (to - from)); Object.assign(view, pose, { built: o >= 1 ? 1 : s.built, landed: o >= 0.96 }); if (view.climb === 6 && before < 6 && before > 4) view.strikes++;
      sakura.progress = p; sakura.travel = at / (screen * 3.2); sakura.ring = ring; sakura.air = s.air; sakura.wood = s.wood; sakura.bloom = s.bloom;
      said.forEach((el, n) => show(el, s.lines[n]!, (o < [0.12, 0.4, 0.7][n]! ? 1 : -1) * (1 - s.lines[n]!) * 30));
      skip.forEach((el) => show(el, s.skip)); hint.forEach((el) => show(el, s.hint, (1 - s.hint) * 18));
      // The hero's words stay where a reader's software and the Tab key can find them, even while they can't be seen yet.
      words.current!.style.opacity = String(s.words); words.current!.style.transform = s.words < 1 ? `translate3d(0, ${((1 - s.words) * 34).toFixed(2)}px, 0)` : ""; words.current!.style.pointerEvents = s.words < 0.6 ? "none" : "";
      late.forEach((el) => { el.style.opacity = String(s.near); }); drawn.forEach((el) => { el.style.opacity = String(s.near); });
      if (wide) saying(p, told.length - 1).forEach((t, n) => show(told[n]!, t.seen, t.off * 44)); else told.forEach((el, n) => { if (!n) show(el, 1); });
      teller.at(reading(o, wide ? p : 0, told.length - 1));
    };
    // How far the page is scrolled is written down when it changes. Asked for in every picture, the browser works out the whole layout for it each time.
    let frame = 0, last = 0, rest = false, y = scrollY; const rolled = () => { y = scrollY; }; addEventListener("scroll", rolled, { passive: true });
    // The words are gone a moment before this is stopped, when someone leaves the page while it still glides.
    const tick = (now: number) => { if (!words.current) return; const dt = Math.min((now - last) / 1000, 0.05); last = now; const goal = y - start, was = glide.at, at = glide.step(goal, dt); if (at !== was || !rest) { place(at); rest = at === goal; } frame = requestAnimationFrame(tick); };
    const again = () => { if (gone || !stage.current) return; measure(); rest = false; }; // The page may have been left a moment ago.
    const wake = (on: boolean) => { cancelAnimationFrame(frame); if (!on) { teller.leave(); return; } rolled(); again(); glide.jump(y - start); last = performance.now(); frame = requestAnimationFrame(tick); };
    const seen = new IntersectionObserver(([e]) => wake(e!.isIntersecting), { rootMargin: "200px" }); seen.observe(top);
    const sizes = new ResizeObserver(again); [top, stage.current!, sakura.citadel.place].forEach((x) => sizes.observe(x));
    // Tab goes to a button of the hero while the opening still runs: go to where it can be seen.
    const reach = (e: FocusEvent) => { if (words.current?.contains(e.target as Node) && scrollY - start < open) scrollTo({ top: start + open, behavior: "instant" }); }; top.addEventListener("focusin", reach);
    // A link to a place further down glides there, and the wind picks up on the way.
    const glideTo = (e: MouseEvent) => { if ((e.target as Element).closest?.("[data-hint]")) { scrollTo({ top: start + open * 0.34, behavior: "smooth" }); return; } if ((e.target as Element).closest?.("[data-skip]")) { scrollTo({ top: start + open, behavior: "smooth" }); return; } if (!(e.target as Element).closest?.('a[href^="#"]')) return; const page = document.documentElement; page.style.scrollBehavior = "smooth"; setTimeout(() => { page.style.scrollBehavior = ""; }, 1600); }; top.addEventListener("click", glideTo);
    measure(); glide.jump(scrollY - start); top.dataset.run = ""; place(glide.at);
    stops.push(() => { cancelAnimationFrame(frame); removeEventListener("scroll", rolled); seen.disconnect(); sizes.disconnect(); top.removeEventListener("focusin", reach); top.removeEventListener("click", glideTo); delete top.dataset.run; Object.assign(sakura, SAKURA_START); });

    const drawOpening = async () => {
      if (!open) return; if (!drawsWell()) { plain(); again(); return; } const canvas = document.createElement("canvas"); canvas.className = "absolute inset-0 size-full"; canvas.setAttribute("aria-hidden", "true"); const off = () => { canvas.remove(); setSeedReady(false); };
      try {
        const { startOpening } = await import("./opening-scene"); if (gone || !openingHost.current) return; openingHost.current.append(canvas);
        const asked = seasonNow.current, one = await startOpening(canvas, openingHost.current, scene, asked, () => setSeedReady(true), () => { off(); plain(); again(); }); if (gone) { one.stop(); off(); return; } if (seasonNow.current !== asked) one.season(seasonNow.current); sceneRef.current = one; stops.push(() => { sceneRef.current = null; one.stop(); off(); });
      } catch { off(); if (!gone) { plain(); again(); } } // It can't be drawn here: the page begins with the hero.
    };

    const drawCitadel = async () => {
      if (!drawsWell()) return; // The drawing stays.
      // A canvas can't be reused after its context is freed, so each run gets its own.
      const canvas = document.createElement("canvas");
      canvas.className = "absolute inset-0 size-full";
      canvas.setAttribute("aria-hidden", "true");
      try {
        const { startCitadel } = await import("./citadel-scene");
        // The drawing finishes building itself first, then this one takes over in the same pose.
        const building = box.current?.previousElementSibling?.getAnimations({ subtree: true }).filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime)) ?? [];
        if (!open) await Promise.allSettled(building.map((a) => a.finished));
        if (gone || !box.current) return;
        box.current.append(canvas);
        const stop = await startCitadel(canvas, box.current, view, () => setReady(true), () => { setReady(false); canvas.remove(); });
        if (gone) { stop(); canvas.remove(); return; }
        stops.push(() => { stop(); canvas.remove(); });
      } catch { canvas.remove(); } // No WebGL here: the drawing stays.
    };

    const near = new IntersectionObserver((all) => { if (all.some((e) => e.isIntersecting)) go(); }, { rootMargin: "400px" });
    const go = () => {
      near.disconnect();
      // The opening comes first, as it is what people see. The tree and the citadel get ready behind it.
      void drawOpening().finally(() => {
        if (gone) return; setInView(true);
        if ("requestIdleCallback" in window) requestIdleCallback(() => void drawCitadel(), { timeout: 600 });
        else setTimeout(drawCitadel, 100);
      });
    };
    near.observe(root.current!);
    return () => {
      gone = true;
      near.disconnect();
      stops.forEach((s) => s());
      setReady(false);
    };
  }, []);

  // Seasonal 3D WebGL atmosphere (Winter Snow or Sakura Blossom) — swaps cleanly when toggled
  useEffect(() => {
    if (!inView) return;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (saving || still || !lastPace() || !drawsWell()) return;

    const backHost = sakuraBackHost.current;
    const frontHost = sakuraFrontHost.current;
    const stageEl = stage.current;
    const treeEl = treeBox.current;
    if (!backHost || !frontHost || !stageEl || !treeEl) return;

    let gone = false;
    let stopScene: (() => void) | null = null;
    // The scene of the other season keeps its last picture until this one is there.
    const before = [...backHost.children, ...frontHost.children];
    const backCanvas = document.createElement("canvas");
    const frontCanvas = document.createElement("canvas");
    backCanvas.className = "absolute inset-0 size-full";
    frontCanvas.className = "absolute inset-0 size-full";
    backCanvas.setAttribute("aria-hidden", "true");
    frontCanvas.setAttribute("aria-hidden", "true");

    const mount = async () => {
      try {
        const starter =
          season === "winter"
            ? (await import("./winter-scene")).startWinter
            : (await import("./sakura-scene")).startSakura;
        if (gone) return;
        backHost.append(backCanvas);
        frontHost.append(frontCanvas);
        const stop = await starter(
          backCanvas,
          frontCanvas,
          stageEl,
          atmosphereRef.current,
          treeEl,
          () => { before.forEach((c) => c.remove()); if (!gone) setSakuraReady(true); },
          () => {
            if (!gone) setSakuraReady(false);
            backCanvas.remove();
            frontCanvas.remove();
          },
        );
        if (gone) {
          stop();
          backCanvas.remove();
          frontCanvas.remove();
          return;
        }
        stopScene = stop;
      } catch {
        backCanvas.remove();
        frontCanvas.remove();
      }
    };

    void mount();

    return () => {
      gone = true;
      setSakuraReady(false);
      stopScene?.();
      // It fades out with the box it stands in, and only then gives back its place.
      setTimeout(() => [backCanvas, frontCanvas].forEach((c) => { c.remove(); c.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext(); }), 800);
    };
  }, [inView, season]);

  return (
    <section ref={root} className="story relative overflow-x-clip lg:-mt-19">
      <div ref={stage} className="story-stage relative w-full overflow-hidden lg:sticky lg:top-0 lg:h-dvh lg:min-h-[40rem]">
        {/* The cherry tree. This picture of it is there at once, and stays for whoever wants no motion; the living tree takes over in exactly the same place. The picture leaves when the tree behind it is fully there, so the tree is never half gone. */}
        <div aria-hidden data-late className="story-tree pointer-events-none absolute inset-0 z-[2] overflow-hidden">
          <div ref={treeBox} className={cx("story-tree-box", sakuraReady && "opacity-0 transition-opacity delay-700 duration-500")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={season}
              src={`/sakura/tree-${season}-1000.webp`}
              srcSet={`/sakura/tree-${season}-1000.webp 1000w, /sakura/tree-${season}-1600.webp 1600w`}
              sizes="(min-width: 1024px) 59vw, (min-width: 640px) 100vw, 132vw"
              alt=""
              decoding="async"
              width={1000}
              height={480}
              // The page opens without the tree, so the words, their letters and the styles are fetched before it.
              fetchPriority="low"
              className="size-full select-none dark:brightness-90"
            />
          </div>
        </div>

        {/* Back 3D WebGL atmosphere layer: volumetric sunlight/frost, Citadel halo & mid/far particles */}
        <div
          ref={sakuraBackHost}
          aria-hidden
          className={cx("story-air pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700", !sakuraReady && "opacity-0")}
        />

        {/* Hero typography & interactive 3D CodeCitadel voxel castle */}
        <div className="story-words relative z-10 mx-auto grid grid-cols-1 h-full max-w-7xl items-center gap-x-8 px-4 sm:px-8 lg:grid-cols-[1.05fr_1fr]">
          <div className="grid items-center lg:pb-16 lg:*:[grid-area:1/1]">
            <div ref={words} className="story-late relative z-1"><div data-intro>{children}</div></div>
            {steps.map(([title, body], n) => (
              <div key={title} data-step className="invisible relative z-1 max-lg:hidden motion-reduce:hidden">
                <div aria-hidden className="mb-8 flex items-end gap-1.5">{steps.map((s, i) => <span key={s[0]} className={cx("w-9 rounded-sm", i <= n ? "bg-gold-mark" : "bg-line")} style={{ height: 8 + i * 9 }} />)}</div>
                <h2 className="max-w-[13ch] text-6xl leading-[1.04] tracking-[-0.03em] xl:text-[4.25rem]">{title}</h2>
                <p className="mt-6 max-w-[42ch] text-xl text-muted">{body}</p>
              </div>
            ))}
          </div>
          <div className="relative mx-auto mt-12 aspect-square w-full max-w-md lg:mt-0 lg:aspect-auto lg:h-[min(88dvh,52rem)] lg:max-w-none">
            <div data-castle className="story-late size-full"><div className={cx("size-full transition-opacity duration-500", ready && "opacity-0")}>{castle}</div></div>
            <div ref={box} className={cx("pointer-events-none absolute inset-0 -inset-y-[32%] transition-opacity duration-500 lg:-inset-x-[22%] lg:-inset-y-[18%] lg:[mask-image:linear-gradient(to_right,transparent,black_12%)]", !ready && "opacity-0")} />
          </div>
        </div>

        {/* A spray of the tree right in front of us, out of focus */}
        <div aria-hidden data-late className="story-late pointer-events-none absolute inset-0 z-[18] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/sakura/near-${season}.webp`}
            alt=""
            decoding="async"
            loading="lazy"
            className="story-near absolute -bottom-3 -left-3 hidden origin-bottom-left select-none opacity-90 lg:block dark:opacity-70 dark:brightness-65"
          />
        </div>

        {/* The opening: a small gold block alone on the page. This drawing of it is there at once; the living one takes its place. */}
        <div ref={openingHost} aria-hidden className="story-opening pointer-events-none absolute inset-x-0 top-0 z-[15]">
          <div ref={seed} className={cx("story-seed transition-opacity duration-300", seedReady && "opacity-0")}>
            <svg viewBox="-0.7071 -0.82 1.4142 1.64" className="w-full overflow-visible"><path d="M0-.8132.7071-.4116 0-.0099-.7071-.4116Z" fill="#e9c455" /><path d="M-.7071-.4116 0-.0099V.8132L-.7071.4116Z" fill="#cb7f20" /><path d="M.7071-.4116 0-.0099V.8132L.7071.4116Z" fill="#d6a64e" /></svg>
          </div>
        </div>
        <div className="story-opening story-lines pointer-events-none absolute inset-x-0 top-0 z-[16]">
          <div className="mx-auto h-full max-w-7xl px-4 sm:px-8"><div className="relative h-full">
            {lines.map(([title, body], n) => <div key={title} data-opening className={cx("story-line", n > 0 && "invisible")}><p className="text-4xl leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-5xl xl:text-6xl">{title}</p><p className="mt-4 max-w-[34ch] text-lg text-muted sm:text-xl">{body}</p></div>)}
            <button type="button" data-skip className="pointer-events-auto absolute bottom-3 left-0 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-ink lg:bottom-6">Skip <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4"><path d="M12 5v14M6 13l6 6 6-6" /></svg></button>
          </div></div>
        </div>

        {/* A small gold block that hops down three stairs, again and again: scroll on, one step at a time. It leaves with the first bit of scrolling. */}
        <div className="story-opening pointer-events-none absolute inset-x-0 top-0 z-[17]">
          <button type="button" data-hint className="story-hint pointer-events-auto absolute bottom-1 left-[36%] flex w-28 -translate-x-1/2 flex-col items-center pt-2 pb-1 text-sm font-medium text-muted hover:text-ink sm:left-1/2 lg:bottom-5">
            <svg viewBox="0 0 112 74" className="looks w-20 overflow-visible sm:w-26" aria-hidden>
              <g className="stairs"><rect x="6" y="38" width="30" height="34" rx="5" /><rect x="41" y="50" width="30" height="22" rx="5" /><rect x="76" y="62" width="30" height="10" rx="5" /></g>
              <g className="hop"><g className="squash">
                <rect x="-11" y="-22" width="22" height="22" rx="5.5" fill="#f59e0b" /><path d="M-11-14.500v-2a5.5 5.5 0 0 1 5.5-5.500h11a5.5 5.5 0 0 1 5.5 5.500v2a4 4 0 0 0-4-4h-14a4 4 0 0 0-4 4Z" fill="#fcd373" />
                <g className="face"><circle cx="-4.2" cy="-11.5" r="1.9" className="eye" fill="#3b1d02" /><circle cx="4.2" cy="-11.5" r="1.9" className="eye" fill="#3b1d02" /><path d="M-2.6-7.600q2.6 2.8 5.2 0" fill="none" stroke="#3b1d02" strokeWidth="1.5" strokeLinecap="round" /><circle cx="-7.6" cy="-8" r="1.5" fill="#fff" opacity="0.45" /><circle cx="7.6" cy="-8" r="1.5" fill="#fff" opacity="0.45" /></g>
              </g></g>
            </svg>
            <span className="mt-1">Scroll down</span>
          </button>
        </div>

        {/* Front 3D WebGL atmosphere layer: foreground bokeh crystals/petals & fluid cursor wind ribbon */}
        <div
          ref={sakuraFrontHost}
          aria-hidden
          className={cx("story-air pointer-events-none absolute inset-0 z-20 transition-opacity duration-700", !sakuraReady && "opacity-0")}
        />
      </div>
      {/* This is how far one scrolls through the opening. */}
      <div ref={run} aria-hidden className="story-run" />
    </section>
  );
}
