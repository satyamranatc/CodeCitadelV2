"use client";
import { taste } from "./live-call";

let sound: AudioContext | null = null, at = 0;
type Note = readonly [pitch: number, wait: number];
function play(notes: readonly Note[], loudness: number, kind: OscillatorType = "sine") {
  try {
    const c = (sound ??= new AudioContext()); void c.resume().catch(() => {});
    for (const [note, wait] of notes) {
      const tone = c.createOscillator(), loud = c.createGain(), from = c.currentTime + wait;
      tone.type = kind; tone.frequency.value = note;
      loud.gain.setValueAtTime(0.0001, from); loud.gain.exponentialRampToValueAtTime(loudness, from + 0.02); loud.gain.exponentialRampToValueAtTime(0.0001, from + 0.35);
      tone.connect(loud).connect(c.destination); tone.start(from); tone.stop(from + 0.4);
    }
  } catch { /* A class goes on without it. */ }
}
/** Two soft notes for a new message. Several at once make one sound, and it can be turned off in the video's settings. */
export function ping() {
  if (!taste().ping || Date.now() - at < 1500) return;
  at = Date.now(); play([[659, 0], [988, 0.11]], 0.12);
}
/** The teacher is calling this student, which is never silenced: two clear notes, and from the third call on a ring that wakes somebody up. It comes from the speaker chosen for the class. */
export function alarm(loud: boolean) {
  try { sound ??= new AudioContext(); void (sound as AudioContext & { setSinkId?: (id: string) => Promise<void> }).setSinkId?.(taste().speaker).catch(() => {}); } catch { return; }
  if (!loud) return play([[784, 0], [1175, 0.16]], 0.22);
  play([0, 0.5, 1].flatMap((at) => [[880, at], [1319, at + 0.13], [1760, at + 0.26]] as const), 0.3, "triangle");
}
