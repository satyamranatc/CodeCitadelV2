"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SAKURA_START, type SakuraView } from "@/lib/sakura-physics";
import { START, type View } from "./citadel-map";
import { useSeason } from "./season-toggle";
import { cx } from "./ui";
import "./story.css";

/**
 * The landing hero: an ultra-realistic, scroll-scrubbed 3D seasonal atmosphere (Indian Winter Snow
 * or Lavender Sakura Blossom) paired with the floating 3D CodeCitadel voxel castle.
 *
 * On desktop the stage stays sticky across 420vh while GSAP ScrollTrigger scrubs both scenes
 * smoothly forward and backward, and switching between Winter Snow and Sakura crossfades the
 * atmosphere seamlessly without disturbing scroll progress or the Citadel castle.
 *
 * Respects prefers-reduced-motion and saveData by keeping a serene static botanical composition.
 */
export function Story({ children, castle, steps }: { children: ReactNode; castle: ReactNode; steps: [title: string, body: string][] }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const sakuraBackHost = useRef<HTMLDivElement>(null);
  const sakuraFrontHost = useRef<HTMLDivElement>(null);
  const atmosphereRef = useRef<SakuraView>({ ...SAKURA_START });
  const season = useSeason();
  const isWinter = season === "winter";
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(false);
  const [sakuraReady, setSakuraReady] = useState(false);

  // ScrollTrigger + 3D Citadel voxel castle (runs once, never interrupted by season toggle)
  useEffect(() => {
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (saving || still) return;

    const view: View = { ...START };
    const sakura = atmosphereRef.current;
    const stops: (() => void)[] = [];
    const strike = () => { view.strikes++; };
    // Everything goes back to the start except the count of strikes, which only ever grows.
    const restart = () => {
      Object.assign(view, START, { strikes: view.strikes });
      Object.assign(sakura, SAKURA_START);
    };
    let gone = false;

    const scroll = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (gone || !root.current) return;
      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia(root.current);
      media.add("(min-width: 1024px)", () => {
        const text = gsap.utils.toArray<HTMLElement>("[data-step]");
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.7,
            onUpdate: (self) => {
              sakura.progress = self.progress;
              sakura.breeze = Math.min(1, Math.abs(self.getVelocity()) / 1800);
            },
          },
        });
        const swap = (out: string | HTMLElement, into: HTMLElement | undefined, at: number) => {
          tl.to(out, { autoAlpha: 0, y: -40, duration: 0.35, ease: "power2.in" }, at);
          if (into) tl.fromTo(into, { autoAlpha: 0, y: 48 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power2.out" }, at + 0.35);
        };
        swap("[data-intro]", text[0], 0.15);
        swap(text[0]!, text[1], 1.35);
        swap(text[1]!, text[2], 2.55);
        tl.to(view, { climb: 2, duration: 1.2 }, 0.15)
          .to(view, { climb: 4, duration: 1.2 }, 1.35)
          .to(view, { climb: 6, duration: 1.3 }, 2.55);
        // First low beside the stairs, then round the side, then up to the tower.
        tl.to(view, { turn: 0.5, tilt: -0.1, zoom: 1.32, rise: -0.9, duration: 1.1, ease: "power1.inOut" }, 0.15)
          .to(view, { turn: 1.05, tilt: -0.16, zoom: 1.4, rise: 1, duration: 1.1, ease: "power1.inOut" }, 1.35)
          .to(view, { turn: 0.4, tilt: 0.08, zoom: 1.12, rise: 1.6, duration: 1.2, ease: "power1.inOut" }, 2.55)
          .to({}, { duration: 0.4 });
        // The blocks ripple once more when the block reaches the top.
        tl.call(strike, [], 3.85);
        return restart;
      });
      // Phones scroll past it the normal way while particles drift and the block climbs.
      media.add("(max-width: 1023px)", () => {
        gsap.to(view, {
          climb: 6,
          turn: 0.6,
          ease: "none",
          scrollTrigger: {
            trigger: box.current,
            start: "center 60%",
            end: "bottom top",
            scrub: 0.7,
          },
        });
        ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: "bottom top",
          scrub: 0.7,
          onUpdate: (self) => {
            sakura.progress = self.progress;
            sakura.breeze = Math.min(1, Math.abs(self.getVelocity()) / 1600);
          },
        });
        return restart;
      });
      stops.push(() => media.revert());
    };

    const drawCitadel = async () => {
      // A canvas can't be reused after its context is freed, so each run gets its own.
      const canvas = document.createElement("canvas");
      canvas.className = "absolute inset-0 size-full";
      canvas.setAttribute("aria-hidden", "true");
      try {
        const { startCitadel } = await import("./citadel-scene");
        // The drawing finishes building itself first, then this one takes over in the same pose.
        const building = box.current?.previousElementSibling?.getAnimations({ subtree: true }).filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime)) ?? [];
        await Promise.allSettled(building.map((a) => a.finished));
        if (gone || !box.current) return;
        box.current.append(canvas);
        const stop = startCitadel(canvas, box.current, view, () => setReady(true), () => { setReady(false); canvas.remove(); });
        stops.push(() => { stop(); canvas.remove(); });
      } catch { canvas.remove(); } // No WebGL here: the drawing stays.
    };

    const near = new IntersectionObserver((all) => { if (all.some((e) => e.isIntersecting)) go(); }, { rootMargin: "400px" });
    const go = () => {
      cleanup();
      setInView(true);
      void scroll().catch(() => {});
      if ("requestIdleCallback" in window) requestIdleCallback(() => void drawCitadel(), { timeout: 600 });
      else setTimeout(drawCitadel, 100);
    };
    const cleanup = () => near.disconnect();
    near.observe(root.current!);
    return () => {
      gone = true;
      cleanup();
      stops.forEach((s) => s());
      setReady(false);
    };
  }, []);

  // Seasonal 3D WebGL atmosphere (Winter Snow or Sakura Blossom) — swaps cleanly when toggled
  useEffect(() => {
    if (!inView) return;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (saving || still) return;

    const backHost = sakuraBackHost.current;
    const frontHost = sakuraFrontHost.current;
    const stageEl = stage.current;
    if (!backHost || !frontHost || !stageEl) return;

    let gone = false;
    let stopScene: (() => void) | null = null;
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
          () => { if (!gone) setSakuraReady(true); },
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
      backCanvas.remove();
      frontCanvas.remove();
    };
  }, [inView, season]);

  const branchTone = isWinter
    ? "hue-rotate-[-36deg] saturate-[0.58] brightness-[1.16] contrast-[1.06] drop-shadow-[0_6px_22px_rgba(125,180,255,0.28)] dark:hue-rotate-[-34deg] dark:brightness-[1.05] dark:saturate-[0.72]"
    : "dark:brightness-90 dark:saturate-110";

  return (
    <section ref={root} className="relative overflow-x-clip lg:-mt-19 motion-safe:lg:h-[420vh]">
      <div ref={stage} className="relative w-full overflow-hidden lg:sticky lg:top-0 lg:h-dvh lg:min-h-[40rem]">
        {/* Static anchored seasonal canopy — lavender Sakura in spring, frost-kissed silver-ice in winter */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[2] overflow-hidden lg:[mask-image:radial-gradient(11rem_3.4rem_at_max(7.5rem,calc(50vw-32.5rem))_2.4rem,rgba(0,0,0,0.16)_35%,black_100%)]"
        >
          {/* Secondary outer rightward twigs layered subtly behind the main bough */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sakura/branch-depth.webp?v=2"
            alt=""
            decoding="async"
            className={cx(
              "absolute -top-6 left-[18vw] hidden w-[36vw] max-w-[34rem] origin-top-left rotate-[6deg] select-none opacity-80 transition-[filter] duration-700 lg:block",
              branchTone,
            )}
          />
          {/* Main sweeping canopy pinned cleanly in the upper-left corner */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sakura/branch-main.webp?v=2"
            alt=""
            decoding="async"
            fetchPriority="high"
            className={cx(
              "absolute -top-2 -left-2 w-[78vw] max-w-[32rem] origin-top-left select-none transition-[filter] duration-700 sm:w-[62vw] lg:w-[46vw] lg:max-w-[44rem]",
              branchTone,
            )}
          />
        </div>

        {/* Back 3D WebGL atmosphere layer: volumetric sunlight/frost, Citadel halo & mid/far particles */}
        <div
          ref={sakuraBackHost}
          aria-hidden
          className={cx("pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700", !sakuraReady && "opacity-0")}
        />

        {/* Hero typography & interactive 3D CodeCitadel voxel castle */}
        <div className="relative z-10 mx-auto grid h-full max-w-7xl items-center gap-x-8 px-4 pt-20 sm:px-8 sm:pt-24 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
          <div className="grid items-center lg:pb-16 lg:*:[grid-area:1/1]">
            <div data-intro className="relative z-1">{children}</div>
            {steps.map(([title, body], n) => (
              <div key={title} data-step className="invisible relative z-1 max-lg:hidden motion-reduce:hidden">
                <div aria-hidden className="mb-8 flex items-end gap-1.5">{steps.map((s, i) => <span key={s[0]} className={cx("w-9 rounded-sm", i <= n ? "bg-gold-mark" : "bg-line")} style={{ height: 8 + i * 9 }} />)}</div>
                <h2 className="max-w-[13ch] text-6xl leading-[1.04] tracking-[-0.03em] xl:text-[4.25rem]">{title}</h2>
                <p className="mt-6 max-w-[42ch] text-xl text-muted">{body}</p>
              </div>
            ))}
          </div>
          <div className="relative mx-auto mt-12 aspect-square w-full max-w-md lg:mt-0 lg:aspect-auto lg:h-[min(88dvh,52rem)] lg:max-w-none">
            <div className={cx("size-full transition-opacity duration-500", ready && "opacity-0")}>{castle}</div>
            <div ref={box} className={cx("pointer-events-none absolute inset-0 -inset-y-[32%] transition-opacity duration-500 lg:-inset-x-[22%] lg:-inset-y-[18%] lg:[mask-image:linear-gradient(to_right,transparent,black_12%)]", !ready && "opacity-0")} />
          </div>
        </div>

        {/* Static bottom-left foreground bokeh cluster */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[18] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/sakura/branch-fg-bokeh.webp?v=2"
            alt=""
            decoding="async"
            className={cx(
              "absolute -bottom-3 -left-3 hidden w-[26vw] max-w-[24rem] origin-bottom-left select-none opacity-90 transition-[filter] duration-700 lg:block",
              isWinter ? "hue-rotate-[-28deg] saturate-[0.3] brightness-[1.24] dark:brightness-95" : "dark:brightness-85",
            )}
          />
        </div>

        {/* Front 3D WebGL atmosphere layer: foreground bokeh crystals/petals & fluid cursor wind ribbon */}
        <div
          ref={sakuraFrontHost}
          aria-hidden
          className={cx("pointer-events-none absolute inset-0 z-20 transition-opacity duration-700", !sakuraReady && "opacity-0")}
        />
      </div>
    </section>
  );
}
