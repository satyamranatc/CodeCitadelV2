"use client";

/** from this pitch, to that one, starting at, lasting, how loud, and the shape of the wave */
type Note = [from: number, to: number, at: number, long: number, loud: number, wave?: OscillatorType];
/** `air` is a soft rush of noise: pitch from, pitch to, starting at, lasting, how loud. */
type Sound = { notes?: Note[]; air?: [number, number, number, number, number][] };
const up = (list: number[], gap: number, long: number, loud: number, wave?: OscillatorType): Note[] => list.map((n, i) => [n, n, i * gap, long, loud, wave]);

/** Every sound is a few notes made in the browser, so there is nothing to download. All are short, soft and in one key. */
const SOUNDS = {
  pop: { notes: [[520, 780, 0, 0.12, 0.1]] },
  cut: { notes: [[660, 180, 0, 0.16, 0.08, "triangle"]], air: [[4200, 1800, 0, 0.07, 0.07]] },
  mend: { notes: up([440, 659], 0.08, 0.22, 0.07) },
  arrive: { notes: up([784, 1175], 0.09, 0.32, 0.05) },
  stuck: { notes: [[220, 208, 0, 0.18, 0.07, "triangle"], [196, 165, 0.17, 0.28, 0.07, "triangle"]] },
  hop: { notes: [[330, 660, 0, 0.16, 0.08], [330, 660, 0.5, 0.16, 0.06]] },
  spin: { air: [[500, 2600, 0, 0.5, 0.05]], notes: [[440, 988, 0, 0.45, 0.04]] },
  sneeze: { notes: [[520, 700, 0.15, 0.25, 0.05]], air: [[3800, 900, 0.5, 0.22, 0.12]] },
  juggle: { notes: up([587, 740, 880, 740, 587, 880], 0.29, 0.14, 0.06) },
  cool: { notes: [[147, 147, 0, 0.3, 0.09, "triangle"], [175, 175, 0.24, 0.3, 0.08, "triangle"], [220, 220, 0.48, 0.5, 0.08, "triangle"]] },
  sing: { notes: up([587, 740, 880, 1175, 880, 740], 0.24, 0.3, 0.06) },
  peek: { notes: [[784, 330, 0.1, 0.4, 0.05], [392, 784, 1, 0.25, 0.06], [880, 1175, 2.1, 0.2, 0.05]] },
  poof: { air: [[900, 3600, 0, 0.3, 0.08], [3600, 900, 1.1, 0.3, 0.05]], notes: [[1175, 1760, 1.2, 0.3, 0.04]] },
  twin: { notes: [[587, 880, 0, 0.16, 0.07], [592, 888, 0.16, 0.2, 0.06]] },
  bubble: { notes: [[180, 420, 0, 1.6, 0.035], [900, 300, 1.72, 0.08, 0.1]] },
  wink: { notes: [[988, 1319, 0, 0.14, 0.06]] },
  star: { notes: up([1175, 1480, 1760, 2349], 0.08, 0.4, 0.035) },
  gold: { notes: up([587, 740, 880, 1175, 1480, 1760], 0.09, 0.55, 0.045) },
  love: { notes: up([440, 554, 659], 0.16, 0.6, 0.05) },
  held: { notes: [[392, 784, 0, 0.3, 0.06]] },
  dizzy: { notes: [[700, 420, 0, 0.35, 0.06], [600, 360, 0.35, 0.35, 0.05], [500, 280, 0.7, 0.45, 0.04]] },
  startled: { notes: [[660, 1320, 0, 0.1, 0.08]] },
  iron: { notes: [[220, 220, 0, 0.07, 0.08, "square"], [277, 277, 0.42, 0.07, 0.06, "square"], [330, 330, 0.95, 0.09, 0.06, "square"], [110, 330, 1.6, 1.1, 0.05, "triangle"]].map(([a, b, c, d, e, f]) => [a, b, c, d, (e as number) * 0.5, f] as Note), air: [[300, 1200, 1.6, 1.8, 0.05]] },
  hulk: { notes: [[110, 45, 1.5, 0.4, 0.2], [110, 45, 2.6, 0.5, 0.22]], air: [[500, 120, 1.5, 0.3, 0.09], [500, 120, 2.6, 0.35, 0.1]] },
  thor: { air: [[600, 2600, 0.5, 0.9, 0.05], [2400, 160, 2.2, 0.9, 0.11]], notes: [[1568, 1568, 1.45, 0.5, 0.05], [82, 41, 2.2, 0.9, 0.18]] },
  wick: { air: [[700, 2400, 0.95, 0.18, 0.06], [2400, 700, 1.55, 0.18, 0.06]], notes: [[147, 147, 2.8, 0.7, 0.07, "triangle"]] },
  matrix: { notes: [...up([1760, 1319, 1568, 1175, 988, 1175], 0.11, 0.07, 0.025, "square"), [330, 82, 1, 1.3, 0.07, "triangle"]] },
  inter: { notes: [[147, 147, 0, 3, 0.06], [220, 220, 0.4, 2.8, 0.05], [294, 294, 0.9, 2.6, 0.045], [440, 440, 1.5, 2.2, 0.03]] },
  robot: { air: [[300, 3200, 0, 0.7, 0.06]], notes: [[98, 98, 1.5, 0.3, 0.09, "triangle"], [98, 98, 1.95, 0.5, 0.09, "triangle"], [880, 440, 2.2, 1.2, 0.015, "square"]] },
  bat: { air: [[1800, 300, 0, 0.9, 0.08], [400, 1600, 3, 0.35, 0.05]], notes: [[110, 73, 1.1, 0.9, 0.09, "triangle"]] },
  dream: { notes: [[73, 73, 0.2, 1.6, 0.11, "triangle"], [73, 73, 2.4, 1.8, 0.1, "triangle"], ...up([1175, 1175, 1175, 1175, 1175, 1175], 0.6, 0.07, 0.015)] },
  grid: { notes: [[147, 294, 0, 0.6, 0.04, "sawtooth"], [587, 1760, 1.3, 0.8, 0.03], [1760, 587, 3.1, 0.8, 0.03]] },
  mars: { notes: [[294, 587, 0.4, 0.6, 0.06], [294, 587, 2, 0.6, 0.06], ...([[880, 1175, 3.5, 0.25, 0.06]] as Note[])] },
  prince: { notes: up([880, 1175, 1480, 1175, 1760, 1480], 0.42, 0.7, 0.035) },
  cipher: { notes: [...up([392, 392, 392, 392, 392, 392, 392, 392], 0.32, 0.05, 0.03, "square"), [880, 880, 2.9, 0.2, 0.05], [1175, 1175, 3.05, 0.5, 0.05]] },
  player: { notes: [...up([659, 880], 0.42, 0.12, 0.025, "square"), [587, 587, 2.7, 0.1, 0.03, "square"], [740, 740, 2.82, 0.1, 0.03, "square"], [880, 880, 2.94, 0.1, 0.03, "square"], [1175, 1175, 3.06, 0.35, 0.03, "square"]] },
  bot: { notes: up([523, 659, 440, 784, 587, 880], 0.36, 0.1, 0.03, "square") },
  clock: { notes: [[988, 988, 0.3, 0.07, 0.05], [988, 988, 1, 0.07, 0.05], [988, 988, 1.7, 0.07, 0.05], [587, 587, 2.5, 0.3, 0.05], [880, 880, 2.62, 0.5, 0.05]] },
  drink: { notes: [[240, 420, 1.2, 0.12, 0.06], [240, 440, 1.5, 0.12, 0.06], [240, 460, 1.8, 0.12, 0.06], [784, 1175, 2.5, 0.3, 0.05]] },
  chai: { notes: [[294, 392, 1.2, 0.3, 0.05], [587, 740, 2.5, 0.35, 0.05]] },
  read: { air: [[2600, 1400, 0.7, 0.25, 0.03], [2600, 1400, 2.5, 0.25, 0.03]] },
  stretch: { notes: [[294, 587, 0.2, 1, 0.045], [587, 392, 1.9, 0.6, 0.04]] },
  dance: { notes: up([587, 740, 880, 740, 587, 740, 988, 880], 0.4, 0.2, 0.05) },
  shy: { notes: [[659, 523, 0.1, 0.3, 0.05], [784, 988, 1.6, 0.25, 0.05]] },
  cheer: { notes: up([587, 740, 880, 1175, 880, 1175], 0.22, 0.22, 0.05), air: [[1200, 4200, 0, 0.35, 0.05]] },
  namaste: { notes: up([587, 880], 0.4, 0.9, 0.05) },
} satisfies Record<string, Sound>;
export type SoundName = keyof typeof SOUNDS;

