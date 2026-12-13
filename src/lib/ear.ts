/** Deciding from loudness alone when someone has started and stopped talking. No sound is kept here. */
export const QUIET = { pause: 900, warn: 2200, end: 4200, enough: 300 } as const;

/** Follows the room's own noise, so a fan or a busy class doesn't count as talking. `hear` takes loudness from 0 to 1 and the time. */
export function makeEar() {
  let floor = -1, talked = 0, last = 0, before = 0;
  return {
    hear(loud: number, now: number) {
      const gap = before ? Math.min(100, now - before) : 0; before = now; last ||= now;
      if (floor < 0) floor = Math.min(0.05, loud);
      // Drops at once in a gap between words, and rises slowly, so long talking isn't taken for noise.
      floor += (loud - floor) * (loud < floor ? 0.2 : 0.0003);
      if (loud > Math.max(0.018, floor * 2.2 + 0.006)) { talked += gap; last = now; }
      return { spoke: talked >= QUIET.enough, quiet: now - last };
    },
    /** Words have arrived, so they are talking, however softly. */
    words(now: number) { talked = Math.max(talked, QUIET.enough); last = now; },
  };
}
