"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { onChime, setSound, soundOn, watchSound } from "./chime";
import { Volume, VolumeOff } from "./icons";
import { neverTelling, nowTelling, TAPS, watchTelling } from "./landing-voice";
import { levelOf, setLevel, wakeMixer } from "./loudness";
import { cx } from "./ui";

const BASE_VOL = 0.24;
const DUCK_VOL = 0.13;
/** While Aethria speaks the music is only a background. It comes back a moment after she has finished, not between two sentences. */
const TELL_VOL = 0.07, TELL_REST_MS = 900;

/** Turns the landing page's music, Aethria's voice and the small sounds off and on, and remembers it. */
export function SoundButton() {
  const on = useSyncExternalStore(watchSound, soundOn, () => true);
  const audioRef = useRef<HTMLAudioElement>(null);
  const fadeRef = useRef<number>(0);
  const duckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [playing, setPlaying] = useState(false);
  const { waiting } = useSyncExternalStore(watchTelling, nowTelling, neverTelling);
  /** The press that brings the first sound must not turn it off again when it lands on this very button. */
  const firstPress = useRef(false);
  const press = () => { firstPress.current = on && waiting; };

  const fadeTo = (el: HTMLAudioElement, target: number, ms: number, after?: () => void) => {
    cancelAnimationFrame(fadeRef.current);
    const from = levelOf(el);
    if (ms <= 0 || Math.abs(from - target) < 0.004) {
      setLevel(el, target);
      after?.();
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      setLevel(el, from + (target - from) * p);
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
    const usual = () => (nowTelling().speaking ? TELL_VOL : BASE_VOL);

    const removeGestureListeners = () => {
      if (!waitingForGesture) return;
      waitingForGesture = false;
      for (const ev of TAPS) window.removeEventListener(ev, unlock);
    };

    const startPlayback = (fadeMs = 1200) => {
      if (disposed || document.hidden || !soundOn()) return;
      if (!el.paused) {
        setPlaying(true);
        fadeTo(el, usual(), 600);
        return;
      }
      setLevel(el, 0);
      wakeMixer();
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
          fadeTo(el, usual(), fadeMs);
        })
        .catch(() => {
          // Browser autoplay policy requires a user gesture first; arm listeners so the first tap/key starts smoothly.
          if (disposed || waitingForGesture || !soundOn()) return;
          waitingForGesture = true;
          for (const ev of TAPS) window.addEventListener(ev, unlock, { passive: true });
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
      fadeTo(el, Math.min(DUCK_VOL, usual()), 120);
      duckTimer.current = setTimeout(() => {
        duckTimer.current = null;
        if (!disposed && !el.paused && soundOn()) fadeTo(el, usual(), 650);
      }, 850);
    });

    let speaking = nowTelling().speaking;
    const offTelling = watchTelling(() => {
      if (nowTelling().speaking === speaking) return;
      speaking = !speaking;
      if (disposed || el.paused || !soundOn()) return;
      if (duckTimer.current) clearTimeout(duckTimer.current);
      if (speaking) fadeTo(el, TELL_VOL, 350);
      else duckTimer.current = setTimeout(() => { duckTimer.current = null; if (!disposed && !el.paused && soundOn()) fadeTo(el, usual(), 1200); }, TELL_REST_MS);
    });

    document.addEventListener("visibilitychange", onVisibility);

    if (on) startPlayback(1200);
    else stopPlayback(260);

    return () => {
      disposed = true;
      removeGestureListeners();
      offChime();
      offTelling();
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
      {/* A browser lets a page speak only after a tap. This is there just as long as she has something to say and can't. */}
      {on && waiting && <button type="button" className="tap-to-hear fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(4.35rem+env(safe-area-inset-bottom))] z-30 inline-flex min-h-11 items-center rounded-2xl rounded-br-md border border-line bg-surface px-4 text-sm font-medium text-ink shadow-sm print:hidden">Tap to hear Aethria</button>}
      <button
        type="button"
        onPointerDown={press}
        onKeyDown={press}
        aria-label={on ? "Mute music and sounds" : "Play music and sounds"}
        aria-pressed={on}
        title={on ? "Turn music & sounds off" : "Turn music & sounds on"}
        onClick={() => { if (firstPress.current) { firstPress.current = false; return; } setSound(!on); }}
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
