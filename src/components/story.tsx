"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { lastPace } from "@/lib/pace";
import { SAKURA_START, type SakuraView } from "@/lib/sakura-physics";
import { START, type View } from "./citadel-map";
import { useSeason } from "./season-toggle";
import { cx } from "./ui";
import "./story.css";

/**
 * The landing hero: a living cherry tree (snow-covered in winter, in blossom in spring) whose branches sway in the wind and
 * in the wake of the pointer, falling petals or snow, and the floating 3D CodeCitadel voxel castle.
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
  const treeBox = useRef<HTMLDivElement>(null);
  const atmosphereRef = useRef<SakuraView>({ ...SAKURA_START });
  const season = useSeason();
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
    if (saving || still || !lastPace()) return;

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
    <section ref={root} className="relative overflow-x-clip lg:-mt-19 motion-safe:lg:h-[420vh]">
      <div ref={stage} className="story-stage relative w-full overflow-hidden lg:sticky lg:top-0 lg:h-dvh lg:min-h-[40rem]">
        {/* The cherry tree. This picture of it is there at once, and stays for whoever wants no motion; the living tree takes over in exactly the same place. The picture leaves when the tree behind it is fully there, so the tree is never half gone. */}
        <div aria-hidden className="story-tree pointer-events-none absolute inset-0 z-[2] overflow-hidden">
          <div ref={treeBox} className={cx("story-tree-box", sakuraReady && "opacity-0 transition-opacity delay-700 duration-500")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={season}
              src={`/sakura/tree-${season}-1000.webp`}
              srcSet={`/sakura/tree-${season}-1000.webp 1000w, /sakura/tree-${season}-1600.webp 1600w`}
              sizes="(min-width: 1024px) 59vw, (min-width: 640px) 100vw, 132vw"
              alt=""
              decoding="async"
              fetchPriority="high"
              className="size-full select-none dark:brightness-90"
            />
          </div>
        </div>

        {/* Back 3D WebGL atmosphere layer: volumetric sunlight/frost, Citadel halo & mid/far particles */}
        <div
          ref={sakuraBackHost}
          aria-hidden
          className={cx("pointer-events-none absolute inset-0 z-[1] transition-opacity duration-700", !sakuraReady && "opacity-0")}
        />

        {/* Hero typography & interactive 3D CodeCitadel voxel castle */}
        <div className="story-words relative z-10 mx-auto grid grid-cols-1 h-full max-w-7xl items-center gap-x-8 px-4 sm:px-8 lg:grid-cols-[1.05fr_1fr]">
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

        {/* A spray of the tree right in front of us, out of focus */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[18] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/sakura/near-${season}.webp`}
            alt=""
            decoding="async"
            className="story-near absolute -bottom-3 -left-3 hidden origin-bottom-left select-none opacity-90 lg:block dark:opacity-70 dark:brightness-65"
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
