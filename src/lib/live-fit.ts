/** A MacBook's screen and the space for it are rarely the same shape. Up to this much can be stretched away without letters looking odd; past it, bars at the sides are better. */
const STRETCH = 1.25;
export const canStretch = (picture: number, space: number) => picture > 0 && space > 0 && Math.max(picture / space, space / picture) <= STRETCH;
/** So little that nobody can see it: it only hides a thin black line at the edge. Anything more is stretched only for whoever asks for it. */
export const nearlyFits = (picture: number, space: number) => canStretch(picture, space) && Math.max(picture / space, space / picture) <= 1.03;
/** The largest equal boxes of one shape that fit `n` pictures in a space, so nothing is cut or stretched on any screen. */
export function fit(n: number, width: number, height: number, gap = 8, shape = 16 / 9) {
  let best = { columns: 1, width: 0, height: 0 };
  for (let columns = 1; columns <= Math.max(1, n); columns++) {
    const rows = Math.ceil(n / columns), w = Math.min((width - gap * (columns - 1)) / columns, ((height - gap * (rows - 1)) / rows) * shape);
    if (w > best.width) best = { columns, width: Math.floor(w), height: Math.floor(w / shape) };
  }
  return best;
}

export interface Taste { /** Uses less battery and leaves the processor to other programs. */ light: boolean; /** What is on the shared screen: code, or something that moves. */ moving: boolean; mic: string; cam: string; speaker: string; /** A small sound when a message comes in. */ ping: boolean; /** Aethria asks out loud when she looks in on a student. */ aloud: boolean; /** The class is recorded on this computer. Only the Architect is asked. */ record: boolean; /** The recording fills the whole video, also when the screen has another shape. */ fill: boolean; /** The teacher's browser listens for the names of students. */ names: boolean }
export const PLAIN: Taste = { light: false, moving: false, mic: "", cam: "", speaker: "", ping: true, aloud: true, record: true, fill: true, names: true };
export function readTaste(raw: string | null): Taste {
  let t: Partial<Record<keyof Taste, unknown>> | null; try { t = JSON.parse(raw ?? "null") as typeof t; } catch { t = null; }
  const id = (x: unknown) => (typeof x === "string" ? x.slice(0, 200) : "");
  return { light: t?.light === true, moving: t?.moving === true, mic: id(t?.mic), cam: id(t?.cam), speaker: id(t?.speaker), ping: t?.ping !== false, aloud: t?.aloud !== false, record: t?.record !== false, fill: t?.fill !== false, names: t?.names !== false };
}

/**
 * How a screen is sent. Code hardly moves, so it gets its sharpness from size and few pictures a second; a film needs the opposite.
 * The size is a limit, not a shape: a 16:10 MacBook and a 16:9 Windows laptop both arrive in their own shape.
 */
export function screenPlan({ light, moving }: Pick<Taste, "light" | "moving">) {
  if (light) return { width: 1920, height: 1080, fps: moving ? 15 : 8, bitrate: 1_500_000 };
  return moving ? { width: 1920, height: 1080, fps: 30, bitrate: 4_000_000 } : { width: 2560, height: 1440, fps: 15, bitrate: 4_000_000 };
}
/** The teacher's face is seen large by the whole class. A student's is a small tile, so it need not cost them, or the teacher's laptop, more. */
export function cameraPlan(teacher: boolean, light: boolean) {
  return teacher && !light ? { width: 1280, height: 720, fps: 24, bitrate: 1_700_000 } : { width: 640, height: 360, fps: light ? 15 : 20, bitrate: 450_000 };
}

/** The teacher's face over their shared screen. `x` and `y` run from 0 to 1 over the free space and `size` is a share of the shorter side, so it stays put when the window or phone turns. */
export interface Spot { x: number; y: number; size: number }
export const CORNER: Spot = { x: 0.97, y: 0.95, size: 0.3 };
const within = (n: number, low: number, high: number) => Math.min(high, Math.max(low, Number.isFinite(n) ? n : low));
/** Never too small to tap, and never over most of the code. */
export const spotSize = (s: Spot, width: number, height: number) => Math.round(Math.max(84, within(s.size, 0.15, 0.75) * Math.min(width, height)));
export const spotAt = (s: Spot, width: number, height: number) => { const side = spotSize(s, width, height); return { side, left: Math.round(within(s.x, 0, 1) * Math.max(0, width - side)), top: Math.round(within(s.y, 0, 1) * Math.max(0, height - side)) }; };
/** Where it is after being moved by some points, or made larger or smaller around the same top left corner. */
export function moveSpot(s: Spot, width: number, height: number, by: { left?: number; top?: number; grow?: number }): Spot {
  const at = spotAt(s, width, height), next = { ...s, size: within((at.side + (by.grow ?? 0)) / Math.max(1, Math.min(width, height)), 0.15, 0.75) }, side = spotSize(next, width, height);
  return { size: next.size, x: within((at.left + (by.left ?? 0)) / Math.max(1, width - side), 0, 1), y: within((at.top + (by.top ?? 0)) / Math.max(1, height - side), 0, 1) };
}
