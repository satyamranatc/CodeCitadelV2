"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { NewsVibe } from "@/lib/news-vibe";
import { AethriaBody, type Mood } from "./aethria-mascot";
import { colorOf, Rampart } from "./cover";
import { HeroSakura } from "./hero-sakura";
import { HeroWinter } from "./hero-winter";
import { SeasonToggle, useSeason } from "./season-toggle";
import { cx } from "./ui";
import "./hero-vibe.css";

type Stage = "idle" | "entering" | "tap" | "leaving" | "lit" | "fading";

const SPARKS = [
  [-36, -24], [-14, -40], [18, -36], [40, -18],
  [36, 18], [14, 34], [-20, 30], [-40, 12],
] as const;

/**
 * Wraps the student Hero card with Aethria's News-of-the-Hour vibe magic:
 * - Aethria swoops in, taps the card with a radial liquid gradient wave matching the News of the Hour's company/topic,
 * - holds the dedicated vibe for ~12s, fades cleanly back to the original CodeCitadel purple,
 * - then visits again and repeats while the user stays at the top of the page.
 * - Immediately stops (no background work) the moment the page scrolls, loses focus/visibility, or navigates away.
 */
export function HeroVibeCover({ id, vibe, className, children }: { id: string; vibe?: NewsVibe | null; className?: string; children?: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const season = useSeason();
  const [stage, setStage] = useState<Stage>("idle");
  const [cycle, setCycle] = useState(0);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    if (!vibe) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.scrollY > 40 || document.hidden) return;

    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let round = 0;

    const clear = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const stopAll = () => {
      if (stopped) return;
      stopped = true;
      clear();
      // Gently return the card to its original purple and let Aethria clear out immediately.
      setStage("idle");
    };

    const wait = (ms: number, fn: () => void) => {
      clear();
      if (stopped) return;
      timer = setTimeout(() => {
        timer = null;
        if (!stopped) fn();
      }, ms);
    };

    const runCycle = () => {
      if (stopped || document.hidden || window.scrollY > 40) { stopAll(); return; }
      setStage("entering");
      // 1. Aethria glides in (~700ms), then taps the banner
      wait(700, () => {
        round += 1;
        setCycle(round);
        setBurst((b) => b + 1);
        setStage("tap");
        // 2. Right after tap & bloom (~540ms), Aethria winks & zooms off
        wait(560, () => {
          setStage("leaving");
          // 3. After Aethria exits (~640ms), hold the dedicated news vibe for ~11s (total 12s lit)
          wait(640, () => {
            setStage("lit");
            wait(11_000, () => {
              // 4. Smoothly fade back into original purple (~1.6s)
              setStage("fading");
              wait(1600, () => {
                setStage("idle");
                // 5. Brief calm pause (~3.2s) before Aethria visits again
                wait(3200, runCycle);
              });
            });
          });
        });
      });
    };

    // Start first visit shortly after opening the page so the student sees the original purple first.
    wait(2000, runCycle);

    // Stop permanently on any meaningful scroll, leaving viewport, or switching tab (never run in background!).
    const onScroll = () => { if (window.scrollY > 40) stopAll(); };
    const onVisibility = () => { if (document.hidden) stopAll(); };
    const onPageHide = () => stopAll();

    addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    addEventListener("pagehide", onPageHide);

    const observer = new IntersectionObserver(([entry]) => {
      if (entry && !entry.isIntersecting) stopAll();
    }, { threshold: 0.25 });
    if (host.current) observer.observe(host.current);

    return () => {
      stopped = true;
      clear();
      removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("pagehide", onPageHide);
      observer.disconnect();
    };
  }, [vibe, pathname]);

  const showGradient = Boolean(vibe) && (stage === "tap" || stage === "leaving" || stage === "lit" || stage === "fading");
  const litOpacity = stage === "tap" || stage === "leaving" || stage === "lit";
  const showMascot = Boolean(vibe) && (stage === "entering" || stage === "tap" || stage === "leaving");
  const mood: Mood = stage === "entering" ? "fly" : stage === "tap" ? "star" : "wink";
  const activeGradient = vibe ? (cycle % 2 === 1 ? vibe.gradient : vibe.gradientAlt) : undefined;

  return (
    <div
      ref={host}
      className={cx("relative isolate overflow-hidden text-white", className)}
      style={{ background: colorOf(id) }}
    >
      {/* Dedicated News-of-the-Hour gradient layer: blooms radially from Aethria's tap and fades cleanly back to original */}
      {vibe && (
        <div
          key={`wash-${cycle}`}
          aria-hidden
          className={cx(
            "pointer-events-none absolute inset-0 -z-20 transition-opacity duration-[1500ms] ease-in-out",
            showGradient && "vibe-wash-bloom",
            litOpacity ? "opacity-100" : "opacity-0",
          )}
          style={{ background: activeGradient }}
        />
      )}

      {/* Existing Citadel battlements keep shining cleanly on top of whichever gradient is active */}
      <Rampart id={id} className="-z-10" />

      {/* Serene seasonal atmosphere (Indian Winter Snow or Cherry Blossom Sakura, no cursor effect) */}
      {season === "winter" ? <HeroWinter /> : <HeroSakura />}

      {/* Compact bottom-right season toggle so any user can switch between Winter Snow & Sakura */}
      <SeasonToggle variant="hero" />

      {/* Subtle company/topic vibe pill in top-right while transformed */}
      {vibe && (
        <div
          aria-hidden
          title={vibe.storyTitle}
          className={cx(
            "pointer-events-none absolute top-4 right-4 z-20 hidden items-center gap-1.5 rounded-full bg-black/22 px-3 py-1 text-xs font-medium text-white/95 backdrop-blur-xs transition-all duration-700 sm:inline-flex",
            litOpacity ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0",
          )}
        >
          <span className="size-1.5 rounded-full" style={{ background: vibe.spark }} />
          <span>{vibe.label}</span>
        </div>
      )}

      {/* Radial ripple + magic sparkles right where Aethria taps */}
      {vibe && burst > 0 && (stage === "tap" || stage === "leaving") && (
        <div key={`burst-${burst}`} aria-hidden className="pointer-events-none absolute top-[24%] left-[62%] z-20">
          <span
            className="vibe-ring absolute size-24 rounded-full border-2"
            style={{ borderColor: vibe.spark, boxShadow: `0 0 24px ${vibe.spark}` }}
          />
          {SPARKS.map(([sx, sy], i) => (
            <span
              key={i}
              className="vibe-spark absolute size-2 rounded-full"
              style={{
                background: i % 2 ? "#ffffff" : vibe.spark,
                "--sx": `${sx}px`,
                "--sy": `${sy}px`,
                animationDelay: `${i * 22}ms`,
              } as CSSProperties}
            />
          ))}
        </div>
      )}

      {/* Aethria mascot swooping in, tapping the card, winking, and gliding away */}
      {showMascot && (
        <div
          aria-hidden
          className={cx(
            "pointer-events-none absolute top-[8%] left-[56%] z-30 size-16 drop-shadow-[0_10px_18px_rgba(15,23,42,0.35)] sm:size-20",
            stage === "entering" && "vibe-aethria-in",
            stage === "tap" && "vibe-aethria-tap",
            stage === "leaving" && "vibe-aethria-out",
          )}
        >
          <AethriaBody mood={mood} />
        </div>
      )}

      {children}
    </div>
  );
}
