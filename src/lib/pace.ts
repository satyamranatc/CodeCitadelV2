/**
 * Keeps a moving picture smooth on whatever draws it. It watches how long the pictures take and, where they come too slowly,
 * draws them with fewer dots, one step at a time. Where that doesn't help (some browsers save battery by showing thirty
 * pictures a second, however easy they are) it goes back and leaves the picture sharp. Where nothing helps, it gives up.
 */
export interface Pace {
  /** How many of the dots to draw in each direction: 1 is all of them. Everything else on the page reads it from `lastPace`. */
  share(share: number): void;
  /** Leave out what only a good graphics card can do on the side, or bring it back. */
  plain(on: boolean): void;
  /** Even the plainest picture is too much here. Show the still one. */
  rest(): void;
}
const KEY = "tree-pace", MANY = 45, SLOW = 0.024, BAD = 0.07;
const shelf = () => { try { return window.sessionStorage; } catch { return null; } };
let known: number | null = null;
/** What this device manages: 1 for everything, 0 for a still picture only. It stays known until the tab is closed. */
export function lastPace() { if (known === null) { const n = Number(shelf()?.getItem(KEY) ?? 1); known = n >= 0 && n <= 1 ? n : 1; } return known; }
const keep = (share: number) => { known = share; try { shelf()?.setItem(KEY, String(share)); } catch { /* Private windows may refuse. It only means we find out again. */ } };

/** How sharp a canvas of this size is drawn: as sharp as the screen, but with no more `dots` than a usual laptop fills sixty times a second. */
export function fitSharp(width: number, height: number, { most = 2, dots = 5.2e6, share = lastPace() } = {}) {
  const screen = Math.min(window.devicePixelRatio || 1, most), fits = Math.max(1, Math.sqrt(dots / Math.max(1, width * height)));
  return Math.max(Math.min(0.7, screen), Math.min(screen, fits) * share);
}
/** Few cores or little memory: better the lighter picture from the start. */
export const modest = () => { const n = navigator as Navigator & { deviceMemory?: number }; return (n.hardwareConcurrency || 8) <= 4 || (n.deviceMemory ?? 8) <= 4; };

/**
 * A short rest between two pieces of work, in which the browser answers a tap and draws a picture. It waits for that picture:
 * with a plain pause the next piece of work goes first, and the answer to a tap is ready but not seen. In a tab nobody looks at
 * no pictures are drawn, so there it only waits a moment.
 */
export const breathe = () => new Promise<void>((go) => { let gone = false; const on = () => { if (!gone) { gone = true; go(); } }; requestAnimationFrame(() => setTimeout(on)); setTimeout(on, 120); });

let able: boolean | null = null;
/** Has this device a graphics card for it? Asked before any of the 3D code is fetched, and only once. */
export function drawsWell() {
  if (able === null) { const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }); able = Boolean(gl); gl?.getExtension("WEBGL_lose_context")?.loseContext(); }
  return able;
}

export function keepPace(on: Pace, first = lastPace()) {
  let share = first, wait = 2, many = 0, sum = 0, late = 0, bad = 0, plain = false, done = false, before: { took: number; share: number } | null = null;
  const lower = () => { if (!plain) { plain = true; on.plain(true); } }, set = (to: number) => { share = to; keep(to); on.share(to); }; if (share < 1) { lower(); on.share(share); }
  /** To be told the seconds since the last picture, for every picture. */
  return (dt: number) => {
    late = dt > 0.049 ? late + 1 : 0;
    // While the page is still loading everything is slow. That says nothing about the device.
    if (wait > 0) { wait -= Math.min(dt, 0.5); return; }
    // One long pause is only a hiccup. Several in a row are a device that can't keep up.
    if (late && late < (dt > 0.25 ? 3 : 6)) return;
    many++; sum += Math.min(dt, 0.5); if (many < MANY && (sum < 1.5 || many < 3)) return;
    const took = sum / many, was = before; many = sum = 0; before = null;
    bad = took > BAD ? bad + 1 : 0; if (bad > 1) { keep(0); on.rest(); return; }
    if (was && took > was.took * 0.9) { done = true; if (took < 0.05) { set(was.share); if (was.share === 1) { plain = false; on.plain(false); } } return; }
    if (done || took <= SLOW) return;
    lower(); if (share < 0.45) return;
    before = { took, share }; set(share * 0.75);
  };
}
