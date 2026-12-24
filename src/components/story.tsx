"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AethriaGuest, STRIKE } from "./aethria-guest";
import { START, type View } from "./citadel-map";
import { cx } from "./ui";
import "./story.css";

/**
 * The castle on the landing page. On large screens it stays in place while you scroll: the castle turns, and a
 * block climbs its stairs as the text changes. GSAP ties that to the scroll and Three.js (WebGL) draws it.
 * The server's drawing and words show first. Neither library is fetched until someone scrolls near it,
 * and never for people who prefer less motion or are saving data.
 */
export function Story({ children, castle, steps }: { children: ReactNode; castle: ReactNode; steps: [title: string, body: string][] }) {
  const root = useRef<HTMLElement>(null), box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (saving || still) return;
    const view: View = { ...START }, stops: (() => void)[] = [];
    const strike = () => { view.strikes++; };
    addEventListener(STRIKE, strike); stops.push(() => removeEventListener(STRIKE, strike));
    // Everything goes back to the start except the count of strikes, which only ever grows.
    const restart = () => { Object.assign(view, START, { strikes: view.strikes }); };
    let gone = false;
    const scroll = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
      if (gone || !root.current) return;
      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia(root.current);
      media.add("(min-width: 1024px)", () => {
        const text = gsap.utils.toArray<HTMLElement>("[data-step]"), tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.7 } });
        const swap = (out: string | HTMLElement, into: HTMLElement | undefined, at: number) => {
          tl.to(out, { autoAlpha: 0, y: -40, duration: 0.35, ease: "power2.in" }, at);
          if (into) tl.fromTo(into, { autoAlpha: 0, y: 48 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power2.out" }, at + 0.35);
        };
        swap("[data-intro]", text[0], 0.15); swap(text[0]!, text[1], 1.35); swap(text[1]!, text[2], 2.55);
        tl.to(view, { climb: 2, duration: 1.2 }, 0.15).to(view, { climb: 4, duration: 1.2 }, 1.35).to(view, { climb: 6, duration: 1.3 }, 2.55);
        // First low beside the stairs, then round the side, then up to the tower.
        tl.to(view, { turn: 0.5, tilt: -0.1, zoom: 1.32, rise: -0.9, duration: 1.1, ease: "power1.inOut" }, 0.15)
          .to(view, { turn: 1.05, tilt: -0.16, zoom: 1.4, rise: 1, duration: 1.1, ease: "power1.inOut" }, 1.35)
          .to(view, { turn: 0.4, tilt: 0.08, zoom: 1.12, rise: 1.6, duration: 1.2, ease: "power1.inOut" }, 2.55).to({}, { duration: 0.4 });
        // Aethria flies off upwards, and the blocks ripple once more when the block reaches the top.
        tl.to("[data-guest]", { autoAlpha: 0, y: -170, scale: 0.4, duration: 0.3, ease: "power2.in" }, 0.05).call(strike, [], 3.85);
        return restart;
      });
      // Phones scroll past it the normal way, and the block climbs meanwhile.
      media.add("(max-width: 1023px)", () => { gsap.to(view, { climb: 6, turn: 0.6, ease: "none", scrollTrigger: { trigger: box.current, start: "center 60%", end: "bottom top", scrub: 0.7 } }); return restart; });
      stops.push(() => media.revert());
    };
    const draw = async () => {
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
    // It sits further down the page now, so nothing is fetched for people who never get that far.
    const near = new IntersectionObserver((all) => { if (all.some((e) => e.isIntersecting)) go(); }, { rootMargin: "400px" });
    const go = () => { cleanup(); void scroll().catch(() => {}); if ("requestIdleCallback" in window) requestIdleCallback(() => void draw(), { timeout: 600 }); else setTimeout(draw, 100); };
    const cleanup = () => near.disconnect();
    near.observe(root.current!);
    return () => { gone = true; cleanup(); stops.forEach((s) => s()); setReady(false); };
  }, []);

  return (
    <section ref={root} className="overflow-x-clip motion-safe:lg:h-[420vh]">
      <div className="mx-auto grid max-w-7xl items-center gap-x-8 px-4 sm:px-8 lg:sticky lg:top-0 lg:h-dvh lg:min-h-[38rem] lg:grid-cols-[1.05fr_1fr]">
        <div className="grid items-center pt-10 lg:pt-0 lg:pb-20 lg:*:[grid-area:1/1]">
          <div data-intro className="relative z-1">{children}</div>
          {steps.map(([title, body], n) => (
            <div key={title} data-step className="invisible relative z-1 max-lg:hidden motion-reduce:hidden">
              <div aria-hidden className="mb-8 flex items-end gap-1.5">{steps.map((s, i) => <span key={s[0]} className={cx("w-9 rounded-sm", i <= n ? "bg-gold-mark" : "bg-line")} style={{ height: 8 + i * 9 }} />)}</div>
              <h2 className="max-w-[13ch] text-6xl leading-[1.04] tracking-[-0.03em] xl:text-[4.25rem]">{title}</h2>
              <p className="mt-6 max-w-[42ch] text-xl text-muted">{body}</p>
            </div>
          ))}
        </div>
        <div className="relative mx-auto guest-box mt-32 aspect-square w-full max-w-md lg:mt-0 lg:aspect-auto lg:h-[min(88dvh,52rem)] lg:max-w-none">
          <div className={cx("size-full transition-opacity duration-500", ready && "opacity-0")}>{castle}</div>
          <div ref={box} className={cx("pointer-events-none absolute inset-0 -inset-y-[32%] transition-opacity duration-500 lg:-inset-x-[22%] lg:-inset-y-[18%] lg:[mask-image:linear-gradient(to_right,transparent,black_12%)]", !ready && "opacity-0")} />
          <AethriaGuest />
        </div>
      </div>
    </section>
  );
}
