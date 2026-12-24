export interface Held { beta: number; gamma: number }
const clamp = (n: number) => Math.max(-1, Math.min(1, n));
/** How far a phone leans from the way it is usually held, as seen on its screen: x to the right and y towards the bottom, each from -1 to 1. `turned` is the screen's angle. */
export function lean(now: Held, usual: Held, turned = 0) {
  const b = (now.beta - usual.beta) / 24, g = (now.gamma - usual.gamma) / 24;
  const [x, y] = turned === 90 ? [b, -g] : turned === 270 || turned === -90 ? [-b, g] : turned === 180 ? [-g, -b] : [g, b];
  return { x: clamp(x), y: clamp(y) };
}
/** Nobody holds a phone the same way for long, so the usual way slowly follows. A jump means the angles wrapped round, and it starts again from there. */
export const settle = (usual: Held, now: Held, by = 0.012): Held => (Math.abs(now.beta - usual.beta) > 90 || Math.abs(now.gamma - usual.gamma) > 90 ? now : { beta: usual.beta + (now.beta - usual.beta) * by, gamma: usual.gamma + (now.gamma - usual.gamma) * by });
