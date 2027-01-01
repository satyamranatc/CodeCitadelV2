import type { View } from "@/components/citadel-map";

/** What the story tells the petals, and how the eye moves through them. How they fly is in `petal-flight.ts`. */
export interface SakuraView {
  /** How far the story has been scrolled, 0 to 1. */
  progress: number;
  /** How far the page has been scrolled in all, in the same measure. The wind listens to this one. */
  travel: number;
  /** How much of the circle of petals round the citadel is there, 0 to 1. */
  ring: number;
  /** The box the citadel is drawn in, and how it is turned just now. */
  citadel?: { place: HTMLElement; view: View };
  /** The opening of the page: how much of the petals, the bark and the blossoms is there. All 1 once the hero stands. */
  air: number; wood: number; bloom: number;
  /** The living tree, for the threads that turn into it: how far the wind has moved each joint just now. */
  sway?: { out: Float32Array; look: { x: number; y: number } };
}

export const SAKURA_START = { progress: 0, travel: 0, ring: 0, air: 1, wood: 1, bloom: 1 };

export interface CameraPose {
  x: number;
  y: number;
  z: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  /** Branch reveal & parallax push factor. */
  canopyShiftX: number;
  canopyShiftY: number;
  canopyShiftZ: number;
  canopyAlpha: number;
  /** Foreground bottom-left bokeh cluster shift & fade as camera pushes past it. */
  fgBokehX: number;
  fgBokehY: number;
  fgBokehAlpha: number;
  /** Spring breeze strength [0.24 .. 1.0]. */
  wind: number;
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Evaluates the camera & canopy rig at scroll progress `p` (0..1) and ambient clock `time`.
 * Forward dolly pushes gently through the drifting petals toward the right-side CodeCitadel.
 */
export function evaluateCamera(pRaw: number, time: number, pointerX = 0, pointerY = 0): CameraPose {
  const p = clamp01(pRaw);
  const dolly = smoothstep(0.0, 0.95, p);
  const reveal = smoothstep(0.0, 0.22, p);
  const destination = smoothstep(0.55, 1.0, p);

  const breatheX = Math.sin(time * 0.27) * 0.05;
  const breatheY = Math.cos(time * 0.21) * 0.035;

  const x = lerp(-0.22, 0.56, dolly) + pointerX * 0.2 + breatheX;
  const y = lerp(0.14, -0.1, dolly) + pointerY * 0.13 + breatheY;
  const z = lerp(9.4, 7.1, dolly);

  const lookX = lerp(0.0, 0.88, destination) + pointerX * 0.07;
  const lookY = lerp(0.0, -0.14, destination) + pointerY * 0.04;
  const lookZ = lerp(0.0, -0.45, dolly);

  const canopyShiftX = 0;
  const canopyShiftY = 0;
  const canopyShiftZ = 0;
  const canopyAlpha = 1;

  const fgBokehX = 0;
  const fgBokehY = 0;
  const fgBokehAlpha = 1;

  const wind = 0.26 + 0.56 * Math.sin(clamp01(reveal * 0.35 + p * 0.85) * Math.PI * 0.82) + 0.16 * destination;

  return {
    x,
    y,
    z,
    lookX,
    lookY,
    lookZ,
    canopyShiftX,
    canopyShiftY,
    canopyShiftZ,
    canopyAlpha,
    fgBokehX,
    fgBokehY,
    fgBokehAlpha,
    wind,
  };
}

/** A decaying fluid-wind impulse node deposited along the pointer's path in world space. */
export interface WindNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  strength: number;
}