const KEY = "cc-sound", hearers = new Set<() => void>(), chimeHearers = new Set<() => void>();
let context: AudioContext | null = null, hush: GainNode | null = null, rush: AudioBuffer | null = null;
export const soundOn = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
export const watchSound = (f: () => void) => { hearers.add(f); addEventListener("storage", f); return () => { hearers.delete(f); removeEventListener("storage", f); }; };
/** Notifies listeners (e.g. landing page background music) whenever a sound effect plays so music can gently duck. */
export const onChime = (f: () => void) => { chimeHearers.add(f); return () => { chimeHearers.delete(f); }; };
export function setSound(on: boolean) { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* Forgotten after this visit. */ } hearers.forEach((f) => f()); if (on) chime("mend"); else hush?.gain.setTargetAtTime(0, context!.currentTime, 0.02); }

/** Plays one sound, in place of the one before. Only ever called for something the visitor did, and a name without a sound is quietly skipped. */
export function chime(name: string) {
  const sound: Sound | undefined = Object.hasOwn(SOUNDS, name) ? SOUNDS[name as SoundName] : undefined;
  if (!sound || !soundOn() || document.hidden) return;
  chimeHearers.forEach((f) => f());
  try {
    const c = (context ??= new AudioContext()); void c.resume().catch(() => {});
    hush?.gain.setTargetAtTime(0, c.currentTime, 0.04);
    const out = (hush = c.createGain()), now = c.currentTime + 0.01; out.connect(c.destination);
    const shaped = (at: number, long: number, loud: number) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, now + at); g.gain.exponentialRampToValueAtTime(loud, now + at + Math.min(0.03, long / 4)); g.gain.exponentialRampToValueAtTime(0.0001, now + at + long); g.connect(out); return g; };
    for (const [from, to, at, long, loud, wave = "sine"] of sound.notes ?? []) {
      const o = c.createOscillator(); o.type = wave; o.frequency.setValueAtTime(from, now + at); o.frequency.exponentialRampToValueAtTime(to, now + at + long);
      o.connect(shaped(at, long, loud)); o.start(now + at); o.stop(now + at + long + 0.05);
    }
    if (sound.air && !rush) { rush = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = rush.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    for (const [from, to, at, long, loud] of sound.air ?? []) {
      const n = c.createBufferSource(), f = c.createBiquadFilter(); n.buffer = rush; f.type = "bandpass"; f.Q.value = 0.9; f.frequency.setValueAtTime(from, now + at); f.frequency.exponentialRampToValueAtTime(to, now + at + long);
      n.connect(f).connect(shaped(at, long, loud)); n.start(now + at); n.stop(now + at + long + 0.05);
    }
  } catch { /* The page is fine without it. */ }
}
