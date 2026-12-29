"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { onChime, setSound, soundOn, watchSound } from "./chime";
import { Volume, VolumeOff } from "./icons";
import { cx } from "./ui";

const BASE_VOL = 0.24;
const DUCK_VOL = 0.13;
const GESTURES = ["pointerdown", "keydown", "touchstart"] as const;

/** Turns the landing page's background theme and interactive sound effects off and on, and remembers it. */
export function SoundButton() {
  const on = useSyncExternalStore(watchSound, soundOn, () => true);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fadeRef = useRef<number>(0);
  const duckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [playing, setPlaying] = useState(false);

  const fadeTo = (el: HTMLAudioElement, target: number, ms: number, after?: () => void) => {
    cancelAnimationFrame(fadeRef.current);
    const from = el.volume;
    if (ms <= 0 || Math.abs(from - target) < 0.004) {
      el.volume = target;
      after?.();
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      el.volume = Math.max(0, Math.min(1, from + (target - from) * p));
      if (p < 1) fadeRef.current = requestAnimationFrame(step);
      else after?.();
    };
    fadeRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    let disposed = false;
    let waitingForGesture = false;

    const removeGestureListeners = () => {
      if (!waitingForGesture) return;
      waitingForGesture = false;
      for (const ev of GESTURES) window.removeEventListener(ev, unlock);
    };

    const startPlayback = (fadeMs = 1200) => {
      if (disposed || document.hidden || !soundOn()) return;
      if (!el.paused) {
        setPlaying(true);
        fadeTo(el, BASE_VOL, 600);
        return;
      }
      el.volume = 0;
      const attempt = el.play();
      if (!attempt) return;
      attempt
        .then(() => {
          if (disposed || !soundOn() || document.hidden) {
            el.pause();
            return;
          }
          removeGestureListeners();
          setPlaying(true);
          fadeTo(el, BASE_VOL, fadeMs);
        })
        .catch(() => {
          // Browser autoplay policy requires a user gesture first; arm listeners so the first tap/key starts smoothly.
          if (disposed || waitingForGesture || !soundOn()) return;
          waitingForGesture = true;
          for (const ev of GESTURES) window.addEventListener(ev, unlock, { passive: true });
        });
    };

    const unlock = () => startPlayback(1200);

    const stopPlayback = (fadeMs = 280) => {
      removeGestureListeners();
      if (duckTimer.current) {
        clearTimeout(duckTimer.current);
        duckTimer.current = null;
      }
      if (el.paused) {
        setPlaying(false);
        return;
      }
      fadeTo(el, 0, fadeMs, () => {
        el.pause();
        setPlaying(false);
      });
    };

    const onVisibility = () => {
      if (document.hidden) stopPlayback(200);
      else if (soundOn()) startPlayback(800);
    };

    // Gently duck background theme whenever an interactive chime sound effect plays.
    const offChime = onChime(() => {
      if (disposed || el.paused || !soundOn()) return;
      if (duckTimer.current) clearTimeout(duckTimer.current);
      fadeTo(el, DUCK_VOL, 120);
      duckTimer.current = setTimeout(() => {
        duckTimer.current = null;
        if (!disposed && !el.paused && soundOn()) fadeTo(el, BASE_VOL, 650);
      }, 850);
    });

    document.addEventListener("visibilitychange", onVisibility);

    if (on) startPlayback(1200);
    else stopPlayback(260);

    return () => {
      disposed = true;
      removeGestureListeners();
      offChime();
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(fadeRef.current);
      if (duckTimer.current) {
        clearTimeout(duckTimer.current);
        duckTimer.current = null;
      }
      el.pause();
    };
  }, [on]);

  const Icon = on ? Volume : VolumeOff;

  return (
    <>
      <audio ref={audioRef} loop preload="none" aria-hidden="true">
        <source src="/audio/landing-theme.webm" type="audio/webm; codecs=opus" />
        <source src="/audio/landing-theme.m4a" type="audio/mp4" />
      </audio>
      <button
        type="button"
        aria-label={on ? "Mute music and sounds" : "Play music and sounds"}
        aria-pressed={on}
        title={on ? "Turn music & sounds off" : "Turn music & sounds on"}
        onClick={() => setSound(!on)}
        className={cx(
          "fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 grid size-11 cursor-pointer place-items-center rounded-full border bg-surface/95 shadow-xs backdrop-blur-sm transition-all duration-200 hover:text-ink active:scale-95 print:hidden",
          on && playing ? "border-brand/40 text-brand-strong" : "border-line text-muted",
        )}
      >
        <Icon className="size-5" />
      </button>
    </>
  );
}
