"use client";
import { taste } from "./live-call";

let sound: AudioContext | null = null, at = 0;
/** Two soft notes for a new message. Several at once make one sound, and it can be turned off in the video's settings. */
export function ping() {
  if (!taste().ping || Date.now() - at < 1500) return;
  at = Date.now();
  try {
    const c = (sound ??= new AudioContext()); void c.resume().catch(() => {});
    for (const [note, wait] of [[659, 0], [988, 0.11]] as const) {
      const tone = c.createOscillator(), loud = c.createGain(), from = c.currentTime + wait;
      tone.type = "sine"; tone.frequency.value = note;
      loud.gain.setValueAtTime(0.0001, from); loud.gain.exponentialRampToValueAtTime(0.12, from + 0.02); loud.gain.exponentialRampToValueAtTime(0.0001, from + 0.35);
      tone.connect(loud).connect(c.destination); tone.start(from); tone.stop(from + 0.4);
    }
  } catch { /* A class goes on without it. */ }
}
