/**
 * There is only one Aethria on a home page of the staff. When she goes for a walk her seat there is empty, and afterwards she comes back to it.
 * This is what her desk and the one that walks know of each other, so neither has to load the other.
 */
let out = false, asked = 0, home = () => {}; const all = new Set<(out: boolean) => void>();
/** She has left her seat, or she is back on it. */
export const walking = (on: boolean) => { if (on === out) return; out = on; all.forEach((f) => f(on)); };
export const onWalk = (f: (out: boolean) => void) => { all.add(f); if (out) f(true); return () => { all.delete(f); }; };
/** Somebody asks for something at her desk: she drops what she is doing and comes. */
export const callHome = () => home();
export const setHome = (f: () => void) => { home = f; };
/** After that she stays a little, so nobody is left in the middle of a joke. */
export const talkedTo = () => { asked = Date.now(); };
export const isNeeded = () => Date.now() - asked < 12_000;
