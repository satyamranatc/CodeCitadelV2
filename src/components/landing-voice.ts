"use client";
import { voiceOf } from "@/lib/check-in";
import type { Words } from "@/lib/landing-words";
import { soundOn, watchSound } from "./chime";
import { setLevel, levelOf, SILENCE, wakeMixer } from "./loudness";

/** Whoever scrolls past words this quickly is not reading them, so they stay unsaid. */
const SETTLE_MS = 300;
const FADE_MS = 280, LOUD = 0.9;
/** What counts as a tap for a browser. Scrolling doesn't, so a page can't speak before one of these. */
export const TAPS = ["pointerdown", "pointerup", "keydown", "touchstart", "click"] as const;

export interface Telling { /** She can be heard now, so the music steps back. */ speaking: boolean; /** She has something to say, but the browser wants a tap first. */ waiting: boolean }
const SILENT: Telling = { speaking: false, waiting: false };
let telling = SILENT; const hearers = new Set<() => void>();
export const nowTelling = () => telling;
export const neverTelling = () => SILENT;
export const watchTelling = (f: () => void) => { hearers.add(f); return () => { hearers.delete(f); }; };
const tell = (change: Partial<Telling>) => { const next = { ...telling, ...change }; if (next.speaking === telling.speaking && next.waiting === telling.waiting) return; telling = next; hearers.forEach((f) => f()); };

/**
 * Aethria reads the landing page out loud while one scrolls, each text once. People scroll faster than anybody can speak, so
 * every text is two recordings. A title, once begun, is always said to its end: a voice that is cut off in the middle of a
 * sentence again and again is hard to bear. The rest follows only while the text still stands there, and fades when it leaves.
 * Then she goes on with what is on the screen by then, never with what was missed.
 *
 * A text without recordings is simply not said. Nothing is loaded before its text is reached, apart from the one after it.
 */
export function createTeller(words: Words[]) {
  const player = new Audio(), clips = new Map<string, { ready: Promise<string | null>; src?: string | null }>(), told = new Set<number>();
  let want: number | null = null, now: { text: number; part: 0 | 1 } | null = null, turn = 0, timer: ReturnType<typeof setTimeout> | undefined, frame = 0, awake = false, armed = false, over = false;

  /** Kept as a whole in memory, so that a sentence starts the moment it should. */
  const clip = (line: string) => {
    const known = clips.get(line); if (known) return known;
    const one: { ready: Promise<string | null>; src?: string | null } = { ready: fetch(voiceOf(line)).then(async (r) => (r.ok ? URL.createObjectURL(await r.blob()) : null)).then((src) => { if (over && src) URL.revokeObjectURL(src); return (one.src = src); }, () => { clips.delete(line); return null; }) }; // Offline for a moment: it is asked for again next time.
    clips.set(line, one); return one;
  };
  const load = (text: number) => words[text]?.forEach(clip);

  const end = () => { now = null; tell({ speaking: false }); };
  /** Stops in the middle, softly. */
  const hush = (ms = FADE_MS) => {
    turn++; clearTimeout(timer); if (!now) return; end(); cancelAnimationFrame(frame);
    const from = levelOf(player), start = performance.now();
    const step = (time: number) => { const k = Math.min(1, (time - start) / ms); setLevel(player, from * (1 - k)); if (k < 1) frame = requestAnimationFrame(step); else player.pause(); };
    if (ms > 0 && !document.hidden) frame = requestAnimationFrame(step); else player.pause();
  };
  const say = async (text: number, part: 0 | 1) => {
    const mine = ++turn, one = clip(words[text]![part]), src = one.src === undefined ? await one.ready : one.src; load(text + 1);
    if (over || mine !== turn) return; if (!src || !soundOn() || document.hidden) { end(); return; }
    cancelAnimationFrame(frame); wakeMixer(); player.src = src; setLevel(player, LOUD); now = { text, part };
    try { await player.play(); if (mine !== turn) return; awake = true; if (!part) told.add(text); tell({ speaking: true, waiting: false }); }
    catch (e) { if (mine !== turn) return; end(); if ((e as Error)?.name === "NotAllowedError") arm(); }
  };
  /** The title of whatever stands there now, unless it has been said. */
  const next = (wait = SETTLE_MS) => { clearTimeout(timer); const text = want; if (text === null || told.has(text) || now) return; timer = setTimeout(() => void say(text, 0), wait); };
  player.onended = () => { if (!now) return; const { text, part } = now; now = null; if (!part && want === text) { void say(text, 1); return; } end(); next(); };

  // The first tap anywhere on the page. A phone wants the player to start inside it, so it starts at once: with the words if they are there, else with silence.
  const tap = () => {
    if (!soundOn()) return; const text = want, src = text === null ? undefined : clips.get(words[text]![0])?.src; wakeMixer();
    if (text !== null && src && !told.has(text)) { void say(text, 0).then(() => { if (awake) disarm(); }); return; }
    player.src = SILENCE; void player.play().then(() => { awake = true; disarm(); next(0); }, () => {});
  };
  const arm = () => { tell({ waiting: true }); if (armed) return; armed = true; for (const ev of TAPS) addEventListener(ev, tap, { passive: true }); };
  const disarm = () => { tell({ waiting: false }); if (!armed) return; armed = false; for (const ev of TAPS) removeEventListener(ev, tap); };

  const switched = watchSound(() => { if (!soundOn()) { hush(120); disarm(); return; } told.clear(); if (awake) next(0); else tap(); });
  const hidden = () => { if (document.hidden) hush(0); else next(); }; document.addEventListener("visibilitychange", hidden);
  return {
    /** Which text stands there to be read now, or null while one makes way for the next. May be called all the time. */
    at(text: number | null) { if (text === want) return; want = text; clearTimeout(timer); if (!now) turn++; else if (now.part) hush(); next(); },
    /** The whole story has left the screen. */
    leave() { want = null; hush(); disarm(); },
    stop() { over = true; want = null; hush(0); disarm(); switched(); document.removeEventListener("visibilitychange", hidden); player.onended = null; player.removeAttribute("src"); clips.forEach((c) => { if (c.src) URL.revokeObjectURL(c.src); }); clips.clear(); },
  };
}
