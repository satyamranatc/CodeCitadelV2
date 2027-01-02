"use client";

/** Nothing at all, for a player that has to be woken in a tap before it has anything to say. */
export const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

let mixer: AudioContext | null = null;
const dials = new WeakMap<HTMLMediaElement, GainNode | null>();
/** An iPhone lets only its own buttons set how loud a player is: whatever is written to `volume`, it reads 1. */
const stuck = (el: HTMLMediaElement) => { const was = el.volume; el.volume = was > 0.5 ? 0.25 : 0.75; const moved = el.volume !== was; el.volume = was; return !moved; };

/** On those phones the sound goes through a small mixer first, which can be turned down. Everywhere else the player does it. */
function dial(el: HTMLMediaElement) {
  let gain = dials.get(el);
  if (gain === undefined) {
    gain = null;
    if (stuck(el)) try { mixer ??= new AudioContext(); gain = mixer.createGain(); mixer.createMediaElementSource(el).connect(gain).connect(mixer.destination); } catch { gain = null; }
    dials.set(el, gain);
  }
  return gain;
}
export const levelOf = (el: HTMLMediaElement) => dial(el)?.gain.value ?? el.volume;
export function setLevel(el: HTMLMediaElement, to: number) { const v = Math.max(0, Math.min(1, to)), gain = dial(el); if (gain) gain.gain.value = v; else el.volume = v; }
/** Belongs in a tap, as a mixer starts asleep. It also wakes one that a phone call has stopped. */
export function wakeMixer() { if (mixer && mixer.state !== "running") void mixer.resume().catch(() => {}); }
