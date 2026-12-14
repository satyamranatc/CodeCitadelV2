/** Deciding from loudness alone when someone has started and stopped talking. No sound is kept here. */
export const QUIET = { pause: 900, warn: 1400, end: 3200, enough: 300, wordless: 3500 } as const;
/** Seconds without a word before it says so, and before it moves on to the next question. */
export const SILENT = { hint: 15, end: 45 } as const;

/** Follows the room's own noise, so a fan or a busy class doesn't count as talking. `hear` takes loudness from 0 to 1 and the time. */
export function makeEar() {
  let floor = -1, talked = 0, last = 0, before = 0, voice = 0, worded = 0;
  return {
    hear(loud: number, now: number) {
      const gap = before ? Math.min(100, now - before) : 0; before = now; last ||= now;
      if (floor < 0) floor = Math.min(0.05, loud);
      // Drops at once in a gap between words, and rises slowly, so long talking isn't taken for noise.
      floor += (loud - floor) * (loud < floor ? 0.2 : 0.0003);
      // Microphones turn themselves up when someone stops, so what is left of the room is compared with how loud they were.
      if (loud > Math.max(0.018, floor * 2.2 + 0.006, voice * 0.25)) { talked += gap; last = now; voice += (loud - voice) * (loud > voice ? 0.02 : 0.001); }
      // Sound without any new words for a while, and softer than their voice, is the room and not them.
      const wordless = worded && loud < voice * 0.6 ? now - worded - QUIET.wordless : 0;
      return { spoke: talked >= QUIET.enough, quiet: Math.max(now - last, wordless) };
    },
    /** Words have arrived, so they are talking, however softly. */
    words(now: number) { talked = Math.max(talked, QUIET.enough); last = worded = now; },
  };
}
